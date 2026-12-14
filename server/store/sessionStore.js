/* DATA LAYER, part 4: log-in sessions.
   One row per logged-in browser: a random token and the user it belongs to.

   Backed by data/tethys_accounts.json through jsonStore.js. */

const store = require('./jsonStore');

/* The user id for a token, or null when it is unknown or too old. */
function userIdFor(token, maxAgeMs) {
    const session = store.get().sessions.find(s => s.token === token);
    if (!session) return null;
    if (Date.now() - session.createdAt > maxAgeMs) return null;
    return session.userId;
}

/* WRITES: call only inside store.transaction(). */
function insert(token, userId) {
    store.get().sessions.push({ token, userId: Number(userId), createdAt: Date.now() });
}

function remove(token) {
    const db = store.get();
    db.sessions = db.sessions.filter(s => s.token !== token);
}

function removeOlderThan(maxAgeMs) {
    const db = store.get();
    db.sessions = db.sessions.filter(s => Date.now() - s.createdAt <= maxAgeMs);
}

module.exports = { userIdFor, insert, remove, removeOlderThan };
