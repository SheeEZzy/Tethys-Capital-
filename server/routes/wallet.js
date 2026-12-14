/* The wallet: balance, history, user lookup, and the one route that moves money. */

const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');
const store = require('../store/jsonStore');
const users = require('../store/userStore');
const walletStore = require('../store/walletStore');
const ledger = require('../store/ledgerStore');
const wallets = require('../wallets');
const { ApiError } = require('../errors');
const requireAuth = require('../middleware/requireAuth');
const {
    MAX_TX_CENTS, MAX_DAILY_CENTS, MAX_BALANCE_CENTS,
    IS_OUTGOING, NEEDS_PIN, findChannel, feeOf
} = require('../money');
const { walletIdOf } = require('./auth');

const router = express.Router();

/* A pending withdrawal or transfer finishes after this wait. */
const PENDING_DONE_MS = 60 * 1000;

/* Wrong PINs: after 5 in a row the account waits 15 minutes.
   This is kept in memory, so a server restart clears it. */
const PIN_TRIES = 5;
const PIN_WAIT_MS = 15 * 60 * 1000;
const pinFails = new Map();      /* user id -> { count, until } */

function pinWaitLeft(userId) {
    const rec = pinFails.get(Number(userId));
    if (!rec || !rec.until) return 0;
    const left = rec.until - Date.now();
    if (left <= 0) {
        pinFails.delete(Number(userId));
        return 0;
    }
    return left;
}

function peso(cents) {
    return '₱' + (cents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/* Keeps the free-text details of load / transfer / bills short and plain. */
function cleanDetails(input) {
    if (!input || typeof input !== 'object') return {};
    const out = {};
    Object.entries(input).slice(0, 8).forEach(([key, value]) => {
        const k = String(key).slice(0, 40);
        const v = String(value).slice(0, 80);
        if (k) out[k] = v;
    });
    return out;
}

/* One ledger row, turned into the shape the page draws.
   The same row looks different to the sender and to the receiver. */
function txView(row, meId) {
    const iAmReceiver = row.receiverId === meId;
    const incoming = row.type === 'cashin' || (row.type === 'send' && iAmReceiver);

    const type = row.type === 'send' && iAmReceiver ? 'receive' : row.type;
    const amount = row.amount;
    const fee = row.fee;
    const delta = incoming ? amount : -(amount + fee);

    let details = row.details || {};

    /* A send looks opposite to the two people: "To" for the sender,
       "From" for the receiver. */
    if (row.type === 'send') {
        details = iAmReceiver
            ? { From: `${details.fromName} (@${details.fromUsername})` }
            : { To: `${details.toName} (@${details.toUsername})` };
    }

    /* The balance shown is the balance of the person reading the receipt. */
    const balanceAfter = iAmReceiver && row.senderId
        ? row.otherBalanceAfter
        : row.balanceAfter;

    /* Which card paid or received: the sender sees their card, the receiver theirs. */
    const cardId = row.type === 'send' && iAmReceiver ? row.receiverWalletId : row.walletId;
    const card = wallets.labelOf(cardId);

    return {
        id: row.ref,
        type,
        channel: row.channel,
        details,
        amount,
        fee,
        delta,
        status: row.status,
        wallet: card ? { label: card.label, last4: card.last4 } : null,
        balanceAfter: balanceAfter === null || balanceAfter === undefined ? row.balanceAfter : balanceAfter,
        time: row.createdAt
    };
}

function historyOf(userId) {
    return ledger.listForUser(userId, 200).map(row => txView(row, userId));
}

/* The two cards, their balances, the total, and the history. */
function walletOf(userId) {
    /* Pending rows finish by themselves after a short wait. */
    if (ledger.hasOldPending(userId, PENDING_DONE_MS)) {
        store.transaction(() => ledger.completePending(userId, PENDING_DONE_MS));
    }

    const rows = wallets.ensure(userId);
    return {
        balance: wallets.totalOf(rows),
        wallets: rows.map(wallets.walletView),
        transactions: historyOf(userId)
    };
}

router.get('/wallet', requireAuth, (req, res) => {
    res.json(walletOf(req.user.id));
});

/* Used by the Send form. It finds a person by username, by email, or by the
   wallet ID shown on their Profile page. */
router.get('/users/lookup', requireAuth, (req, res) => {
    const wanted = String(req.query.q || req.query.username || '').trim().replace(/^@/, '');
    if (!wanted) {
        return res.status(400).json({ error: 'Type a username, an email or a wallet ID.', code: 'bad_username' });
    }

    let row = null;
    if (/^TC-\d{3,9}$/i.test(wanted)) {
        row = users.findById(Number(wanted.slice(3)));
    } else if (wanted.includes('@')) {
        row = users.findByEmail(wanted.toLowerCase());
    } else if (/^[a-z0-9_]{3,20}$/i.test(wanted)) {
        row = users.findByUsername(wanted);
    } else {
        return res.status(400).json({ error: 'Type a username, an email or a wallet ID.', code: 'bad_username' });
    }

    if (!row) {
        return res.status(404).json({ error: 'We could not find that user.', code: 'no_user' });
    }
    if (row.id === req.user.id) {
        return res.status(400).json({ error: 'You cannot send money to yourself.', code: 'self' });
    }

    res.json({ username: row.username, fullName: row.fullName, walletId: walletIdOf(row) });
});

/* Cash in, cash out, send, load, transfer, bills.
   The browser sends the amount and the PIN. The server checks everything,
   moves the money, and saves the row in one all-or-nothing step. */
router.post('/transactions', requireAuth, async (req, res, next) => {
    try {
        const type = String(req.body.type || '');
        const amount = Number(req.body.amountCents);

        /* The page sends one request id for each confirmation. A second copy of
           the same request (a double click, a retry, two tabs) finds the row
           that is already saved and moves no money again. */
        const requestId = String(req.body.requestId || '').slice(0, 64);
        if (requestId) {
            const done = ledger.findByRequestId(req.user.id, requestId);
            if (done) {
                return res.json({ transaction: txView(done, req.user.id), wallet: walletOf(req.user.id) });
            }
        }

        if (!Object.prototype.hasOwnProperty.call(IS_OUTGOING, type) || type === 'receive') {
            return res.status(400).json({ error: 'Unknown transaction type.', code: 'bad_type' });
        }
        if (!Number.isInteger(amount) || amount <= 0) {
            return res.status(400).json({ error: 'Enter an amount greater than ₱0.00.', code: 'bad_amount' });
        }
        if (amount > MAX_TX_CENTS) {
            return res.status(400).json({ error: `The maximum per transaction is ₱${(MAX_TX_CENTS / 100).toLocaleString('en-PH')}.`, code: 'bad_amount' });
        }

        const channelKey = type === 'send' ? 'wallet' : String(req.body.channelKey || '');
        const channel = findChannel(type, channelKey);
        if (!channel) {
            return res.status(400).json({ error: 'Please choose an option.', code: 'bad_channel' });
        }
        const fee = feeOf(channel, amount);

        /* Who receives the money (send only). */
        let receiverName = null;
        if (type === 'send') {
            const to = String(req.body.toUsername || '').trim().toLowerCase();
            if (!/^[a-z0-9_]{3,20}$/.test(to)) {
                return res.status(400).json({ error: 'Enter the username of the person you are paying.', code: 'bad_username' });
            }
            if (to === req.user.username) {
                return res.status(400).json({ error: 'You cannot send money to yourself.', code: 'self' });
            }
            if (!users.findByUsername(to)) {
                return res.status(404).json({ error: 'We could not find that user.', code: 'no_user' });
            }
            receiverName = to;
        }

        /* The PIN is compared with the bcrypt hash. The browser never sees the hash.
           A wrong PIN is counted here, so the limit cannot be skipped. */
        if (NEEDS_PIN[type]) {
            const wait = pinWaitLeft(req.user.id);
            if (wait) {
                return res.status(429).json({
                    error: `Too many wrong PINs. Try again in ${Math.ceil(wait / 60000)} minute(s).`,
                    code: 'pin_locked'
                });
            }

            const pin = String(req.body.pin || '');
            if (!/^\d{4,6}$/.test(pin)) {
                return res.status(400).json({ error: 'Enter your 4-6 digit PIN.', code: 'bad_pin' });
            }
            if (!(await bcrypt.compare(pin, req.user.pinHash))) {
                const rec = pinFails.get(req.user.id) || { count: 0, until: 0 };
                rec.count += 1;
                let message = `Incorrect PIN. ${PIN_TRIES - rec.count} attempt(s) left.`;
                if (rec.count >= PIN_TRIES) {
                    rec.count = 0;
                    rec.until = Date.now() + PIN_WAIT_MS;
                    message = 'Too many wrong PINs. Please wait 15 minutes before you try again.';
                }
                pinFails.set(req.user.id, rec);
                return res.status(400).json({ error: message, code: 'bad_pin' });
            }
            pinFails.delete(req.user.id);
        }

        /* Which card pays or receives. No id, or a card of another account,
           falls back to the first card, so a bad id can never touch money. */
        const chosen = wallets.byId(req.user.id, req.body.walletId) || wallets.firstOf(req.user.id);

        /* COMPLEX PART: everything below is ONE all-or-nothing step.
           Every check is made again here with the newest balances. If any line
           throws, both balances and the ledger row are left exactly as they were.
           Node runs this block without interruption, so two requests at the
           same time can never spend the same money twice. */
        let row;
        try {
            row = store.transaction(() => {
                const sender = users.findById(req.user.id);
                const receiver = receiverName ? users.findByUsername(receiverName) : null;
                if (receiverName && !receiver) {
                    throw new ApiError(404, 'We could not find that user.', 'no_user');
                }

                const card = walletStore.findById(chosen.id);
                const total = amount + fee;
                let senderAfter;

                if (IS_OUTGOING[type]) {
                    /* Daily limit: the money that left this account today. */
                    const midnight = new Date();
                    midnight.setHours(0, 0, 0, 0);
                    const spentToday = store.get().transactions
                        .filter(r => r.senderId === sender.id && Date.parse(r.createdAt) >= midnight.getTime())
                        .reduce((sum, r) => sum + r.amount + r.fee, 0);
                    if (spentToday + total > MAX_DAILY_CENTS) {
                        throw new ApiError(400,
                            `This goes over the daily limit of ${peso(MAX_DAILY_CENTS)}. ` +
                            `${peso(Math.max(0, MAX_DAILY_CENTS - spentToday))} is left for today.`,
                            'over_daily_limit');
                    }

                    if (total > card.balance) {
                        throw new ApiError(400, `Not enough balance on the ${card.label} card for this transaction.`, 'no_balance');
                    }
                    senderAfter = card.balance - total;
                } else {
                    if (card.balance + amount > MAX_BALANCE_CENTS) {
                        throw new ApiError(400, 'This would go over the wallet limit.', 'over_limit');
                    }
                    senderAfter = card.balance + amount;
                }

                let receiverCard = null;
                let receiverAfter = null;
                if (receiver) {
                    receiverCard = wallets.firstOf(receiver.id);   /* a send lands on the first card */
                    receiverAfter = receiverCard.balance + amount;
                    if (receiverAfter > MAX_BALANCE_CENTS) {
                        throw new ApiError(400, 'The receiver wallet is already at its limit.', 'over_limit');
                    }
                }

                walletStore.setBalance(card.id, senderAfter);
                if (receiverCard) walletStore.setBalance(receiverCard.id, receiverAfter);

                const details = type === 'send'
                    ? {
                        toUsername: receiver.username, toName: receiver.fullName,
                        fromUsername: sender.username, fromName: sender.fullName
                    }
                    : cleanDetails(req.body.details);

                const ref = 'TC-' + Date.now().toString(36).toUpperCase()
                    + crypto.randomBytes(3).toString('hex').toUpperCase();

                return ledger.add({
                    ref, type,
                    senderId: type === 'cashin' ? null : sender.id,
                    receiverId: type === 'send' ? receiver.id : (type === 'cashin' ? sender.id : null),
                    channel: channel.label,
                    details,
                    amount, fee,
                    status: channel.status || 'Completed',
                    balanceAfter: senderAfter,
                    otherBalanceAfter: receiverAfter === null ? senderAfter : receiverAfter,
                    walletId: card.id,
                    receiverWalletId: receiverCard ? receiverCard.id : null,
                    requestId
                });
            });
        } catch (err) {
            if (err instanceof ApiError) {
                return res.status(err.status).json({ error: err.message, code: err.apiCode });
            }
            throw err;
        }

        return res.json({
            transaction: txView(row, req.user.id),
            wallet: walletOf(req.user.id)
        });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
