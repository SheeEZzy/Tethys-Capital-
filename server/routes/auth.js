/* Accounts: register, log in, log out, change password, change PIN. */

const express = require('express');
const bcrypt = require('bcryptjs');
const store = require('../store/jsonStore');
const users = require('../store/userStore');
const wallets = require('../wallets');
const { ApiError } = require('../errors');
const {
    createSession, destroySession, setCookie, clearCookie
} = require('../session');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

const BCRYPT_ROUNDS = 10;   /* how many times bcrypt mixes the password */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHOTO_MAX = 120000;               /* about 90 KB; the page sends a small picture */
const PHOTO_WAIT_MS = 30 * 864e5;       /* a new picture stays for 30 days */

/* The public name of the account, like TC-000001. Used for receiving money. */
function walletIdOf(row) {
    return 'TC-' + String(row.id).padStart(6, '0');
}

/* What the browser is allowed to know about an account. The hashes stay here.
   The balance is the total of the two cards. An account is Verified once it
   has an email address. */
function userView(row) {
    return {
        id: row.id,
        username: row.username,
        fullName: row.fullName,
        email: row.email || '',
        nickname: row.nickname || '',
        firstName: row.firstName || '',
        lastName: row.lastName || '',
        contact: row.contact || '',
        photo: row.photo || '',
        photoAt: row.photoAt || '',
        status: row.email ? 'Verified' : 'Unverified',
        walletId: walletIdOf(row),
        balance: wallets.totalOf(wallets.ensure(row.id)),
        createdAt: row.createdAt
    };
}

router.post('/register', async (req, res, next) => {
    try {
        const fullName = String(req.body.fullName || '').trim().replace(/\s+/g, ' ');
        const username = String(req.body.username || '').trim().toLowerCase();
        const password = String(req.body.password || '');
        const pin = String(req.body.pin || '');
        const email = String(req.body.email || '').trim().toLowerCase();

        if (!/^[A-Za-z\u00C0-\u024F' .-]{2,60}$/.test(fullName)) {
            return res.status(400).json({ error: 'Full name: 2-60 letters.', code: 'bad_name' });
        }
        if (!/^[a-z0-9_]{3,20}$/.test(username)) {
            return res.status(400).json({ error: 'Username: 3-20 letters, numbers or _.', code: 'bad_username' });
        }
        if (password.length < 8) {
            return res.status(400).json({ error: 'Password needs at least 8 characters.', code: 'bad_password' });
        }
        if (!/^\d{4,6}$/.test(pin)) {
            return res.status(400).json({ error: 'PIN must be 4-6 digits.', code: 'bad_pin_format' });
        }
        if (email && !EMAIL_RE.test(email)) {
            return res.status(400).json({ error: 'Enter a valid email address.', code: 'bad_email' });
        }
        if (email && users.findByEmail(email)) {
            return res.status(409).json({ error: 'That email is already used by another account.', code: 'email_taken' });
        }

        if (users.findByUsername(username)) {
            return res.status(409).json({ error: 'That username is already taken.', code: 'username_taken' });
        }

        const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
        const pinHash = await bcrypt.hash(pin, BCRYPT_ROUNDS);

        /* The account and its two cards are saved together, or not at all.
           The name is checked again here, because someone else may have taken it
           while the passwords were being scrambled. */
        const user = store.transaction(() => {
            if (users.findByUsername(username)) {
                throw new ApiError(409, 'That username is already taken.', 'username_taken');
            }
            const created = users.insert({ username, fullName, passwordHash, pinHash, email });
            wallets.createForNewUser(created.id);
            return created;
        });

        setCookie(res, createSession(user.id));
        res.status(201).json(userView(user));
    } catch (err) {
        if (err instanceof ApiError) {
            return res.status(err.status).json({ error: err.message, code: err.apiCode });
        }
        next(err);
    }
});

router.post('/login', async (req, res, next) => {
    try {
        const username = String(req.body.username || '').trim().toLowerCase();
        const password = String(req.body.password || '');

        const row = users.findByUsername(username);
        const ok = row ? await bcrypt.compare(password, row.passwordHash) : false;

        if (!ok) {
            return res.status(401).json({ error: 'Wrong username or password.', code: 'bad_login' });
        }

        setCookie(res, createSession(row.id));
        res.json(userView(row));
    } catch (err) {
        next(err);
    }
});

router.post('/logout', (req, res) => {
    destroySession(req);
    clearCookie(res);
    res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
    res.json(userView(req.user));
});

/* Profile details: nickname, real name, contact, email and picture.
   Only the fields that were sent are changed, so one address serves all the
   buttons on the Profile page. Everything is checked here, not in the browser. */
router.put('/profile', requireAuth, (req, res, next) => {
    try {
        const body = req.body || {};
        const changes = {};
        const no = (msg) => res.status(400).json({ error: msg, code: 'bad_profile' });

        if (body.nickname !== undefined) {
            const nick = String(body.nickname).trim();
            if (!/^[A-Za-z0-9._]{3,20}$/.test(nick)) {
                return no('Nickname: 3-20 letters, numbers, dots or underscores.');
            }
            changes.nickname = nick;
        }
        const nameRule = /^[A-Za-z\u00C0-\u024F' -]{2,30}$/;
        if (body.firstName !== undefined) {
            const first = String(body.firstName).trim();
            if (!nameRule.test(first)) return no('First name: 2-30 letters.');
            changes.firstName = first;
        }
        if (body.lastName !== undefined) {
            const last = String(body.lastName).trim();
            if (!nameRule.test(last)) return no('Last name: 2-30 letters.');
            changes.lastName = last;
        }
        if (body.contact !== undefined) {
            const contact = String(body.contact).trim();
            if (contact && !/^[0-9+() -]{7,15}$/.test(contact)) return no('Contact number: 7-15 digits.');
            changes.contact = contact;
        }
        if (body.email !== undefined) {
            const email = String(body.email).trim().toLowerCase();
            if (!EMAIL_RE.test(email)) return no('Enter a valid email address.');
            const other = users.findByEmail(email);
            if (other && other.id !== req.user.id) return no('That email is already used by another account.');
            changes.email = email;
        }
        if (body.photo !== undefined) {
            const photo = String(body.photo);
            if (!photo.startsWith('data:image/') || photo.length > PHOTO_MAX) {
                return no('That picture is too big. Choose a smaller one.');
            }
            const left = req.user.photoAt ? PHOTO_WAIT_MS - (Date.now() - Date.parse(req.user.photoAt)) : 0;
            if (left > 0) {
                return no(`You can change your picture again in ${Math.ceil(left / 864e5)} day(s).`);
            }
            changes.photo = photo;
            changes.photoAt = new Date().toISOString();
        }

        if (!Object.keys(changes).length) return no('Nothing to change.');
        store.transaction(() => users.updateProfile(req.user.id, changes));
        res.json(userView(users.findById(req.user.id)));
    } catch (err) {
        next(err);
    }
});

router.post('/change-password', requireAuth, async (req, res, next) => {
    try {
        const current = String(req.body.current || '');
        const next_ = String(req.body.next || '');

        if (!(await bcrypt.compare(current, req.user.passwordHash))) {
            return res.status(400).json({ error: 'Current password is incorrect.', code: 'bad_password' });
        }
        if (next_.length < 8) {
            return res.status(400).json({ error: 'New password needs at least 8 characters.', code: 'bad_password' });
        }

        const hash = await bcrypt.hash(next_, BCRYPT_ROUNDS);
        store.transaction(() => users.setPasswordHash(req.user.id, hash));
        res.json({ ok: true });
    } catch (err) {
        next(err);
    }
});

router.post('/change-pin', requireAuth, async (req, res, next) => {
    try {
        const current = String(req.body.currentPin || '');
        const nextPin = String(req.body.newPin || '');

        if (!(await bcrypt.compare(current, req.user.pinHash))) {
            return res.status(400).json({ error: 'Current PIN is incorrect.', code: 'bad_pin' });
        }
        if (!/^\d{4,6}$/.test(nextPin)) {
            return res.status(400).json({ error: 'New PIN must be 4-6 digits.', code: 'bad_pin_format' });
        }

        const hash = await bcrypt.hash(nextPin, BCRYPT_ROUNDS);
        store.transaction(() => users.setPinHash(req.user.id, hash));
        res.json({ ok: true });
    } catch (err) {
        next(err);
    }
});

module.exports = { router, walletIdOf };
