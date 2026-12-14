/* DATA LAYER, part 2: users.
   Reads and writes user records only. It does not check passwords or decide
   who may log in: that belongs to routes/auth.js.

   Backed by data/tethys_accounts.json through jsonStore.js. */

const store = require('./jsonStore');

/* Reads return copies, so a caller cannot change saved data by accident. */
function findByUsername(username) {
    const name = String(username || '').trim().toLowerCase();
    const user = store.get().users.find(u => u.username === name);
    return user ? structuredClone(user) : null;
}

function findByEmail(email) {
    const mail = String(email || '').trim().toLowerCase();
    if (!mail) return null;
    const user = store.get().users.find(u => (u.email || '') === mail);
    return user ? structuredClone(user) : null;
}

function findById(id) {
    const user = store.get().users.find(u => u.id === Number(id));
    return user ? structuredClone(user) : null;
}

/* WRITES: call only inside store.transaction(), so they can be undone. */
function insert({ username, fullName, passwordHash, pinHash, email }) {
    const user = {
        id: store.nextId('users'),
        username: String(username).trim().toLowerCase(),
        fullName,
        passwordHash,     /* already scrambled by bcrypt before it gets here */
        pinHash,          /* same for the PIN */
        /* Profile details. They live on the server, so another browser sees them too. */
        email: email || '',
        nickname: '',
        firstName: '',
        lastName: '',
        contact: '',
        photo: '',
        photoAt: '',
        createdAt: new Date().toISOString()
    };
    store.get().users.push(user);
    return structuredClone(user);
}

/* Changes only the fields that were sent. */
function updateProfile(id, changes) {
    const user = store.get().users.find(u => u.id === Number(id));
    if (!user) throw new Error('USER_NOT_FOUND');
    Object.assign(user, changes);
    return structuredClone(user);
}

function setPasswordHash(id, hash) {
    const user = store.get().users.find(u => u.id === Number(id));
    if (!user) throw new Error('USER_NOT_FOUND');
    user.passwordHash = hash;
}

function setPinHash(id, hash) {
    const user = store.get().users.find(u => u.id === Number(id));
    if (!user) throw new Error('USER_NOT_FOUND');
    user.pinHash = hash;
}

module.exports = {
    findByUsername, findByEmail, findById, insert, updateProfile, setPasswordHash, setPinHash
};
