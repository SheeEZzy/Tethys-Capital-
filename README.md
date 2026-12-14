# Tethys Capital

A demo e-wallet for the BSIT-1A project by Linux Rouchiel B. Laviña, Joseph Marie Emmanuel de la Cerna,
Chino Andreas Bono and John Steve Bulanon.

No real money moves. Every peso is pretend, and the buttons only change numbers in two local JSON files.

## What is inside

- `index.html`, `css/styles.css`, `js/script.js` — the page you see in the browser.
- `server/` — the Node.js server. It answers the page, checks every rule and owns the balance.
- `data/tethys_accounts.json` — accounts, cards and log-in sessions.
- `data/tethys_transactions.json` — the transaction history.
- `CODE-GUIDE.md` — a plain-English guide to every file, for readers who do not program.

The server makes the two data files on the first start. The balance is a number on each card.
Only the server writes it, and only inside an all-or-nothing step. The browser sends an amount and
a PIN; it never sends a balance.

## What you need

- Node.js 22.5 or newer (`node -v` must show v22.5.0 or higher). Tested on v26.14.0.

## Run it

```
npm install
npm start
```

Open http://localhost:3000

`npm run dev` restarts the server by itself when you change a file.

## First use

1. Click **Register** and make the first account. Use a password of 8 or more characters and a PIN of 4-6 digits.
2. Open Cash In and add some money. Both cards start at ₱0.00.
3. To test Send, register a second account in a private window, then send money to its username.
4. Both dashboards change. The sender sees "To @name"; the receiver sees "From @name".

## Screen sizes

- **Desktop (1025px and wider):** the sidebar rail on the left. The arrow at its top widens it to show the page names.
- **Tablet and phone (1024px and narrower):** the sidebar is hidden and the bottom bar shows the four pages.
  The gear at the top right opens Settings.
- **Phone (768px and narrower):** the page becomes one column.

## One theme

The app has a single look: Midnight Purple. Every colour is a plain value in `css/styles.css`.
There is no theme button and no theme picker.

## Log-in rules

- The password and the PIN are hashed with bcrypt (10 rounds) before they are saved.
- Log-in sets one random session cookie. The `sessions` list in `data/tethys_accounts.json` holds the matching row.
- Every money address needs that cookie. Without it the server answers 401.
- Log out deletes the row and the cookie.
- Five wrong PINs in a row block money moves for 15 minutes.

## Addresses (API)

| Method | Address | What it does |
| --- | --- | --- |
| POST | `/api/register` | Makes an account and logs in |
| POST | `/api/login` | Checks the password and starts a session |
| POST | `/api/logout` | Ends the session |
| GET | `/api/me` | The logged-in account |
| PUT | `/api/profile` | Nickname, name, contact, email, picture |
| POST | `/api/change-password` | New password (needs the old one) |
| POST | `/api/change-pin` | New PIN (needs the old one) |
| GET | `/api/wallet` | The two cards, their balances and the history |
| GET | `/api/users/lookup?q=` | Finds a user for the Send form |
| POST | `/api/transactions` | Cash in, cash out, send, load, transfer, bills |

## Start with empty data again

Stop the server, then delete `data/tethys_accounts.json` and `data/tethys_transactions.json`.
Start the server again. It makes two new empty files.

Do not delete `data/` while the server is running.

## Put it on GitHub

```
git init
git add .
git commit -m "Tethys Capital full stack version"
git branch -M main
git remote add origin https://github.com/USERNAME/REPOSITORY.git
git push -u origin main
```

`node_modules/` stays out of the repository. The two `data/*.json` files are included, so the demo
accounts come with the code. They hold hashed passwords only, never plain ones.

A new person who clones the repository only runs `npm install` and `npm start`.

**GitHub Pages cannot run Node.js.** Pages only sends files to the browser, so it shows the log-in
screen and then says "Cannot reach the server". To give the teacher a working link, put the same
repository on a free Node host (Render, Railway or Fly.io):

- Build command: `npm install`
- Start command: `npm start`
- The host sets `PORT`; the server then listens on `0.0.0.0` and the site opens to the internet.

The free plan has a temporary disk, so the accounts reset when the host restarts. That is fine for a demo.

## Problems

| What you see | What to do |
| --- | --- |
| `Cannot reach the server` | The server is not running. Run `npm start`. |
| `EADDRINUSE` | Port 3000 is busy. Run `PORT=3001 npm start`, then open http://localhost:3001. |
| `data/tethys_accounts.json is damaged` | Fix the file, or delete it to start with empty data. |
| Log-in works but the balance stays ₱0.00 | That is correct for a new account. Use Cash In first. |
