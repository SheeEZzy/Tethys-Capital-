/* Demo accounts for the teacher.
   A free host has no permanent disk. When the site sleeps or restarts, data/
   goes back to the copy in GitHub, so accounts made by hand can vanish.
   This file makes two accounts with known passwords on every start.
   Run once, on start, after the data files are loaded. */

const bcrypt = require('bcryptjs');
const store = require('./store/jsonStore');
const users = require('./store/userStore');
const wallets = require('./wallets');

const BCRYPT_ROUNDS = 10;   /* the same number the register address uses */

/* The known demo accounts. Change a word here and the guide in README must change too. */
const DEMO_ACCOUNTS = [
    {
        username: 'alice',
        fullName: 'Alice Reyes',
        email: 'alice@example.com',
        password: 'password123',
        pin: '1234'
    },
    {
        username: 'bob',
        fullName: 'Bob Santos',
        email: 'bob@example.com',
        password: 'password123',
        pin: '1234'
    }
];

/* Makes each account that is missing. An account that exists is left alone,
   so a changed password or a new balance is never overwritten. */
async function seedDemoAccounts() {
    const made = [];

    for (const demo of DEMO_ACCOUNTS) {
        if (users.findByUsername(demo.username)) continue;

        const passwordHash = await bcrypt.hash(demo.password, BCRYPT_ROUNDS);
        const pinHash = await bcrypt.hash(demo.pin, BCRYPT_ROUNDS);

        /* The account and its two cards are saved together, or not at all. */
        store.transaction(() => {
            const user = users.insert({
                username: demo.username,
                fullName: demo.fullName,
                passwordHash,
                pinHash,
                email: demo.email
            });
            wallets.createForNewUser(user.id);
        });

        made.push(demo.username);
    }

    if (made.length) {
        console.log(`Demo accounts ready: ${made.join(', ')}. Password: password123. PIN: 1234.`);
    }
}

module.exports = { seedDemoAccounts, DEMO_ACCOUNTS };
