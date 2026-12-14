/* Log-in sessions.
   The browser gets one random cookie. The data file holds the matching row,
   so the server knows who is asking on every request. */

const crypto = require('node:crypto');
const store = require('./store/jsonStore');
const sessions = require('./store/sessionStore');
const users = require('./store/userStore');

const COOKIE = 'tc_session';
const MAX_AGE = 7 * 24 * 60 * 60;   /* 7 days, in seconds */

function parseCookies(header) {
    const out = {};
    if (!header) return out;
    header.split(';').forEach(part => {
        const at = part.indexOf('=');
        if (at < 0) return;
        const key = part.slice(0, at).trim();
        const raw = part.slice(at + 1).trim();
        try { out[key] = decodeURIComponent(raw); }
        catch (err) { /* a broken cookie is ignored instead of crashing the request */ }
    });
    return out;
}

function tokenFrom(req) {
    return parseCookies(req.headers.cookie)[COOKIE] || null;
}

function createSession(userId) {
    const token = crypto.randomBytes(32).toString('hex');
    store.transaction(() => {
        sessions.removeOlderThan(MAX_AGE * 1000);   /* old log-ins are cleaned up here */
        sessions.insert(token, userId);
    });
    return token;
}

function userFrom(req) {
    const token = tokenFrom(req);
    if (!token) return null;
    const userId = sessions.userIdFor(token, MAX_AGE * 1000);
    return userId ? users.findById(userId) : null;
}

function destroySession(req) {
    const token = tokenFrom(req);
    if (token) store.transaction(() => sessions.remove(token));
}

function setCookie(res, token) {
    res.setHeader('Set-Cookie',
        `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE}`);
}

function clearCookie(res) {
    res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

/* Runs on every request: req.user is the account, or null. */
function attachUser(req, res, next) {
    req.user = userFrom(req);
    next();
}

module.exports = { attachUser, createSession, destroySession, setCookie, clearCookie };
