/* DATA LAYER, part 1: the storage engine.
   The database is now TWO plain files in data/:
     - tethys_accounts.json   (users, wallets, sessions, account counters)
     - tethys_transactions.json   (transaction history, transaction counter)
   This file loads both, joins them in memory, and saves each one separately.
   It still looks like one object to the rest of the server.                 */

const fs = require('node:fs');
const path = require('node:path');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');

const ACCOUNTS_FILE = path.join(DATA_DIR, 'tethys_accounts.json');
const TRANSACTIONS_FILE = path.join(DATA_DIR, 'tethys_transactions.json');

/* What a brand-new accounts file looks like. */
function emptyAccounts() {
    return {
        counters: { users: 0, wallets: 0 },
        users: [],
        wallets: [],
        sessions: []
    };
}

/* What a brand-new transactions file looks like. */
function emptyTransactions() {
    return {
        counters: { transactions: 0 },
        transactions: []
    };
}

/* The shape the rest of the server still expects from the old single file. */
function emptyData() {
    return {
        counters: { users: 0, wallets: 0, transactions: 0 },
        users: [],
        wallets: [],
        sessions: [],
        transactions: []
    };
}

function loadAccountsFromDisk() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(ACCOUNTS_FILE)) return emptyAccounts();

    try {
        return Object.assign(emptyAccounts(), JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8')));
    } catch (err) {
        throw new Error('data/tethys_accounts.json is damaged. Fix or delete it, then start the server again.');
    }
}

function loadTransactionsFromDisk() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(TRANSACTIONS_FILE)) return emptyTransactions();

    try {
        return Object.assign(emptyTransactions(), JSON.parse(fs.readFileSync(TRANSACTIONS_FILE, 'utf8')));
    } catch (err) {
        throw new Error('data/tethys_transactions.json is damaged. Fix or delete it, then start the server again.');
    }
}

/* Load both files, then combine them into the single object the store still exports. */
function loadFromDisk() {
    const accounts = loadAccountsFromDisk();
    const transactions = loadTransactionsFromDisk();

    return Object.assign(emptyData(), accounts, transactions);
}

/* The largest id in a list, or 0 when the list is empty. */
function highestId(rows) {
    return rows.reduce((max, row) => (Number.isInteger(row.id) && row.id > max ? row.id : max), 0);
}

/* COMPLEX PART: two records with the same id.
   An old data file can hold them when its counter was reset. The page then
   draws one account's cards twice, and shows the wrong balance.
   The first record with an id keeps it. A later record gets a new id, and the
   cards made at the same moment as that account move with it.
   A saved transaction always used the first record with its id, so its links
   stay correct and its row is not touched. */
function repairDuplicateIds(dataToFix) {
    let nextUser = highestId(dataToFix.users);
    let nextWallet = highestId(dataToFix.wallets);
    const seenUsers = new Set();
    const seenWallets = new Set();
    const owner = new Map();       /* wallet row -> the new id of its account */
    let fixed = 0;

    dataToFix.users.forEach(user => {
        const oldId = Number(user.id);
        if (seenUsers.has(oldId)) {
            user.id = nextUser += 1;
            fixed += 1;
        } else {
            seenUsers.add(oldId);
        }

        /* Registration makes the cards in the same moment as the account,
           so the times tell which cards belong to this account. */
        const born = Date.parse(user.createdAt);
        dataToFix.wallets
            .filter(w => !owner.has(w) && Number(w.userId) === oldId
                         && Math.abs(Date.parse(w.createdAt) - born) < 60 * 1000)
            .forEach(w => owner.set(w, user.id));
    });

    dataToFix.wallets.forEach(wallet => {
        const oldId = Number(wallet.id);
        const firstOwner = dataToFix.users.find(u => Number(u.id) === Number(wallet.userId));
        wallet.userId = owner.get(wallet) || (firstOwner ? firstOwner.id : Number(wallet.userId));

        if (seenWallets.has(oldId)) {
            wallet.id = nextWallet += 1;
            fixed += 1;
        } else {
            seenWallets.add(oldId);
        }
    });

    return fixed;
}

let data = loadFromDisk();
let depth = 0;   /* how many transaction() calls are open right now */

/* Runs once on start. A clean file changes nothing. */
if (repairDuplicateIds(data)) {
    saveToDisk();
    console.log('Repaired duplicate ids in data/. Each account now has its own cards again.');
}

/* Writes each file separately through a temp file, so a crash cannot leave a
   half-written file for either accounts or transactions. */
function saveToDisk() {
    const tempAccounts = ACCOUNTS_FILE + '.tmp';
    const tempTransactions = TRANSACTIONS_FILE + '.tmp';

    fs.writeFileSync(tempAccounts, JSON.stringify({
        counters: data.counters,
        users: data.users,
        wallets: data.wallets,
        sessions: data.sessions
    }, null, 2));
    fs.renameSync(tempAccounts, ACCOUNTS_FILE);

    fs.writeFileSync(tempTransactions, JSON.stringify({
        counters: data.counters,
        transactions: data.transactions
    }, null, 2));
    fs.renameSync(tempTransactions, TRANSACTIONS_FILE);
}

/* The live data. Other files READ it freely; they CHANGE it only inside transaction(). */
function get() {
    return data;
}

/* An id is never used twice. The counter is checked against the saved records,
   so a counter that was reset can no longer make two records share one id. */
function nextId(listName) {
    const list = data[listName] || [];
    const highest = highestId(list);
    data.counters[listName] = Math.max(data.counters[listName] || 0, highest) + 1;
    return data.counters[listName];
}

/* COMPLEX PART: all-or-nothing changes.
   work() may change anything. If it finishes, both files are saved in one step.
   If it throws, every change is undone and nothing is saved.
   work() must be plain (not async). Node runs it without interruption, so two
   requests can never change a balance at the same moment.
   A transaction() started inside another one simply joins it. */
function transaction(work) {
    if (depth > 0) return work(data);

    depth += 1;
    const snapshot = JSON.stringify(data);
    try {
        const result = work(data);
        if (result && typeof result.then === 'function') {
            throw new Error('store.transaction() needs a plain function, not an async one.');
        }
        saveToDisk();
        return result;
    } catch (err) {
        data = JSON.parse(snapshot);   /* undo */
        throw err;
    } finally {
        depth -= 1;
    }
}

module.exports = { get, nextId, transaction };
