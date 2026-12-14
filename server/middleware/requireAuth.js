/* Every money route uses this. Without a session the answer is 401. */

function requireAuth(req, res, next) {
    if (!req.user) {
        return res.status(401).json({ error: 'Please log in first.', code: 'auth' });
    }
    next();
}

module.exports = requireAuth;
