/* The two cards that hold money.
   Each account has two wallets, one behind each card, and each wallet keeps its
   own balance. The server owns both balances; the page only draws what it gets. */

const store = require('./store/jsonStore');
const walletStore = require('./store/walletStore');

/* The demo cards: the art file, the printed details, and the starting amount. */
const CARDS = [
    { slot: 1, label: 'Arasaka Red',  last4: '8761', expiry: '8/77', art: 'CreditCrd-1.png', startCents: 0 },
    { slot: 2, label: 'Arasaka Gold', last4: '8672', expiry: '9/76', art: 'CreditCrd-2.png', startCents: 0 }
];

/* A card that is not in the list still gets a plain label, never an error. */
function cardOf(slot) {
    return CARDS.find(c => c.slot === slot) || CARDS[0];
}

/* One wallet, in the shape the page draws. */
function walletView(row) {
    const card = cardOf(row.slot);
    return {
        id: row.id,
        slot: row.slot,
        label: row.label,
        last4: row.last4,
        expiry: card.expiry,
        art: card.art,
        balance: row.balance
    };
}

/* Registration: both cards, each with its starting amount.
   Call inside store.transaction() so the account and its cards are saved together. */
function createForNewUser(userId) {
    CARDS.forEach(c => walletStore.insert(userId, {
        slot: c.slot, label: c.label, last4: c.last4, balance: c.startCents
    }));
}

/* Any account that has no wallet rows gets them now, with 0 on each,
   so money never appears from nothing. */
function ensure(userId) {
    const rows = walletStore.listForUser(userId);
    const missing = CARDS.filter(c => !rows.some(w => w.slot === c.slot));
    if (!missing.length) return rows;

    store.transaction(() => {
        missing.forEach(c => walletStore.insert(userId, {
            slot: c.slot, label: c.label, last4: c.last4, balance: 0
        }));
    });
    return walletStore.listForUser(userId);
}

function totalOf(rows) {
    return rows.reduce((sum, row) => sum + row.balance, 0);
}

/* The wallet that receives money (a send lands on the first card). */
function firstOf(userId) {
    return ensure(userId)[0];
}

/* The page sends a wallet id. An id that is not this user's is ignored. */
function byId(userId, id) {
    const wanted = Number(id);
    return ensure(userId).find(w => w.id === wanted) || null;
}

/* The card name and digits for a receipt row. */
function labelOf(walletId) {
    if (!walletId) return null;
    const row = walletStore.findById(walletId);
    return row ? { label: row.label, last4: row.last4 } : null;
}

module.exports = {
    walletView, createForNewUser, ensure, totalOf, firstOf, byId, labelOf
};
