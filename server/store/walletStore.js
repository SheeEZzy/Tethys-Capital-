/* DATA LAYER, part 3: the wallets (one behind each card).
   Each account has two. Each keeps its own balance.
   Money is always whole centavos (integers), never decimals.

   Backed by data/tethys_accounts.json through jsonStore.js. */

const store = require('./jsonStore');

function listForUser(userId) {
    const rows = store.get().wallets
        .filter(w => w.userId === Number(userId))
        .sort((a, b) => a.slot - b.slot);
    return structuredClone(rows);
}

function findById(id) {
    const wallet = store.get().wallets.find(w => w.id === Number(id));
    return wallet ? structuredClone(wallet) : null;
}

/* WRITES: call only inside store.transaction(). */
function insert(userId, { slot, label, last4, balance }) {
    const row = {
        id: store.nextId('wallets'),
        userId: Number(userId),
        slot,
        label,
        last4,
        balance,
        createdAt: new Date().toISOString()
    };
    store.get().wallets.push(row);
    return structuredClone(row);
}

/* The last safety net: a balance can never be saved below zero or with decimals. */
function setBalance(id, balance) {
    const wallet = store.get().wallets.find(w => w.id === Number(id));
    if (!wallet) throw new Error('WALLET_NOT_FOUND');
    if (!Number.isInteger(balance) || balance < 0) throw new Error('BAD_BALANCE');
    wallet.balance = balance;
}

module.exports = { listForUser, findById, insert, setBalance };
