/* DATA LAYER, part 5: the ledger (transaction history).
   Finished transactions are never edited or deleted. A correction would be a
   new row. That is the "auditability" rule in the guidelines.

   Backed by data/tethys_transactions.json through jsonStore.js. */

const store = require('./jsonStore');

/* Newest first. A row belongs to both people it touches. */
function listForUser(userId, limit = 200) {
    const id = Number(userId);
    const out = [];
    const all = store.get().transactions;

    for (let i = all.length - 1; i >= 0 && out.length < limit; i -= 1) {
        if (all[i].senderId === id || all[i].receiverId === id) out.push(all[i]);
    }
    return structuredClone(out);
}

/* One row by the id the browser sent with it. This stops a second click from
   paying twice: the same request finds the row that is already saved. */
function findByRequestId(userId, requestId) {
    if (!requestId) return null;
    const id = Number(userId);
    const row = store.get().transactions.find(r =>
        r.requestId === requestId && (r.senderId === id || r.receiverId === id));
    return row ? structuredClone(row) : null;
}

/* A pending withdrawal or transfer turns Completed after a short wait.
   The money already left the wallet, so only the status changes.
   Call inside store.transaction(). */
function completePending(userId, olderThanMs) {
    const id = Number(userId);
    let changed = 0;
    store.get().transactions.forEach(row => {
        const mine = row.senderId === id || row.receiverId === id;
        if (mine && row.status === 'Pending' && Date.now() - Date.parse(row.createdAt) > olderThanMs) {
            row.status = 'Completed';
            changed += 1;
        }
    });
    return changed;
}

/* true when this account has a pending row that is old enough to finish */
function hasOldPending(userId, olderThanMs) {
    const id = Number(userId);
    return store.get().transactions.some(row =>
        (row.senderId === id || row.receiverId === id)
        && row.status === 'Pending'
        && Date.now() - Date.parse(row.createdAt) > olderThanMs);
}

/* WRITE: call only inside store.transaction(). */
function add(entry) {
    const row = Object.assign({}, entry, {
        id: store.nextId('transactions'),
        createdAt: new Date().toISOString()
    });
    store.get().transactions.push(row);
    return structuredClone(row);
}

module.exports = { listForUser, findByRequestId, hasOldPending, completePending, add };
