# Tethys Capital — Code Guide

This guide explains every part of the project in plain words. You do not need to program to read it.
Each part says **what it is**, **what it does**, and **what happens if you change it**.

---

## 1. The big picture

The project has two halves that talk to each other.

```
  YOUR BROWSER (front-end)                 THE SERVER (back-end)              THE DATA
  index.html  ─┐                           server/index.js                    data/
  css/…       ─┼── asks for a page ──────►  routes/auth.js   ── reads/writes ─► tethys_accounts.json
  js/script.js─┘◄── answers with data ────  routes/wallet.js                   tethys_transactions.json
```

- **Front-end** = what you see and click. It runs inside the browser, on the user's own computer.
- **Back-end** = a small Node.js program on the server. It holds the real balances and checks every rule.
- **Data** = two plain text files that hold the accounts and the history.

The browser is never trusted. It can ask "please move ₱100", but only the server decides if that is allowed.
The browser never sends a balance, and it never sees a password or a PIN, only "yes" or "no".

---

## 2. FRONT-END (what the user sees)

### 2.1 `index.html` — the skeleton of the page

**What it is:** one HTML file. It holds every screen of the app as a box, and the browser shows one box at a time.

**What it does:**

| Part | What it is |
| --- | --- |
| `<section id="authScreen">` | The log-in and register card. Shown while nobody is logged in. |
| `<div class="app-grid">` | The whole app after log-in. It is a grid with three areas: sidebar, main, footer. |
| `<aside class="sidebar">` | The left rail on desktop: Dashboard, Inbox, Transactions, Profile, Settings. |
| `<main class="main-content">` | The scrolling area that holds all the pages. |
| `<div class="page" id="dashboard">` | One page. There is one box like this for each page: `inbox`, `history`, `profile`, `settings`, `cashin`, `cashout`, `send`, `receive`, `load`, `transfer`, `bills`. |
| `<footer class="footer">` | The bottom bar with four pages. It shows on tablet and phone only. |
| `<div id="modal">` | The pop-up for the review, the PIN and the receipt. It starts empty and the script fills it. |

Only one `.page` has the class `active` at a time. CSS hides the others.

**What happens if you change it:**

- Add a new page box: also add its name to the `PAGES` list in `js/script.js`, or the page can never open.
- Change a word: it changes on screen at once. No other file needs an edit.
- Change an `id="…"`: the script looks for that exact name. If the name no longer matches, that button or
  field stops working. Search the same id in `js/script.js` before you rename it.
- Remove a `<label for="…">` or an `id`: screen readers and the script lose the link between the label and its box.

### 2.2 `css/styles.css` — the look

**What it is:** one stylesheet. It sets the colours, the sizes, the spacing and the layout.

**What it does:**

- The top `:root` block holds the few measurements the layout needs: the sidebar width, the wide sidebar
  width and the bottom bar height. All colours are written as plain values, because the app has one theme.
- `.app-grid` is the page grid: a sidebar column and a main column, plus a bottom row for the bar.
- The media queries at the bottom change the layout by screen width:
  - `min-width: 1025px` — desktop. The sidebar shows, and the arrow widens it.
  - `max-width: 1024px` — tablet and phone. The sidebar hides, the bottom bar shows, and a gear opens Settings.
  - `max-width: 768px` — phone. The page becomes one column.
- `:root[data-motion="reduced"]` stops every animation when "Fewer animations" is on in Settings.

**What happens if you change it:**

- Change a colour value: every place that uses it changes at once.
- Change `--left-sidebar-w`: the rail gets wider or narrower on desktop. The page moves with it.
- Change `--footer-h`: the bottom bar gets taller or shorter. The page area shrinks or grows to match.
- Change a media query number: the screen width where the layout switches moves. If you set the tablet
  number below the phone number, the phone rules win and the tablet layout never shows.
- Delete a class that the HTML uses: that part loses its look but keeps working.

### 2.3 `js/script.js` — the behaviour

**What it is:** one JavaScript file. It runs in the browser and does everything the page does.

**What it does, part by part:**

| Part | What it does |
| --- | --- |
| Page switcher (`renderPage`, `showPage`) | The address bar after `#` is the memory of the open page. `#send` opens Send. The script hides every page and shows one. |
| Sidebar and bottom bar | Slides the pale highlight onto the open page. The arrow widens the rail. |
| Greeting | Picks "Good morning / afternoon / evening" from the clock. |
| Inbox | Two lists of pretend chats and notices, drawn on screen. Nothing is saved; a reload starts them again. |
| Wallet drawing | Draws the two cards, their balances and the history from the copy the server sent. |
| Money forms | Checks the amount, the extra fields and the fee, then shows the review pop-up. |
| Transaction | Sends the request and the PIN to the server, then shows the receipt. |
| Transactions page | Filters, searches and groups the history. |
| Profile | Saves the nickname, name, contact, email, picture, password and PIN. |
| Settings | Saves "Hide balances", "Fewer animations" and "Open on start" in this browser only. |
| Log-in | Sends the username and password, then draws the app. |

**What happens if you change it:**

- Change a fee or a limit here: the page shows the new number, but the server still uses its own copy in
  `server/money.js`. The server is the one that decides. Change both, or change only the server and accept
  that the page may show an older number.
- Change a message: only the words change.
- Change a function name: every place that calls it must change too, or that button stops working.
- Add a page: add its name to `PAGES`, add the box in `index.html`, and add a link somewhere.

---

## 3. BACK-END (what the server does)

The server is a Node.js program. It starts with `npm start` and listens on port 3000.

### 3.1 `server/index.js` — the front door

**What it is:** the file that starts everything.

**What it does:** starts the web server, sends `index.html`, the CSS, the script and the three pictures,
and hands every `/api/...` address to the two route files. It also turns any crash into a polite error answer.

**What happens if you change it:** if you remove a `app.use(...)` line, that group of addresses stops answering.
If you change `PORT`, the site moves to another port.

### 3.2 `server/seed.js` — the demo accounts

**What it is:** the file that makes two accounts with known passwords.

**What it does:** when the server starts, it looks for `alice` and `bob`. If one is missing, it saves
that account with password `password123`, PIN `1234`, and its two cards. An account that already exists
is left alone, so a changed password or a new balance stays.

**What happens if you change it:** change a username or a password in `DEMO_ACCOUNTS` and the README
must change too. Delete the file and its `require` line in `server/index.js` and the demo accounts stop.
This file matters on a free host, because the host wipes `data/` when the site sleeps.

### 3.3 `server/routes/auth.js` — accounts

**What it is:** the addresses about the account itself.

**What it does:**

- `POST /api/register` — checks the name, username, password, PIN and email, scrambles the password and
  the PIN with bcrypt, then saves the account and its two cards in one step.
- `POST /api/login` — compares the password with the saved hash and starts a session.
- `POST /api/logout` — ends the session.
- `GET /api/me` — sends the account details of the person who is logged in.
- `PUT /api/profile` — saves the nickname, name, contact, email or picture. Only the fields that were sent change.
- `POST /api/change-password` and `POST /api/change-pin` — need the old one first.

**What happens if you change it:** the rules for a new account live here. If you loosen a check, the browser
check is the only one left, and a careful user can skip it. Keep the server checks.

### 3.4 `server/routes/wallet.js` — money

**What it is:** the addresses about the cards, the history and moving money.

**What it does:**

- `GET /api/wallet` — the two cards, their balances, the total and the history.
- `GET /api/users/lookup` — finds a person by username, email or wallet ID for the Send form.
- `POST /api/transactions` — the one address that moves money. It checks the type, the amount, the option,
  the PIN, the balance, the daily limit and the receiver, then changes both balances and writes the history
  row in one all-or-nothing step.

**What happens if you change it:** this is the safest place to add a rule, because the browser cannot skip it.
If you remove the `store.transaction(...)` wrapper, a crash halfway can leave one balance changed and the
history empty.

### 3.5 `server/session.js` — who is asking

**What it is:** the log-in memory.

**What it does:** makes a random cookie on log-in, finds the account for that cookie on every request, and
deletes the row on log-out. A session lasts 7 days.

**What happens if you change it:** a shorter `MAX_AGE` logs people out sooner. If you remove `HttpOnly`,
the browser script can read the cookie, which is less safe.

### 3.6 `server/middleware/requireAuth.js` — the guard

**What it is:** a tiny check in front of every money address.

**What it does:** answers 401 when nobody is logged in, and lets the request through when somebody is.

**What happens if you change it:** if you remove it from an address, that address answers anyone, logged in or not.

### 3.7 `server/money.js` — the rules of money

**What it is:** the numbers and the lists that decide what a transaction costs.

**What it does:** holds the limits (₱50,000 per transaction, ₱50,000 a day out, ₱100,000 per card), the list of
options for each service, which services take money out, which ones need a PIN, and how a fee is worked out.

**What happens if you change it:** every fee and limit in the app changes at once, because the server reads this
file on every request. The page has a copy of the same numbers in `js/script.js` for the review screen, so
change both if you want the review to match.

### 3.8 `server/wallets.js` — the two cards

**What it is:** the description of the two demo cards.

**What it does:** holds the card names, the last four digits, the expiry and the picture, makes both cards for a
new account, and gives any account that has no cards a pair with ₱0.00.

**What happens if you change it:** the card names and pictures change everywhere. A new account gets the new
cards; old accounts keep the cards they already have.

### 3.9 `server/store/` — the data layer

**What it is:** five small files that read and write the two JSON files.

| File | What it does |
| --- | --- |
| `jsonStore.js` | Loads both files at start, saves them after every change, gives out new ids, and runs the all-or-nothing step. |
| `userStore.js` | Finds, adds and changes accounts. |
| `walletStore.js` | Finds, adds and changes cards and their balances. |
| `sessionStore.js` | Finds, adds and removes log-in sessions. |
| `ledgerStore.js` | Reads the history, finds a repeated request, and finishes pending rows. |

**What happens if you change it:** this is the part that keeps the money correct. `store.transaction(work)`
saves a copy first, runs `work`, and puts the copy back if anything throws. If you write to the data outside
`transaction()`, a crash can leave a half-finished change on disk.

### 3.9 `server/errors.js` — the polite error

**What it is:** one small error type.

**What it does:** carries the message and the code that the page shows, for example "Not enough balance on the
Arasaka Red card".

**What happens if you change it:** the page shows a different message, or a plain "Something went wrong".

### 3.10 `data/` — the two files

**What it is:** the database. Two readable JSON files.

| File | Holds |
| --- | --- |
| `tethys_accounts.json` | counters, users, wallets (cards), sessions |
| `tethys_transactions.json` | the transaction counter and every history row |

**What happens if you change it:** the server reads these files only when it starts. Editing them while the
server runs does nothing, and the next save overwrites your edit. Stop the server first. A broken file stops
the server with a clear message; delete the file to start again with empty data.

---

## 4. What happens when you press "Cash In"

1. **You type 250 and press Review.** `js/script.js` checks the number: not empty, not negative, at most two
   decimals, at most ₱50,000.
2. **The page asks the server for the newest balance** (`GET /api/wallet`), so the review tells the truth.
3. **The review pop-up opens.** It shows the card, the option, the amount, the fee and the balance after.
4. **You press Confirm.** The page sends the type, the amount, the card, the option and a request id
   (`POST /api/transactions`).
5. **The server checks everything again** with the newest balances, inside one all-or-nothing step. It adds the
   money to the card and writes the history row.
6. **The server answers with the new wallet.** The page redraws the balance, the cards and the history, adds a
   notice to the Inbox, and shows the receipt.
7. **If anything fails**, the server answers with a message and changes nothing. The page shows the message.

The request id is what stops a double click from paying twice: the second copy finds the saved row and moves no
money.

---

## 5. Where to change common things

| You want to change… | Open this file | Look for |
| --- | --- | --- |
| A colour | `css/styles.css` | the colour value, for example `#9b6bff` |
| The sidebar width | `css/styles.css` | `--left-sidebar-w` and `--left-sidebar-w-expanded` |
| The bottom bar height | `css/styles.css` | `--footer-h` |
| Where the layout switches | `css/styles.css` | `@media (max-width: 1024px)` and `(max-width: 768px)` |
| A fee or a limit | `server/money.js` (and `js/script.js` for the review) | `CHANNELS`, `MAX_TX_CENTS`, `MAX_DAILY_CENTS`, `MAX_BALANCE_CENTS` |
| A card name or picture | `server/wallets.js` | `CARDS` |
| A page name in the menu | `index.html` and `js/script.js` | the sidebar links, the footer links, `PAGES` |
| A message on screen | `index.html` or `js/script.js` | the words inside the quotes |
| The port | `server/index.js` | `PORT` |

---

## 6. Rules to keep it working

1. **The server decides.** The browser checks are for speed and nice messages. Every real rule must also be in
   `server/`.
2. **Money is whole centavos.** ₱250.50 is stored as `25050`. Never use decimals for money.
3. **Write data only inside `store.transaction()`.** That is what makes a change all-or-nothing.
4. **Stop the server before you edit `data/`.**
5. **Keep the ids in step.** If you rename an `id` in `index.html`, rename it in `js/script.js` too.
6. **One theme.** Colours are plain values in one place. There is no theme switcher to keep in step.
