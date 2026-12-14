/* Tethys Capital server.
   It sends the web page to the browser and answers the /api addresses.
   Start it with: npm start */

const path = require('node:path');
const express = require('express');
const { attachUser } = require('./session');
const { router: authRoutes } = require('./routes/auth');
const walletRoutes = require('./routes/wallet');
const { seedDemoAccounts } = require('./seed');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
/* On your laptop the site stays on this computer only.
   On a host such as Render, PORT is set, so the site opens to the internet. */
const HOST = process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');
const ROOT = path.join(__dirname, '..');

app.disable('x-powered-by');
app.use(express.json({ limit: '160kb' }));   /* room for the small profile picture */
app.use(attachUser);

app.use('/api', authRoutes);
app.use('/api', walletRoutes);

/* The page itself: index.html, css, js and the pictures it shows.
   Only these files are sent, so config, server code and data stay private. */
const PAGE_FILES = ['/index.html', '/logo-tc.png', '/CreditCrd-1.png', '/CreditCrd-2.png'];
app.get('/', (req, res) => res.sendFile(path.join(ROOT, 'index.html')));
app.get(PAGE_FILES, (req, res) => res.sendFile(path.join(ROOT, req.path)));
app.use('/css', express.static(path.join(ROOT, 'css')));
app.use('/js', express.static(path.join(ROOT, 'js')));

app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown address.', code: 'not_found' }));

app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'The server hit a problem. Please try again.' });
});

/* Two demo accounts with known passwords are made before the site opens.
   A free host wipes data/ when it sleeps, so this puts them back each time. */
seedDemoAccounts()
    .catch(err => console.error('Could not make the demo accounts:', err.message))
    .finally(() => {
        app.listen(PORT, HOST, () => {
            console.log(`Tethys Capital is running at http://localhost:${PORT}`);
        });
    });
