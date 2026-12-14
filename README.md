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

## Data model

Two JSON files hold all the data. `server/store/jsonStore.js` reads and writes them.

`data/tethys_accounts.json`

| List | Fields |
| --- | --- |
| `users` | `id`, `username`, `fullName`, `passwordHash`, `pinHash`, `email`, `nickname`, `firstName`, `lastName`, `contact`, `photo`, `photoAt`, `createdAt` |
| `wallets` | `id`, `userId`, `slot` (1 or 2), `label`, `last4`, `balance`, `createdAt` |
| `sessions` | `token`, `userId`, `createdAt` |
| `counters` | the next id for each list |

`data/tethys_transactions.json`

| List | Fields |
| --- | --- |
| `transactions` | `id`, `ref`, `type`, `status`, `amount`, `fee`, `senderId`, `receiverId`, `walletId`, `receiverWalletId`, `channel`, `details`, `balanceAfter`, `otherBalanceAfter`, `createdAt` |
| `counters` | the next id |

Rules:

- `amount`, `fee` and `balance` are whole centavos (integers). ₱1.00 is `100`. There are no decimals,
  so rounding cannot lose a peso.
- `type` is one of `cashin`, `cashout`, `send`, `load`, `transfer`, `bills`.
- `status` is `Completed`, `Pending` or `Failed`. A bank cash-out and a PESONet transfer start as
  `Pending` and turn `Completed` after about a minute.
- `senderId` is `null` for cash in.
- A saved transaction is never edited or deleted. A correction is a new row. That keeps the history
  honest.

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

## Test accounts and test flows

The server makes two demo accounts by itself every time it starts. The file `server/seed.js` does this.
You do not have to register them.

| Username | Password | PIN |
| --- | --- | --- |
| `alice` | `password123` | `1234` |
| `bob` | `password123` | `1234` |

An account that already exists is not touched, so a changed password or a new balance stays.
This helps on a free host: the host wipes `data/` when the site sleeps, and the two accounts come back
on the next start.

The repository also ships four older accounts: `shadow`, `shdwing`, `testrun1` and `admin`.
Their passwords are hashed, so nobody can read them. Use `alice` and `bob` for the demo.

For a clean test, do this first:

1. Stop the server.
2. Delete `data/tethys_accounts.json` and `data/tethys_transactions.json`.
3. Run `npm start`. The log says `Demo accounts ready: alice, bob.`
4. Log in as `alice`.
5. Open a private window and log in as `bob`.

Then run these flows:

| # | What to do | What you should see |
| --- | --- | --- |
| 1 | Log in as `alice` | The dashboard, balance ₱0.00, and the wallet ID |
| 2 | Cash In ₱500 from the linked bank account | A receipt, balance ₱500.00, a new row in History |
| 3 | Send ₱150 to `bob` | A review step first, then the receipt; `alice` has ₱350.00 |
| 4 | Log in as `bob` | Balance ₱150.00, and a row that says "From @alice" |
| 5 | Cash Out ₱100 to a bank account | Fee ₱15, status Pending, then Completed after about a minute |
| 6 | Open History. Filter by type and status. Search a word. | The list narrows. Click a row to open its receipt. |
| 7 | Try to send ₱0, ₱-5, `abc`, or more than the balance | A clear error under the field. The button does not send. |
| 8 | Type a wrong PIN five times | Money moves stop for 15 minutes |
| 9 | Click Send twice, fast | One transaction only |
| 10 | Log out, then open the page again | The log-in screen. The balance is still there. |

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

## Put it on the internet (free)

**GitHub Pages cannot run Node.js.** Pages only sends files to the browser, so it shows the log-in
screen and then says "Cannot reach the server".

Use Render instead. It runs Node.js, it has a free plan, and it does not ask for a card.
The file `render.yaml` in this repository tells Render what to do.

1. Go to https://render.com and sign up with your GitHub account.
2. Click **New** at the top right, then **Blueprint**.
3. Pick the `Tethys-Capital-` repository and click **Connect**.
4. Render reads `render.yaml`. Click **Apply**.
5. Wait about three minutes. The word **Live** appears.
6. Copy the address at the top, like `https://tethys-capital.onrender.com`. That is the link for your teacher.

Then:

- Open the link once before the demo. A free service sleeps after 15 minutes with no visitors.
  The next visitor waits about one minute while it wakes.
- The free plan has no permanent disk. The two data files go back to the saved copy when the service
  sleeps or deploys again. Accounts you register by hand can disappear after 15 quiet minutes.
  The demo accounts `alice` and `bob` do not disappear: the server makes them again on every start.
  Log in with `alice` / `password123` (PIN `1234`) and `bob` / `password123` (PIN `1234`).
- To change the code later, push to GitHub. Render deploys the new commit by itself.
- The host sets `PORT`, so the server listens on `0.0.0.0` and the site opens to the internet.
  Build command: `npm install`. Start command: `npm start`.

## Problems

| What you see | What to do |
| --- | --- |
| `Cannot reach the server` | The server is not running. Run `npm start`. |
| `EADDRINUSE` | Port 3000 is busy. Run `PORT=3001 npm start`, then open http://localhost:3001. |
| `data/tethys_accounts.json is damaged` | Fix the file, or delete it to start with empty data. |
| Log-in works but the balance stays ₱0.00 | That is correct for a new account. Use Cash In first. |
