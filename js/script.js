/* JavaScript Program for the BSIT-1A E-wallet Project "Tethys Capital" by:
    Linux Rouchiel B. Laviña, Joseph Marie Emmanuel de la Cerna, Chino Andreas Bono, John Steve Bulanon
    GROUP NAME: Arasaka Corp.
*/


/*|==================================================================|*/
/*|  LOG IN AND REGISTRATION                                          |*/
/*|==================================================================|*/
// Nothing to do here yet — log-in / registration logic goes here later.


/*|==================================================================|*/
/*|  MAIN APPLICATION                                                 |*/
/*|==================================================================|*/

/*|  LEFT SIDEBAR SECTION  |*/

// Every page that exists in the app
const PAGES = [
    'dashboard', 'inbox', 'history', 'profile', 'settings',      // sidebar pages
    'cashin', 'cashout', 'send', 'receive', 'load', 'transfer', 'bills'   // hidden pages
];

// Hidden pages -> the sidebar item that stays highlighted while you're on them
const PARENT_PAGE = {
    cashin: 'dashboard', cashout: 'dashboard', send: 'dashboard',
    receive: 'dashboard', load: 'dashboard', transfer: 'dashboard', bills: 'dashboard'
};

// The pale circle that slides between pages,
// the phone bar, and the button that widens the rail on desktop
const navIndicator = document.querySelector('.nav-indicator');
const root = document.documentElement;                  // <html>, where the settings switches mark up the page
const footerNav = document.querySelector('.footer-nav');
const footerIndicator = document.querySelector('.footer-indicator');
const appGrid = document.querySelector('.app-grid');
const sidebarToggle = document.getElementById('sidebarToggle');
let circlePlaced = false;

/*|  MAIN CONTENT SECTION  |*/

// The three elements the page switcher below needs to read and change
const pageEls = document.querySelectorAll('.page');        // every page box in <main>
const navLinks = document.querySelectorAll('.sidebar a, .footer-nav a');  // sidebar + phone bar;  // every sidebar link
const mainEl = document.querySelector('.main-content');    // the scrolling area

// COMPLEX PART: the address bar is the app's "memory" of which page is open.
// Whatever comes after the # (like "#send") is read here, so refreshing the page
// or pressing Back keeps you on the same page instead of jumping to the dashboard.
// If the # is empty or names a page that does not exist, the dashboard is shown.
function renderPage() {
    const name = location.hash.slice(1);                        // drop the "#" from the address
    const target = PAGES.includes(name) ? name : 'dashboard';    // unknown/empty -> dashboard
    const navTarget = PARENT_PAGE[target] || target;             // which sidebar link to highlight

    // Hide every page, then show only the one we want
    pageEls.forEach(p => p.classList.toggle('active', p.id === target));

    // Highlight only the matching sidebar link
    navLinks.forEach(a => {
        const isCurrent = a.getAttribute('href') === '#' + navTarget;
        a.classList.toggle('active', isCurrent);
        // aria-current tells screen readers which link is the current page.
        // "page" means this page itself; "true" means a parent of it
        // (Dashboard stays marked while you are on Send, Cash In, etc.)
        if (isCurrent) a.setAttribute('aria-current', navTarget === target ? 'page' : 'true');
        else a.removeAttribute('aria-current');
    });

        // Slide the pale circle onto the selected page.
    // On phones the sidebar is display:none, so its links have no position and
    // offsetTop reads 0. Placing the circle then would leave it at the top.
    // The screen-width listener further down places it again on the way back.
    const activeLink = document.querySelector('.sidebar a.active');
    if (activeLink && activeLink.closest('.sidebar-nav') && activeLink.offsetParent) {
        const spot = `translateY(${activeLink.offsetTop}px)`;
        if (circlePlaced) {
            navIndicator.style.transform = spot;
        } else {
            navIndicator.style.transition = 'none';
            navIndicator.style.transform = spot;
            void navIndicator.offsetWidth;   // the spot is applied before gliding comes back
            navIndicator.style.transition = '';
            circlePlaced = true;
        }
        navIndicator.classList.remove('is-hidden');
    } else {
        // Settings lives at the bottom and draws its own circle
        navIndicator.classList.add('is-hidden');
    }

    moveFooterIndicator();  // phone bar: slide its circle to the same page

    mainEl.scrollTop = 0;   // always open a page at the top, not halfway down
}

/*|  DASHBOARD GREETING  |*/

// The first name of the logged-in account. Log-in fills it in.
let USER_NAME = 'Guest';

// COMPLEX PART: one line picks the phrase from the clock, then the name is
// added. Before noon it is morning, before 6 PM afternoon, otherwise evening.
function showGreeting() {
    const hour = new Date().getHours();
    const part = hour < 12 ? 'Good morning'
               : hour < 18 ? 'Good afternoon'
               : 'Good evening';
    document.getElementById('greeting').textContent = `${part}, ${USER_NAME}`;
}

showGreeting();   // written once, when the page opens


/*|  PHONE FOOTER BAR  |*/

// Slides the pale box in the phone bar onto the selected tile. The box is
// measured from the page itself, so it lands right at any phone width. It takes
// the same size and corner as the glass tile, so it covers that tile as it slides.
let barCirclePlaced = false;
function moveFooterIndicator() {
    const activeLink = footerNav.querySelector('a.active');

    if (!activeLink) {                    // Settings: no page in the bar
        footerIndicator.classList.add('is-hidden');
        return;
    }

    if (!activeLink.offsetWidth) return;  // the bar is hidden (desktop) or not drawn yet

    // Layout positions (offset...) are used instead of on-screen boxes, so the
    // bar's fade-in animation cannot pull the box away while it is placed.
    footerIndicator.classList.remove('is-hidden');
    footerIndicator.style.width = `${activeLink.offsetWidth}px`;
    footerIndicator.style.height = `${activeLink.offsetHeight}px`;
    const spot = `translate(${activeLink.offsetLeft}px, ${activeLink.offsetTop}px)`;

    // The first placement is instant too, so the bar's circle is never seen
    // sliding in from the corner of the bar.
    if (barCirclePlaced) {
        footerIndicator.style.transform = spot;
    } else {
        footerIndicator.style.transition = 'none';
        footerIndicator.style.transform = spot;
        void footerIndicator.offsetWidth;
        footerIndicator.style.transition = '';
        barCirclePlaced = true;
    }
}

// Turning the phone or resizing to/from mobile moves the bar, so measure again
window.addEventListener('resize', moveFooterIndicator);

// The icon font arrives after this script runs. Until it does the icons have no
// width to measure, so the circle is placed again the moment it is drawn.
document.fonts.addEventListener('loadingdone', moveFooterIndicator);


/*|  WIDE RAIL (DESKTOP)  |*/

// One class on .app-grid is all the CSS needs to switch between the icon-only
// rail and the wide one. The button's arrow points the way the rail will move.
function setSidebar(expanded) {
    appGrid.classList.toggle('is-expanded', expanded);
    sidebarToggle.setAttribute('aria-expanded', String(expanded));
    sidebarToggle.setAttribute('aria-label', expanded ? 'Collapse sidebar' : 'Expand sidebar');
    sidebarToggle.querySelector('i').className = expanded
        ? 'bi bi-chevron-double-left'
        : 'bi bi-chevron-double-right';
}

sidebarToggle.addEventListener('click', () => {
    setSidebar(!appGrid.classList.contains('is-expanded'));
});

// Used by the buttons inside the pages: changing the # on the address bar
// is what actually switches the page, because that fires "hashchange" below.
function showPage(name) {
    location.hash = name;
}

window.addEventListener('hashchange', renderPage);   // re-run whenever the # changes
renderPage();                                        // and once right now, on first load

// The sidebar is hidden on phones. When the window crosses that size, the
// circle's old spot belongs to the other layout, so it is measured and placed
// again — without a slide, because it is not an animation the user asked for.
const sidebarBreakpoint = window.matchMedia('(max-width: 1024px)');
sidebarBreakpoint.addEventListener('change', () => {
    circlePlaced = false;   // false = place it instantly, no glide from the old spot
    renderPage();
});


/* ---- Temporary placeholders so the buttons don't throw errors.
        We'll replace these with real logic in the next steps. ---- */

/*|--- DASHBOARD PAGE ---*/
// No logic yet: its buttons only call showPage(), which is already defined above.

/*|--- INBOX PAGE ---*/

// The tab buttons, the two sections, and the boxes the lists are drawn into
const inboxTabs = document.querySelectorAll('.inbox-tab');
const inboxBodies = document.querySelectorAll('.inbox-body');
const chatListEl = document.getElementById('chatList');
const chatMessagesEl = document.getElementById('chatMessages');
const chatNameEl = document.getElementById('chatName');
const chatStatusEl = document.getElementById('chatStatus');
const chatFormEl = document.getElementById('chatForm');
const chatInputEl = document.getElementById('chatInput');
const notifListEl = document.getElementById('notifList');
const notifEmptyEl = document.getElementById('notifEmpty');
const notifClearEl = document.getElementById('notifClear');
const notifCountEl = document.getElementById('notifCount');

// COMPLEX PART: the inbox is only two arrays of plain objects. The screen is
// drawn from the arrays, so a change means: edit the array, then call the
// matching draw function again. Nothing is saved yet — a refresh starts over.
const chats = [
    {
        id: 'support',
        name: 'Tethys Capital Support',
        initials: 'TC',
        status: 'Online',
        unread: 2,
        reply: 'Thanks for the message. A support agent will reply shortly.',
        messages: [
            { from: 'them', text: 'Hi Guest, welcome to Tethys Capital!', time: '9:02 AM' },
            { from: 'them', text: 'Tap Cash In on the Dashboard to add your first balance.', time: '9:03 AM' }
        ]
    },
    {
        id: 'cashin',
        name: 'Cash In Desk',
        initials: 'CI',
        status: 'Usually replies in a few minutes',
        unread: 0,
        reply: 'Your top-up request is noted. This demo wallet never needs real cash.',
        messages: [
            { from: 'me', text: 'How long does a cash in take?', time: '8:40 AM' },
            { from: 'them', text: 'In this demo it is instant: the amount appears after you submit.', time: '8:41 AM' }
        ]
    },
    {
        id: 'safety',
        name: 'Account Safety',
        initials: 'SA',
        status: 'Online',
        unread: 0,
        reply: 'Never share your password or one-time codes with anyone, even us.',
        messages: [
            { from: 'them', text: 'Reminder: we will never ask for your password.', time: 'Yesterday' }
        ]
    }
];

// One row per notification. "unread" only decides the badge and the blue dot.
const notifications = [
    {
        id: 1,
        icon: 'bi-stars',
        title: 'Welcome to Tethys Capital',
        text: 'Cash in, send money, pay bills and buy load — all from one dashboard.',
        time: 'Just now',
        unread: true
    },
    {
        id: 2,
        icon: 'bi-clock-history',
        title: 'No transactions yet',
        text: 'Your activity will be listed on the Transactions page after your first move.',
        time: 'Today',
        unread: true
    },
    {
        id: 3,
        icon: 'bi-info-circle-fill',
        title: 'Demo wallet',
        text: 'This project uses pretend money. No real transfer is ever made.',
        time: 'Today',
        unread: false
    }
];

let openChatId = chats[0].id;   // which conversation is shown on the right

// A short time label for a new message, like "9:41 AM"
function timeNow() {
    return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

// Draws the left-hand list of conversations
function renderChatList() {
    chatListEl.innerHTML = '';

    chats.forEach(chat => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'chat-item' + (chat.id === openChatId ? ' active' : '');
        item.onclick = () => openChat(chat.id);

        const avatar = document.createElement('span');
        avatar.className = 'chat-avatar';
        avatar.textContent = chat.initials;

        const text = document.createElement('span');
        text.className = 'chat-item-text';

        const name = document.createElement('span');
        name.className = 'chat-item-name';
        name.textContent = chat.name;

        const last = chat.messages[chat.messages.length - 1];
        const preview = document.createElement('span');
        preview.className = 'chat-item-preview';
        preview.textContent = last ? last.text : 'No messages yet';

        text.append(name, preview);
        item.append(avatar, text);

        if (chat.unread) {
            const badge = document.createElement('span');
            badge.className = 'chat-unread';
            badge.textContent = chat.unread;
            item.append(badge);
        }

        chatListEl.append(item);
    });
}

// Draws the open conversation
function renderChat() {
    const chat = chats.find(c => c.id === openChatId);
    if (!chat) return;

    chatNameEl.textContent = chat.name;
    chatStatusEl.textContent = chat.status;
    chatMessagesEl.innerHTML = '';

    chat.messages.forEach(msg => {
        const bubble = document.createElement('div');
        bubble.className = 'bubble ' + (msg.from === 'me' ? 'bubble-me' : 'bubble-them');
        bubble.textContent = msg.text;

        const time = document.createElement('span');
        time.className = 'bubble-time';
        time.textContent = msg.time;
        bubble.append(time);

        chatMessagesEl.append(bubble);
    });

    scrollChatToBottom();
}

// The page is hidden until Inbox is opened, so scrolling waits one frame
function scrollChatToBottom() {
    requestAnimationFrame(() => {
        chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
    });
}

// Clicking a conversation: show it, and opening it counts as reading it
function openChat(id) {
    openChatId = id;

    const chat = chats.find(c => c.id === id);
    if (chat) chat.unread = 0;

    renderChatList();
    renderChat();
}

// The form's normal job is to reload the page, so that is cancelled first
chatFormEl.addEventListener('submit', event => {
    event.preventDefault();

    const text = chatInputEl.value.trim();
    if (!text) return;

    const chat = chats.find(c => c.id === openChatId);
    if (!chat) return;

    chat.messages.push({ from: 'me', text: text, time: timeNow() });
    chatInputEl.value = '';
    renderChatList();
    renderChat();

    // COMPLEX PART: a pretend answer arrives 900 ms later. It is pushed into
    // the chat it belongs to, so switching conversations in the meantime still
    // puts the answer in the right place (and marks it unread if you left).
    setTimeout(() => {
        chat.messages.push({ from: 'them', text: chat.reply, time: timeNow() });
        if (chat.id !== openChatId) chat.unread += 1;

        renderChatList();
        if (chat.id === openChatId) renderChat();
    }, 900);
});

// Draws the notification rows, the unread number, and the "all read" button
function renderNotifications() {
    notifListEl.innerHTML = '';

    notifications.forEach(note => {
        const row = document.createElement('li');

        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'notif-item' + (note.unread ? ' is-new' : '');
        item.onclick = () => {              // reading a notice clears its dot
            note.unread = false;
            renderNotifications();
        };

        const icon = document.createElement('span');
        icon.className = 'notif-icon';
        icon.innerHTML = '<i class="bi ' + note.icon + '" aria-hidden="true"></i>';

        const body = document.createElement('span');
        body.className = 'notif-body';

        const title = document.createElement('span');
        title.className = 'notif-title';
        title.textContent = note.title;

        const text = document.createElement('span');
        text.className = 'notif-text';
        text.textContent = note.text;

        const time = document.createElement('span');
        time.className = 'notif-time';
        time.textContent = note.time;

        body.append(title, text, time);
        item.append(icon, body);
        row.append(item);
        notifListEl.append(row);
    });

    const unread = notifications.filter(n => n.unread).length;
    notifCountEl.textContent = unread || '';                 // empty hides the badge
    notifEmptyEl.hidden = notifications.length > 0;
    notifClearEl.hidden = unread === 0;
}

// "Mark all as read": clears the dots without deleting the notices
function markAllRead() {
    notifications.forEach(note => { note.unread = false; });
    renderNotifications();
}

// A real transaction becomes a notice here, so the bell is not just a picture.
const NOTICE_ICON = {
    cashin: 'bi-plus-circle-fill', cashout: 'bi-dash-circle-fill', send: 'bi-send-fill',
    receive: 'bi-arrow-down-left-circle-fill', load: 'bi-phone-fill',
    transfer: 'bi-bank', bills: 'bi-receipt'
};

function pushNotice(tx) {
    if (!tx || !TX_TYPES[tx.type]) return;

    notifications.unshift({
        id: Date.now(),
        icon: NOTICE_ICON[tx.type] || 'bi-bell-fill',
        title: tx.type === 'receive' ? 'Money received' : TX_TYPES[tx.type].label,
        text: `${signedPeso(tx.delta)} \u00b7 ${tx.channel} \u00b7 ${tx.status}`,
        time: 'Just now',
        unread: true
    });
    renderNotifications();
}

// Switches between the Chats and the Notifications sections
function showInboxTab(name) {
    inboxTabs.forEach(tab => {
        const isCurrent = tab.dataset.tab === name;
        tab.classList.toggle('active', isCurrent);
        tab.setAttribute('aria-selected', String(isCurrent));
    });

    inboxBodies.forEach(panel => panel.classList.toggle('active', panel.dataset.tab === name));

    if (name === 'chats') scrollChatToBottom();   // show the newest line
}

renderChatList();
renderChat();
renderNotifications();

// The conversation cannot scroll while the page is hidden, so it is scrolled
// again the moment Inbox is opened from the sidebar or the phone bar.
window.addEventListener('hashchange', () => {
    if (location.hash === '#inbox') scrollChatToBottom();
    if (location.hash === '#history') renderTransactions();   // refresh the ledger when the page opens
    if (location.hash === '#profile') renderProfile();        // refresh the profile when the page opens
});

/*|  GENERAL SETTINGS (Settings page)  |*/

// Three choices that are not about colour. They live in this browser only.
const GENERAL_KEY = 'tc-general';
const EMPTY_GENERAL = { hideMoney: false, fewerMotion: false, startPage: 'dashboard' };

function loadGeneral() {
    try {
        const saved = JSON.parse(localStorage.getItem(GENERAL_KEY));
        if (saved && typeof saved === 'object') return Object.assign({}, EMPTY_GENERAL, saved);
    } catch (err) { /* broken or blocked storage: use the defaults */ }
    return Object.assign({}, EMPTY_GENERAL);
}

let GENERAL = loadGeneral();

// Paints the three controls and the "fewer animations" switch on <html>
function applyGeneral() {
    root.dataset.motion = GENERAL.fewerMotion ? 'reduced' : 'normal';

    const hide = document.getElementById('setHideMoney');
    const motion = document.getElementById('setFewerMotion');
    const start = document.getElementById('setStartPage');
    if (hide) hide.checked = GENERAL.hideMoney;
    if (motion) motion.checked = GENERAL.fewerMotion;
    if (start) start.value = GENERAL.startPage;
}

// Saves one choice, then repaints what it changes
function saveGeneral(change) {
    GENERAL = Object.assign({}, GENERAL, change);
    try { localStorage.setItem(GENERAL_KEY, JSON.stringify(GENERAL)); }
    catch (err) { /* the page still works, the choice is just not remembered */ }

    applyGeneral();
    renderWallet();                 // the money text follows "hide balances"

    const ok = document.getElementById('settingsOk');
    if (ok) {
        ok.textContent = 'Saved.';
        setTimeout(() => { ok.textContent = ''; }, 1500);
    }
}

applyGeneral();


/*|--- WALLET CORE (shared by Cash In, Cash Out and the later pages) ---*/

const MAX_TX_CENTS = 5000000;          // ₱50,000 per transaction
const MAX_BALANCE_CENTS = 10000000;    // ₱100,000 wallet limit

/* ---- what each service is, and how it behaves ---- */

// out:  true  = money leaves the wallet (balance check + total = amount + fee)
// pin:  true  = the confirmation step asks for the 4-6 digit PIN
// route: the word shown before the chosen option on the review and receipt
const TX_TYPES = {
    cashin:   { label: 'Cash In',       amountId: 'cashInAmount',   channelId: 'cashInChannel',  errorId: 'cashInError',   route: 'Funding source', out: false, pin: false, walletId: 'cashInWallet' },
    cashout:  { label: 'Cash Out',      amountId: 'cashOutAmount',  channelId: 'cashOutChannel', errorId: 'cashOutError',  route: 'Withdraw to',    out: true,  pin: true,  walletId: 'cashOutWallet' },
    send:     { label: 'Send Money',    amountId: 'sendAmount',     channelId: null,             errorId: 'sendError',     route: 'Route',          out: true,  pin: true,  walletId: 'sendWallet' },
        receive:  { label: 'Receive Money', route: 'Route' },   // shown in the history and the receipts only
    load:     { label: 'Buy Load',      amountId: 'loadAmount',     channelId: 'loadNetwork',    errorId: 'loadError',     route: 'Network',        out: true,  pin: true,  placeholder: true, walletId: 'loadWallet' },
    transfer: { label: 'Bank Transfer', amountId: 'transferAmount', channelId: 'transferMethod', errorId: 'transferError', route: 'Transfer type',  out: true,  pin: true,  placeholder: true, walletId: 'transferWallet' },
    bills:    { label: 'Pay Bill',      amountId: 'billAmount',     channelId: 'billBiller',     errorId: 'billsError',    route: 'Biller',         out: true,  pin: true,  placeholder: true, walletId: 'billsWallet' }
};

// flat/rate = fee. status/note = what the transaction becomes and how long it takes.
// placeholder: true adds a "Choose…" first option so nothing is silently pre-picked.
const CHANNELS = {
    cashin: {
        bank: { label: 'Linked bank account',      flat: 0,    rate: 0 },
        card: { label: 'Debit / credit card',      flat: 0,    rate: 2 },
        otc:  { label: 'Over-the-counter partner', flat: 1000, rate: 0 }
    },
    cashout: {
        bank: { label: 'Bank account',             flat: 1500, rate: 0, status: 'Pending',   note: '1-2 business days' },
        otc:  { label: 'Over-the-counter partner', flat: 2500, rate: 0, status: 'Completed', note: 'instant' }
    },
    load: {
        globe: { label: 'Globe / TM',  flat: 0, rate: 0 },
        smart: { label: 'Smart / TNT', flat: 0, rate: 0 },
        dito:  { label: 'DITO',        flat: 0, rate: 0 }
    },
    transfer: {
        instapay: { label: 'InstaPay', flat: 1000, rate: 0, status: 'Completed', note: 'arrives in minutes' },
        pesonet:  { label: 'PESONet',  flat: 1500, rate: 0, status: 'Pending',   note: 'next banking day' }
    },
    bills: {
        meralco:  { label: 'Meralco',   flat: 0, rate: 0 },
        maynilad: { label: 'Maynilad',  flat: 0, rate: 0 },
        pldt:     { label: 'PLDT',      flat: 0, rate: 0 },
        globe:    { label: 'Globe At Home', flat: 0, rate: 0 }
    }
};

// Send and Receive have exactly one route, so they get no select on the page
const DEFAULT_ROUTE = { label: 'Tethys Capital wallet', flat: 0, rate: 0 };

const modalEl = document.getElementById('modal');
const modalBodyEl = document.getElementById('modalBody');

// What is on screen. The SERVER owns these numbers: this is only the latest
// copy that the server sent back. A reload throws it away and asks again.
let wallet = { balance: 0, wallets: [], transactions: [] };
let selectedWalletId = null;   // the card in use: it pays and it receives
let isProcessing = false;     // true while a transaction is "processing": blocks double-submit
let lastFocus = null;

/* ---- small helpers ---- */

// Builds an element; text goes in with textContent, so user input can never become HTML
function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function formatPeso(cents) {
    return '₱' + (cents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function signedPeso(cents) {
    return (cents >= 0 ? '+' : '-') + formatPeso(Math.abs(cents));
}

// "250.50" -> 25050. Returns null for anything that is not a plain amount with up to 2 decimals.
function toCents(text) {
    if (!/^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(text)) return null;
    const [whole, frac = ''] = text.split('.');
    return parseInt(whole || '0', 10) * 100 + parseInt((frac + '00').slice(0, 2), 10);
}

// One id for one confirmation. The server uses it to spot a repeated request.
function newRequestId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

function calcFee(channel, amount) {
    return channel.flat + Math.round(amount * channel.rate / 100);
}

function feeText(c) {
    const parts = [];
    if (c.rate) parts.push(c.rate + '%');
    if (c.flat) parts.push(formatPeso(c.flat));
    return parts.length ? parts.join(' + ') + ' fee' : 'No fee';
}

function formatDate(iso) {
    return new Date(iso).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' });
}

/* ---- talking to the server ---- */

let me = null;   // the logged-in account: { id, username, fullName, balance, createdAt }

// Every call to the server goes through here. A failed answer becomes an Error
// with a code, so the page can say what went wrong in plain words.
async function api(path, options = {}) {
    const init = { method: options.method || 'GET', credentials: 'same-origin', headers: {} };
    if (options.body) {
        init.headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(options.body);
    }

    let res;
    try {
        res = await fetch('/api' + path, init);
    } catch (err) {
        const offline = new Error('Cannot reach the server. Start it with "npm start".');
        offline.code = 'offline';
        throw offline;
    }

    let data = {};
    try { data = await res.json(); } catch (err) { /* no JSON in the answer */ }

    if (!res.ok) {
        const problem = new Error(data.error || 'Something went wrong. Please try again.');
        problem.code = data.code || 'error';
        throw problem;
    }
    return data;
}

// Asks the server for the cards, their balances and the history, then draws them
async function refreshWallet() {
    const data = await api('/wallet');
    wallet = {
        balance: data.balance,
        wallets: data.wallets || [],
        transactions: data.transactions
    };
    if (me) me.balance = data.balance;

    // Keep the chosen card if it is still there; otherwise take the first card
    if (!wallet.wallets.some(w => w.id === selectedWalletId)) {
        selectedWalletId = wallet.wallets.length ? wallet.wallets[0].id : null;
    }
    renderWallet();
}

/* ---- drawing the balance and the transaction lists ---- */

/* ---- THE TWO CARDS ---- */

// The card in use. It is the one the page shows, pays from and adds money to.
function activeWallet() {
    return wallet.wallets.find(w => w.id === selectedWalletId) || wallet.wallets[0] || null;
}

// "Arasaka Red •••• 8761"
function walletText(w) {
    return `${w.label} \u2022\u2022\u2022\u2022 ${w.last4}`;
}

// The money as the page shows it. "Hide balances" turns the digits into dots.
function displayMoney(cents) {
    return GENERAL.hideMoney ? '\u20b1\u2022\u2022\u2022\u2022\u2022\u2022' : formatPeso(cents);
}

// One card picture with its name, its digits and its own balance.
// selectable = draw it as a button that makes this card the one in use.
function walletCardNode(w, selectable) {
    const isActive = w.id === selectedWalletId;
    const node = document.createElement(selectable ? 'button' : 'div');
    node.className = 'wallet-card' + (isActive ? ' is-active' : '');

    if (selectable) {
        node.type = 'button';
        node.setAttribute('aria-pressed', String(isActive));
        node.setAttribute('aria-label',
            `${w.label} card ending ${w.last4}. Balance ${formatPeso(w.balance)}. Use this card`);
        node.onclick = () => setActiveWallet(w.id);
    }

    const art = document.createElement('img');
    art.className = 'wallet-card-art';
    art.src = w.art;
    art.alt = '';

    const left = el('span', '');
    left.append(el('span', 'wallet-card-name', w.label),
                el('span', 'wallet-card-digits', `\u2022\u2022\u2022\u2022 ${w.last4} \u00b7 ${w.expiry}`));

    const info = el('span', 'wallet-card-info');
    info.append(left, el('span', 'wallet-card-amount', displayMoney(w.balance)));

    const mark = el('span', 'wallet-card-mark', 'In use');
    mark.hidden = !isActive;

    node.append(art, info, mark);
    return node;
}

function drawWalletCards(container, selectable) {
    if (!container) return;
    container.replaceChildren();
    // This demo has two cards on every account, so the page never shows an empty list.
    wallet.wallets.forEach(w => container.append(walletCardNode(w, selectable)));
}

// The dashboard shows ONE card. The two arrows move to the other card.
function drawDashboardWallet() {
    const box = document.getElementById('walletCards');
    if (!box) return;
    box.replaceChildren();

    const current = activeWallet();

    // show a short message instead of crashing.
    if (!current) {
        box.append(el('p', 'wallet-note', 'No cards to show yet.'));
        return;
    }

    // A plain picture, not a button: the arrows do the choosing here
    const node = walletCardNode(current, false);
    node.classList.remove('is-active');
    const mark = node.querySelector('.wallet-card-mark');
    if (mark) mark.remove();
    box.append(node);
}

// "Card 1 of 2 - Arasaka Red"
function paintWalletNote() {
    const note = document.getElementById('walletNote');
    const prev = document.getElementById('walletPrev');
    const next = document.getElementById('walletNext');
    const count = wallet.wallets.length;
    const at = wallet.wallets.findIndex(w => w.id === selectedWalletId);

    if (note) {
        note.textContent = (count && at >= 0)
            ? `Card ${at + 1} of ${count} - ${wallet.wallets[at].label}.`
            : (count ? 'Choose a card to begin.' : '');
    }
    // One card means nothing to move to
    if (prev) prev.disabled = count < 2;
    if (next) next.disabled = count < 2;
}

// The arrows: they step through the cards and wrap around the ends
function stepWallet(step) {
    const count = wallet.wallets.length;
    if (count < 2) return;
    const at = wallet.wallets.findIndex(w => w.id === selectedWalletId);
    const next = wallet.wallets[((at < 0 ? 0 : at) + step + count) % count];
    setActiveWallet(next.id);
}

const walletPrevBtn = document.getElementById('walletPrev');
const walletNextBtn = document.getElementById('walletNext');
if (walletPrevBtn) walletPrevBtn.addEventListener('click', () => stepWallet(-1));
if (walletNextBtn) walletNextBtn.addEventListener('click', () => stepWallet(1));

// Every "Pay from" / "Add to" list shows the same two cards, so one choice
// on the dashboard is the choice on every form too.
function syncWalletControls() {
    const current = activeWallet();

    Object.values(TX_TYPES).forEach(cfg => {
        if (!cfg.walletId) return;
        const select = document.getElementById(cfg.walletId);
        if (!select) return;

        select.replaceChildren();
        wallet.wallets.forEach(card => {
            const option = document.createElement('option');
            option.value = String(card.id);
            option.textContent = `${walletText(card)} - ${displayMoney(card.balance)}`;
            select.append(option);
        });
        if (current) select.value = String(current.id);
    });
}

// One choice for the whole app: dashboard, forms and profile agree
function setActiveWallet(id) {
    selectedWalletId = id;
    renderWallet();
}

// The card a form will use: its own list first, then the chosen card
function walletForType(type) {
    const cfg = TX_TYPES[type];
    const select = cfg.walletId ? document.getElementById(cfg.walletId) : null;
    const id = select && select.value ? Number(select.value) : selectedWalletId;
    return wallet.wallets.find(w => w.id === id) || activeWallet();
}

// The card lists on the forms change the same choice, so nothing can disagree
function bindWalletSelects() {
    Object.values(TX_TYPES).forEach(cfg => {
        if (!cfg.walletId) return;
        const select = document.getElementById(cfg.walletId);
        if (select) select.addEventListener('change', () => setActiveWallet(Number(select.value)));
    });
}

function renderWallet() {
    const current = activeWallet();

    document.getElementById('balanceDisplay').textContent = current ? displayMoney(current.balance) : formatPeso(0);
    document.getElementById('balanceWallet').textContent = current ? walletText(current) : 'No card yet';

    // The card count on the Profile page follows the real cards
    const cardCount = document.getElementById('profileCards');
    if (cardCount) cardCount.textContent = String(wallet.wallets.length);

    drawDashboardWallet();       // one card, changed with the arrows
    paintWalletNote();
    drawWalletCards(document.getElementById('profileWallets'), false); // profile: both cards
    syncWalletControls();

    fillTxList(document.getElementById('recentList'), wallet.transactions.slice(0, 5), 'No recent transactions.');
    renderTransactions();   // the Transactions page draws the same list, grouped
    renderReceive();        // the Receive page lists the money that came in
}

// ONE row of the ledger. Shared by the dashboard's "Recent Transactions" and
// by the full Transactions page, so both always look the same.
function txRowItem(tx) {
    const li = document.createElement('li');
    const row = el('button', 'tx-row');
    row.type = 'button';
    row.setAttribute('aria-label',
        `${TX_TYPES[tx.type].label}, ${signedPeso(tx.delta)}, ${tx.status}, ${formatDate(tx.time)}. View receipt`);
    row.onclick = () => showReceipt(tx, false);

    const main = el('span', 'tx-main');
    // Who the money went to or came from, when the server knows it
    const who = tx.details ? (tx.details.To || tx.details.From) : '';
    main.append(el('span', 'tx-title', TX_TYPES[tx.type].label),
                el('span', 'tx-sub', `${who ? who + ' · ' : ''}${tx.channel} · ${formatDate(tx.time)}`));

    const side = el('span', 'tx-side');
    side.append(el('span', 'tx-amount ' + (tx.delta >= 0 ? 'tx-in' : 'tx-out'), signedPeso(tx.delta)),
                el('span', 'badge badge-' + tx.status.toLowerCase(), tx.status));

    row.append(main, side);
    li.append(row);
    return li;
}

function fillTxList(listEl, items, emptyText) {
    listEl.className = 'tx-list';
    listEl.replaceChildren();

    if (!items.length) {
        listEl.append(el('li', 'tx-empty', emptyText));
        return;
    }

    items.forEach(tx => listEl.append(txRowItem(tx)));
}

/* ---- the pop-up ---- */

function openModal(content) {
    lastFocus = document.activeElement;
    modalBodyEl.replaceChildren(content);
    modalEl.hidden = false;
    const first = modalBodyEl.querySelector('input, button:not(:disabled)');
    (first || modalBodyEl).focus();
}

function closeModal() {
    modalEl.hidden = true;
    modalBodyEl.replaceChildren();
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
}

// Esc and a click outside close it, except while a transaction is processing
document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modalEl.hidden && !isProcessing) closeModal();
});
modalEl.addEventListener('mousedown', e => {
    if (e.target === modalEl && !isProcessing) closeModal();
});

// Keeps Tab inside the pop-up while it is open (accessibility)
modalEl.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const items = [...modalBodyEl.querySelectorAll('input, button:not(:disabled)')];
    if (!items.length) { e.preventDefault(); return; }
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

// Going to another page (Back button, sidebar) closes an open pop-up
window.addEventListener('hashchange', () => {
    if (!isProcessing && !modalEl.hidden) closeModal();
});

function summaryRow(label, value) {
    const row = el('div', 'summary-row');
    row.append(el('span', '', label), el('span', '', value));
    return row;
}

/* ---- STEP 1: check the form ---- */

function readAmount(inputEl) {
    if (inputEl.validity.badInput) return { error: 'Amount must be a number.' };
    const raw = inputEl.value.trim();
    if (raw === '') return { error: 'Enter an amount.' };
    if (raw.startsWith('-')) return { error: 'Amount cannot be negative.' };
    const cents = toCents(raw);
    if (cents === null) return { error: 'Enter a valid amount, like 250 or 250.50 (max 2 decimals).' };
    if (cents <= 0) return { error: 'Amount must be greater than ₱0.00.' };
    if (cents > MAX_TX_CENTS) return { error: `The maximum per transaction is ${formatPeso(MAX_TX_CENTS)}.` };
    return { cents };
}

/* ---- who / where the money goes: the fields each service needs ---- */

// Returns { details: { label: value } } or { error: '...', focusId: '...' }
// The labels become the review rows AND the receipt rows, so the two can never disagree.
function readDetails(type) {
    const details = {};
    const value = id => document.getElementById(id).value.trim().replace(/\s+/g, ' ');

    switch (type) {
        case 'send': {
            // A username, an email address, or a wallet ID like TC-000001
            const who = value('recipient').replace(/^@/, '');
            const isUser = /^[a-z0-9_]{3,20}$/i.test(who);
            const isMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(who);
            const isWallet = /^TC-\d{3,9}$/i.test(who);
            if (!isUser && !isMail && !isWallet)
                return { error: 'Type a username, an email, or a wallet ID like TC-000001.', focusId: 'recipient' };
            details.Recipient = isWallet ? who.toUpperCase() : isMail ? who : '@' + who.toLowerCase();
            return { details, username: who };        // the real name is added below
        }
        case 'load': {
            const digits = value('loadNumber').replace(/[\s-]/g, '');
            const match = digits.match(/^(?:\+63|0)(9\d{9})$/);      // 09171234567 or +639171234567
            if (!match)
                return { error: 'Enter a valid PH mobile number, like 09171234567.', focusId: 'loadNumber' };
            details['Mobile number'] = '0' + match[1];               // always saved in one shape
            return { details };
        }
        case 'transfer': {
            const bank = value('transferBank');
            if (bank.length < 2)
                return { error: 'Enter the bank name.', focusId: 'transferBank' };
            const account = value('transferAccount').replace(/[\s-]/g, '');
            if (!/^\d{6,20}$/.test(account))
                return { error: 'Account number must be 6-20 digits.', focusId: 'transferAccount' };
            details.Bank = bank;
            details['Account number'] = account;
            return { details };
        }
        case 'bills': {
            const ref = value('billAccount').replace(/\s/g, '');
            if (!/^[A-Za-z0-9-]{6,20}$/.test(ref))
                return { error: 'Reference number must be 6-20 letters, numbers or dashes.', focusId: 'billAccount' };
            details['Account / reference'] = ref;
            return { details };
        }
        default:
            return { details };                                      // Cash In / Cash Out need none
    }
}

function cashIn()  { startTransaction('cashin'); }
function cashOut() { startTransaction('cashout'); }

async function startTransaction(type) {
    if (isProcessing) return;

    const cfg = TX_TYPES[type];
    const amountEl = document.getElementById(cfg.amountId);
    const errorEl = document.getElementById(cfg.errorId);
    const fail = (msg, focusEl) => {
        errorEl.textContent = msg;
        if (focusEl) focusEl.focus();
    };

    errorEl.textContent = '';
    amountEl.setAttribute('aria-invalid', 'false');

    // 0. which card pays or receives
    const card = walletForType(type);
    if (!card) { fail('Choose a card first. If you have no card, reload the page.'); return; }

    // 1. the extra fields (recipient / number / account / reference)
    const extra = readDetails(type);
    if (extra.error) { fail(extra.error, document.getElementById(extra.focusId)); return; }

    // 2. the option select, or the single default route when the page has none
    const select = cfg.channelId ? document.getElementById(cfg.channelId) : null;
    const channelKey = select ? select.value : 'wallet';
    const channel = select ? CHANNELS[type][channelKey] : DEFAULT_ROUTE;
    if (!channel) { fail('Please choose an option.'); if (select) select.focus(); return; }

    // 3. the amount (same rules as Cash In / Cash Out: > 0, max 2 decimals, max ₱50,000)
    const result = readAmount(amountEl);
    if (result.error) {
        amountEl.setAttribute('aria-invalid', 'true');
        fail(result.error, amountEl);
        return;
    }

    const amount = result.cents;
    const fee = calcFee(channel, amount);
    const delta = cfg.out ? -(amount + fee) : amount;

    // 4. the newest balance from the server, so the review tells the truth
    try {
        await refreshWallet();
    } catch (err) {
        fail(err.message);
        return;
    }

    // 5. Send: ask the server for the real name of the person you are paying
    if (type === 'send') {
        try {
            const found = await api('/users/lookup?q=' + encodeURIComponent(extra.username));
            extra.details.Recipient = `${found.fullName} (@${found.username})`;
        } catch (err) {
            fail(err.message, document.getElementById('recipient'));
            return;
        }
    }

    // the card is read again: refreshWallet may have replaced the old copy
    const liveCard = wallet.wallets.find(w => w.id === card.id) || card;

    if (cfg.out && amount + fee > liveCard.balance) {
        fail(`Not enough balance on the ${liveCard.label} card. Available: ${formatPeso(liveCard.balance)}. ` +
             `This needs ${formatPeso(amount + fee)} including the ${formatPeso(fee)} fee.`, amountEl);
        return;
    }
    if (liveCard.balance + delta > MAX_BALANCE_CENTS) {
        fail(`This would go over the ${formatPeso(MAX_BALANCE_CENTS)} limit on one card.`, amountEl);
        return;
    }

    openReviewModal({ type, cfg, channel, channelKey, amount, fee, delta, card: liveCard,
                      details: extra.details, username: extra.username });
}

/* ---- STEP 2: review (and PIN for cash out) ---- */

function openReviewModal(d) {
    // One id for this confirmation. If the same request arrives twice, the
    // server finds the saved row and does not move the money again.
    d.requestId = newRequestId();

    const box = document.createElement('div');

    const title = el('h3', '', `Review ${d.cfg.label}`);
    title.id = 'modalTitle';
    box.append(title, el('p', 'modal-sub', 'Please check the details before confirming.'));

    box.append(summaryRow('Type', d.cfg.label), summaryRow(d.cfg.route, d.channel.label));
    if (d.card) box.append(summaryRow(d.cfg.out ? 'Pay from card' : 'Add to card', walletText(d.card)));
    Object.entries(censorDetails(d.details)).forEach(([label, value]) => box.append(summaryRow(label, value)));
    box.append(
        summaryRow('Amount', formatPeso(d.amount)),
        summaryRow('Fee', formatPeso(d.fee)),
        summaryRow(d.cfg.out ? 'Total deducted' : 'Total added',
                   formatPeso(d.cfg.out ? d.amount + d.fee : d.amount)),
        summaryRow('Balance after', formatPeso((d.card ? d.card.balance : wallet.balance) + d.delta))
    );
    if (d.channel.status) box.append(summaryRow('Estimated status', `${d.channel.status} (${d.channel.note})`));

    let pinInput = null;
    let pinError = null;
    if (d.cfg.pin) {
        const pinLabel = el('label', '', 'Transaction PIN (4-6 digits)');
        pinLabel.htmlFor = 'pinInput';
        pinInput = document.createElement('input');
        pinInput.id = 'pinInput';
        pinInput.type = 'password';
        pinInput.inputMode = 'numeric';
        pinInput.maxLength = 6;
        pinInput.autocomplete = 'off';
        pinInput.setAttribute('aria-describedby', 'pinInputError');
        pinInput.addEventListener('input', () => { pinInput.value = pinInput.value.replace(/\D/g, ''); });
        pinError = el('p', 'field-error', '');
        pinError.id = 'pinInputError';
        pinError.setAttribute('role', 'alert');
        box.append(pinLabel, pinInput, pinError);
    }

    const actions = el('div', 'modal-actions');
    const cancelBtn = el('button', 'secondary-btn', 'Cancel');
    cancelBtn.type = 'button';
    cancelBtn.onclick = closeModal;
    const confirmBtn = el('button', 'primary-btn', 'Confirm');
    confirmBtn.type = 'button';

    confirmBtn.onclick = () => {
        if (isProcessing) return;

        if (pinInput && !/^\d{4,6}$/.test(pinInput.value)) {
            pinError.textContent = 'Enter your 4-6 digit PIN.';
            pinInput.focus();
            return;
        }
        // The server compares the PIN with the bcrypt hash. This page only
        // counts the wrong tries that come back.
        runTransaction(d, confirmBtn, cancelBtn, pinInput ? pinInput.value : null);
    };

    actions.append(cancelBtn, confirmBtn);
    box.append(actions);
    openModal(box);
}

/* ---- STEP 3: ask the server to move the money ---- */

function runTransaction(d, confirmBtn, cancelBtn, pin) {
    isProcessing = true;                        // blocks a second submit
    confirmBtn.disabled = true;
    cancelBtn.disabled = true;
    confirmBtn.replaceChildren(el('span', 'spinner'), document.createTextNode('Processing...'));
    modalBodyEl.focus();

    // The server checks the PIN, the balance and the other account. Then it
    // writes the new balances and the new history row in one database step.
    api('/transactions', {
        method: 'POST',
        body: {
            type: d.type,
            channelKey: d.channelKey,
            amountCents: d.amount,
            details: d.details,
            toUsername: d.username || null,
            walletId: d.card ? d.card.id : null,
            requestId: d.requestId,
            pin: pin || null
        }
    })
        .then(res => {
            wallet = {
                balance: res.wallet.balance,
                wallets: res.wallet.wallets || wallet.wallets,
                transactions: res.wallet.transactions
            };
            if (me) me.balance = wallet.balance;
            isProcessing = false;
            document.getElementById(d.cfg.amountId).value = '';
            if (d.type === 'send') document.getElementById('recipient').value = '';
            pushNotice(res.transaction);
            renderWallet();
            showReceipt(res.transaction, true);
        })
        .catch(err => {
            isProcessing = false;
            confirmBtn.disabled = false;
            cancelBtn.disabled = false;
            confirmBtn.replaceChildren(document.createTextNode('Confirm'));

            // The server counts the wrong PINs and sends the message,
            // so the limit is the same in every browser.
            if (err.code === 'bad_pin') {
                const pinErrorEl = document.getElementById('pinInputError');
                if (pinErrorEl) pinErrorEl.textContent = err.message;
                const pinEl = document.getElementById('pinInput');
                if (pinEl) { pinEl.value = ''; pinEl.focus(); }
                return;
            }

            closeModal();
            showFailure(err.message);
        });
}

/* ---- STEP 4: receipt (also reused when a transaction row is clicked) ---- */

function showReceipt(tx, isNew) {
    const box = document.createElement('div');
    const heading = !isNew ? 'Receipt'
                  : tx.type === 'receive' ? 'Money received'
                  : tx.status === 'Pending' ? 'Transaction submitted'
                  : 'Transaction successful';
    const title = el('h3', '', heading);
    title.id = 'modalTitle';

    const badge = el('span', 'badge badge-' + tx.status.toLowerCase(), tx.status);
    const badgeRow = el('p', 'modal-sub');
    badgeRow.append(badge);

    box.append(title, badgeRow,
        summaryRow('Reference ID', tx.id),
        summaryRow('Date & time', formatDate(tx.time)),
        summaryRow('Type', TX_TYPES[tx.type].label),
        summaryRow(TX_TYPES[tx.type].route, tx.channel)
    );
    if (tx.wallet) box.append(summaryRow('Card', `${tx.wallet.label} \u2022\u2022\u2022\u2022 ${tx.wallet.last4}`));
    if (tx.details) Object.entries(censorDetails(tx.details)).forEach(([label, value]) => box.append(summaryRow(label, value)));
    box.append(
        summaryRow('Amount', formatPeso(tx.amount)),
        summaryRow('Fee', formatPeso(tx.fee)),
        summaryRow('Net amount (wallet change)', signedPeso(tx.delta)),
        summaryRow('Balance after', formatPeso(tx.balanceAfter))
    );

    const actions = el('div', 'modal-actions');
    const doneBtn = el('button', 'primary-btn', 'Done');
    doneBtn.type = 'button';
    doneBtn.onclick = () => { closeModal(); if (isNew) showPage('dashboard'); };
    actions.append(doneBtn);
    box.append(actions);

    openModal(box);
}

function showFailure(message) {
    const box = document.createElement('div');
    const title = el('h3', '', 'Transaction failed');
    title.id = 'modalTitle';
    box.append(title,
        el('p', '', message),
        el('p', 'modal-sub', 'Nothing was charged and your balance was not changed.'));

    const actions = el('div', 'modal-actions');
    const closeBtn = el('button', 'primary-btn', 'Close');
    closeBtn.type = 'button';
    closeBtn.onclick = closeModal;
    actions.append(closeBtn);
    box.append(actions);

    openModal(box);
}

/*|--- TRANSACTIONS HISTORY PAGE ---*/

const TX_MAX_ROWS = 7;                              // rows shown before "Load All"
const TX_GROUPS = ['Today', '3 days ago', 'Older than 3 days'];
let showAllTx = false;                              // false = only the newest 7

const TX_FILTERS = [
    { key: 'all',      label: 'All' },
    { key: 'cashin',   label: 'Cash In' },
    { key: 'cashout',  label: 'Cash Out' },
    { key: 'send',     label: 'Send' },
    { key: 'receive',  label: 'Receive' },
    { key: 'load',     label: 'Load' },
    { key: 'transfer', label: 'Transfer' },
    { key: 'bills',    label: 'Bills' }
];

let txTypeFilter = 'all';
let txStatusFilter = 'all';
let txQuery = '';

// Which group a transaction belongs in. Anything that is neither today nor
// exactly three days back lands in the last group, so no row is ever lost.
function txGroup(iso) {
    const day = new Date(iso);
    day.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const daysAgo = Math.round((today - day) / 864e5);      // whole days between the two
    if (daysAgo <= 0) return 'Today';
    if (daysAgo === 3) return '3 days ago';
    return 'Older than 3 days';
}

// Everything a keyword search looks through for one transaction
function txSearchText(tx) {
    const who = tx.details ? (tx.details.To || tx.details.From || '') : '';
    return [
        TX_TYPES[tx.type].label, who, tx.channel, tx.id, tx.status,
        formatPeso(tx.amount), (tx.amount / 100).toFixed(2)
    ].join(' ').toLowerCase();
}

// true = passes all three filters
function txMatches(tx) {
    if (txTypeFilter !== 'all' && tx.type !== txTypeFilter) return false;
    if (txStatusFilter !== 'all' && tx.status !== txStatusFilter) return false;
    const q = txQuery.trim().toLowerCase();
    return !q || txSearchText(tx).includes(q);
}

function renderTransactions() {
    document.getElementById('txAsOf').textContent =
        new Date().toLocaleDateString('en-PH', { dateStyle: 'long' });

    const list = document.getElementById('transactionHistory');
    const everything = wallet.transactions;                 // newest first
    const all = everything.filter(txMatches);
    const shown = showAllTx ? all : all.slice(0, TX_MAX_ROWS);
    const filtering = txTypeFilter !== 'all' || txStatusFilter !== 'all' || txQuery.trim() !== '';

    list.className = 'tx-list';
    list.replaceChildren();

    if (!everything.length) list.append(el('li', 'tx-empty', 'No transactions yet.'));
    else if (!all.length) list.append(el('li', 'tx-empty', 'No transactions match your filters.'));

    TX_GROUPS.forEach(group => {
        const rows = shown.filter(tx => txGroup(tx.time) === group);
        if (!rows.length) return;
        list.append(el('li', 'tx-group', group));
        rows.forEach(tx => list.append(txRowItem(tx)));
    });

    const button = document.getElementById('txLoadAll');
    button.hidden = all.length <= TX_MAX_ROWS;
    button.textContent = showAllTx ? 'Show Less' : `Load All (${all.length - TX_MAX_ROWS} more)`;

    document.querySelectorAll('#txTypeChips .tx-chip').forEach(chip => {
        const on = chip.dataset.key === txTypeFilter;
        chip.classList.toggle('active', on);
        chip.setAttribute('aria-pressed', String(on));
    });
    document.getElementById('txClear').hidden = !filtering;
    document.getElementById('txCount').textContent = filtering && everything.length
        ? `${all.length} of ${everything.length} transactions match.`
        : '';
}

function loadAllTransactions() {
    showAllTx = !showAllTx;
    renderTransactions();
}

function clearTxFilters() {
    txTypeFilter = 'all';
    txStatusFilter = 'all';
    txQuery = '';
    document.getElementById('txSearch').value = '';
    document.getElementById('txStatus').value = 'all';
    renderTransactions();
}

function buildTxFilters() {
    const box = document.getElementById('txTypeChips');
    TX_FILTERS.forEach(f => {
        const chip = el('button', 'tx-chip', f.label);
        chip.type = 'button';
        chip.dataset.key = f.key;
        chip.addEventListener('click', () => { txTypeFilter = f.key; renderTransactions(); });
        box.append(chip);
    });
    document.getElementById('txSearch').addEventListener('input', event => {
        txQuery = event.target.value;
        renderTransactions();
    });
    document.getElementById('txStatus').addEventListener('change', event => {
        txStatusFilter = event.target.value;
        renderTransactions();
    });
}

buildTxFilters();

/* ---- start-up: fill the channel lists and draw the saved balance ---- */

function fillChannelSelect(type) {
    const cfg = TX_TYPES[type];
    const select = document.getElementById(cfg.channelId);
    select.replaceChildren();

    if (cfg.placeholder) {                        // "Choose…" so nothing is silently pre-picked
        const first = document.createElement('option');
        first.value = '';
        first.textContent = 'Choose…';
        select.append(first);
    }

    Object.entries(CHANNELS[type]).forEach(([key, c]) => {
        const option = document.createElement('option');
        option.value = key;
        option.textContent = `${c.label} (${feeText(c)}${c.note ? ', ' + c.note : ''})`;
        select.append(option);
    });
}

fillChannelSelect('cashin');
fillChannelSelect('cashout');
fillChannelSelect('load');
fillChannelSelect('transfer');
fillChannelSelect('bills');
bindWalletSelects();
renderWallet();

/*|--- SEND MONEY PAGE ---*/
function sendMoney() { startTransaction('send'); }

/*|--- RECEIVE MONEY PAGE ---*/

// Your username, and the money that came in from other accounts
function renderReceive() {
    document.getElementById('walletAddress').textContent = me ? '@' + me.username : '@—';
    paintRequestLink();

    const list = document.getElementById('receivedList');
    const rows = wallet.transactions.filter(tx => tx.type === 'receive');
    list.className = 'tx-list';
    list.replaceChildren();

    if (!rows.length) {
        list.append(el('li', 'tx-empty', 'No money received yet.'));
        return;
    }
    rows.forEach(tx => list.append(txRowItem(tx)));
}

function copyWalletAddress() {
    const address = document.getElementById('walletAddress').textContent.trim();
    const note = document.getElementById('copyNote');
    const btn = document.getElementById('copyAddressBtn');

    const done = () => {
        note.textContent = 'Username copied.';
        btn.textContent = 'Copied!';
        setTimeout(() => { btn.textContent = 'Copy Username'; }, 1500);
    };
    const manual = () => {
        note.textContent = 'Copying is blocked here. Select the username above and copy it by hand.';
    };

    // navigator.clipboard needs https or localhost; GitHub Pages is https, a double-clicked file is not.
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(address).then(done).catch(manual);
    } else {
        manual();
    }
}

// The payment link: a friend opens it and the Send form is already filled.
function requestLinkText() {
    const box = document.getElementById('requestAmount');
    const amount = box ? box.value.trim() : '';
    const base = location.href.split('?')[0].split('#')[0];

    let link = base + '?pay=' + encodeURIComponent(me ? me.username : '');
    if (amount && Number(amount) > 0) link += '&amount=' + encodeURIComponent(amount);
    return link;
}

function paintRequestLink() {
    const line = document.getElementById('requestLink');
    if (line) line.textContent = requestLinkText();
}

function copyRequestLink() {
    const note = document.getElementById('requestNote');
    const done = () => { note.textContent = 'Link copied. Send it to anyone.'; };
    const manual = () => { note.textContent = 'Copying is blocked here. Select the link and copy it by hand.'; };

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(requestLinkText()).then(done).catch(manual);
    } else {
        manual();
    }
}

const requestAmountEl = document.getElementById('requestAmount');
if (requestAmountEl) requestAmountEl.addEventListener('input', paintRequestLink);

/*|--- LOAD PAGE ---*/
function buyLoad() { startTransaction('load'); }

/*|--- TRANSFER PAGE ---*/
function transferMoney() { startTransaction('transfer'); }

/*|--- BILLS PAGE ---*/
function payBill() { startTransaction('bills'); }
/*|--- PROFILE PAGE ---*/

const PHOTO_COOLDOWN = 30 * 864e5;      // a new picture stays for 30 days

// The profile lives on the server, so every browser shows the same details.
// This object is only the copy the page draws.
const EMPTY_PROFILE = { nick: '', first: '', last: '', email: '', contact: '', photo: '', photoAt: '', role: 'Member', walletId: '', memberSince: '', status: 'Unverified' };

let profile = Object.assign({}, EMPTY_PROFILE);

// Fills the page copy from the account the server sent.
function profileFromAccount(user) {
    const parts = (user.fullName || '').split(' ').filter(Boolean);

    profile = Object.assign({}, EMPTY_PROFILE, {
        nick: user.nickname || user.username,
        first: user.firstName || parts[0] || user.username,
        last: user.lastName || parts.slice(1).join(' ') || user.username,
        email: user.email || '',
        contact: user.contact || '',
        photo: user.photo || '',
        photoAt: user.photoAt || '',
        walletId: user.walletId || '',
        memberSince: new Date(user.createdAt).toLocaleDateString('en-PH', { dateStyle: 'long' }),
        status: user.status || 'Unverified'
    });
}

// Keeps the new account copy and draws it. Every save ends here.
function applyProfile(user) {
    me = user;
    profileFromAccount(user);
    renderProfile();
}

// "Lavina" -> "L***a": the first and last letter stay, the middle becomes ***.
// The full name is never printed on the page.
function maskName(word) {
    const w = (word || '').trim();
    if (!w) return '';
    return w.length <= 2 ? w[0] + '****' : w[0] + '****' + w[w.length - 1];
}

// Last name first, like the example: "La***a, L***x"
function maskedRealName() {
    const last = maskName(profile.last);
    const first = maskName(profile.first);
    return last && first ? `${last}, ${first}` : (last || first);
}

// Censor a name in the Send review and receipt.
// Example shape: "Last name, first name" -> "L****a, L****x"
function censorName(fullName) {
    if (!fullName) return '';
    const parts = fullName.trim().split(/\s+/);
    if (!parts.length) return '';
    const last = parts.pop();
    const first = parts.join(' ');
    const lastCensored = maskName(last);
    const firstCensored = first ? maskName(first) : '';
    return firstCensored ? `${lastCensored}, ${firstCensored}` : lastCensored;
}

// Hide the real names in the Send review and receipt, but leave the username out of it.
function censorDetails(details) {
    if (!details || typeof details !== 'object') return {};
    const out = {};
    for (const [key, value] of Object.entries(details)) {
        if (key === 'Recipient' && typeof value === 'string') {
            out[key] = censorName(value.replace(/\((?:@[^)]*\))$/, '').trim());
        } else {
            out[key] = value;
        }
    }
    return out;
}

// Whole days still left before the picture may change again
function daysUntilPhotoChange() {
    if (!profile.photoAt) return 0;                    // never changed: allowed now
    const left = PHOTO_COOLDOWN - (Date.now() - new Date(profile.photoAt).getTime());
    return left > 0 ? Math.ceil(left / 864e5) : 0;
}

// Cuts the picture to its centre square and shrinks it, so the saved copy is small
function avatarPhoto(img) {
    const size = 240;
    const side = Math.min(img.width, img.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    canvas.getContext('2d').drawImage(
        img,
        (img.width - side) / 2, (img.height - side) / 2, side, side,   // centre square of the original
        0, 0, size, size                                               // shrunk into the small canvas
    );
    return canvas.toDataURL('image/jpeg', 0.85);
}

// Draws the picture, the public nickname, the masked name and the 30-day rule
function renderProfile() {
    // Picture, or the initials while there is none
    const avatar = document.getElementById('profileAvatar');
    avatar.replaceChildren();
    if (profile.photo) {
        const img = document.createElement('img');
        img.src = profile.photo;
        img.alt = 'Profile picture';
        avatar.append(img);
    } else {
        avatar.textContent = (profile.nick || profile.first || 'AV').slice(0, 2).toUpperCase();
    }

    // The public face of the account
    document.getElementById('profileNick').textContent =
        profile.nick ? '@' + profile.nick : 'No nickname yet';
    const masked = maskedRealName();
    document.getElementById('profileReal').textContent =
        masked ? `"${masked}"` : 'Real name not set';

    // The 30-day rule: the button only works once the wait is over
    const left = daysUntilPhotoChange();
    document.getElementById('profilePhotoBtn').disabled = left > 0;
    document.getElementById('photoNote').textContent = left > 0
        ? `Your picture was changed recently, so it stays for now. You can change it again in ${left} day${left === 1 ? '' : 's'}.`
        : 'You can change your picture now. A new one then stays for 30 days.';

    // The form always starts from what is saved
    document.getElementById('profileNickInput').value = profile.nick;
    document.getElementById('profileFirst').value = profile.first;
    document.getElementById('profileLast').value = profile.last;
    document.getElementById('profileContact').value = profile.contact || '';
    document.getElementById('profileEmail').value = profile.email || '';

    // Wallet details (read-only)
    document.getElementById('profileWalletId').textContent = profile.walletId || '—';
    document.getElementById('profileStatus').textContent = profile.status || '—';
    document.getElementById('profileMemberSince').textContent = profile.memberSince || '—';
    document.getElementById('profileRole').textContent = profile.role || '—';
}

// Saves the nickname and the real name. The nickname may change any time; the
// real name is stored, but the page only ever prints the masked version.
async function saveProfile() {
    const error = document.getElementById('profileError');
    const ok = document.getElementById('profileOk');
    error.textContent = '';
    ok.textContent = '';

    const nick = document.getElementById('profileNickInput').value.trim();
    const first = document.getElementById('profileFirst').value.trim();
    const last = document.getElementById('profileLast').value.trim();
    const contact = document.getElementById('profileContact').value.trim();
    const nameRule = /^[A-Za-z\u00C0-\u024F' -]{2,30}$/;      // letters, with accents allowed

    if (!/^[A-Za-z0-9._]{3,20}$/.test(nick)) {
        error.textContent = 'Nickname: 3-20 letters, numbers, dots or underscores.';
        return;
    }
    if (!nameRule.test(first) || !nameRule.test(last)) {
        error.textContent = 'First and last name: 2-30 letters each.';
        return;
    }
    if (contact && !/^[0-9+() -]{7,15}$/.test(contact)) {
        error.textContent = 'Contact number: 7-15 digits.';
        return;
    }

    try {
        const user = await api('/profile', {
            method: 'PUT',
            body: { nickname: nick, firstName: first, lastName: last, contact }
        });
        applyProfile(user);
        ok.textContent = 'Saved. Your nickname is public; your real name stays masked.';
    } catch (err) {
        error.textContent = err.message;
    }
}

// Saves the email (security detail). An account with an email is Verified.
async function saveEmail() {
    const error = document.getElementById('emailError');
    const ok = document.getElementById('emailOk');
    error.textContent = '';
    ok.textContent = '';

    const email = document.getElementById('profileEmail').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        error.textContent = 'Enter a valid email address.';
        return;
    }

    try {
        applyProfile(await api('/profile', { method: 'PUT', body: { email } }));
        ok.textContent = 'Email saved. Your account is now Verified.';
    } catch (err) {
        error.textContent = err.message;
    }
}

// Changes the password. The server checks the old one and saves a new bcrypt hash.
async function changePassword() {
    const error = document.getElementById('pwError');
    const ok = document.getElementById('pwOk');
    error.textContent = '';
    ok.textContent = '';

    const current = document.getElementById('profileCurrentPw').value;
    const next = document.getElementById('profileNewPw').value;
    const confirm = document.getElementById('profileConfirmPw').value;

    if (next.length < 8) {
        error.textContent = 'New password needs at least 8 characters.';
        return;
    }
    if (next !== confirm) {
        error.textContent = 'The new passwords do not match.';
        return;
    }

    try {
        await api('/change-password', { method: 'POST', body: { current, next } });
        document.getElementById('profileCurrentPw').value = '';
        document.getElementById('profileNewPw').value = '';
        document.getElementById('profileConfirmPw').value = '';
        ok.textContent = 'Password changed.';
    } catch (err) {
        error.textContent = err.message;
    }
}

// Changes the 4-6 digit Transaction PIN. The server checks the old one.
async function changePin() {
    const error = document.getElementById('pinError');
    const ok = document.getElementById('pinOk');
    error.textContent = '';
    ok.textContent = '';

    const currentPin = document.getElementById('profileCurrentPin').value;
    const newPin = document.getElementById('profileNewPin').value;
    const confirm = document.getElementById('profileConfirmPin').value;

    if (!/^\d{4,6}$/.test(newPin)) {
        error.textContent = 'New PIN must be 4-6 digits.';
        return;
    }
    if (newPin !== confirm) {
        error.textContent = 'The new PINs do not match.';
        return;
    }

    try {
        await api('/change-pin', { method: 'POST', body: { currentPin, newPin } });
        document.getElementById('profileCurrentPin').value = '';
        document.getElementById('profileNewPin').value = '';
        document.getElementById('profileConfirmPin').value = '';
        ok.textContent = 'PIN changed.';
    } catch (err) {
        error.textContent = err.message;
    }
}

// The picture is chosen through the hidden file input, then checked and stored
document.getElementById('profilePhotoInput').addEventListener('change', event => {
    const input = event.target;
    const file = input.files[0];
    input.value = '';                      // choosing the same file again still fires
    if (!file) return;

    const error = document.getElementById('profileError');
    const ok = document.getElementById('profileOk');
    error.textContent = '';
    ok.textContent = '';

    const left = daysUntilPhotoChange();
    if (left > 0) {
        error.textContent = `You can only change your picture every 30 days. ${left} day${left === 1 ? '' : 's'} left.`;
        return;
    }
    if (!file.type.startsWith('image/')) {
        error.textContent = 'Choose a picture file, like a JPG or PNG.';
        return;
    }

    const reader = new FileReader();
    reader.onload = () => {
        const img = new Image();
        img.onload = () => {
            // The server saves the picture and starts the 30-day wait.
            api('/profile', { method: 'PUT', body: { photo: avatarPhoto(img) } })
                .then(user => {
                    applyProfile(user);
                    ok.textContent = 'Picture saved. It can be changed again in 30 days.';
                })
                .catch(err => { error.textContent = err.message; });
        };
        img.src = reader.result;
    };
    reader.readAsDataURL(file);
});

renderProfile();


/*|==================================================================|*/
/*|  SETTINGS: GENERAL CONTROLS AND THE ERROR TESTS                   |*/
/*|==================================================================|*/

const setHideMoney = document.getElementById('setHideMoney');
const setFewerMotion = document.getElementById('setFewerMotion');
const setStartPage = document.getElementById('setStartPage');

if (setHideMoney) setHideMoney.addEventListener('change', () => saveGeneral({ hideMoney: setHideMoney.checked }));
if (setFewerMotion) setFewerMotion.addEventListener('change', () => saveGeneral({ fewerMotion: setFewerMotion.checked }));
if (setStartPage) setStartPage.addEventListener('change', () => saveGeneral({ startPage: setStartPage.value }));



/*|==================================================================|*/
/*|  LOG IN, REGISTRATION AND LOG OUT                                 |*/
/*|==================================================================|*/

const authScreen = document.getElementById('authScreen');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const authTabLogin = document.getElementById('authTabLogin');
const authTabRegister = document.getElementById('authTabRegister');
const authNote = document.getElementById('authNote');

// Shows one of the two forms, and keeps the two tabs in step with it
function showAuth(which = 'login') {
    const isLogin = which === 'login';
    authScreen.hidden = false;
    appGrid.hidden = true;
    loginForm.hidden = !isLogin;
    registerForm.hidden = isLogin;
    authTabLogin.classList.toggle('active', isLogin);
    authTabRegister.classList.toggle('active', !isLogin);
    authTabLogin.setAttribute('aria-selected', String(isLogin));
    authTabRegister.setAttribute('aria-selected', String(!isLogin));
    document.getElementById(isLogin ? 'loginUsername' : 'regFullName').focus();
}

authTabLogin.addEventListener('click', () => showAuth('login'));
authTabRegister.addEventListener('click', () => showAuth('register'));
const pwHiders = [];   // one "hide it again" function per box

// Eye drawings are built in (no icon font needed)
const EYE_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
const EYE_ON  = EYE_SVG + '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = EYE_SVG + '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/><line x1="3" y1="3" x2="21" y2="21"/></svg>';

function addPasswordToggles() {
    document.querySelectorAll('.auth-form input[type="password"]').forEach(input => {
        const noun = input.id.toLowerCase().includes('pin') ? 'PIN' : 'password';

        const wrap = document.createElement('div');
        wrap.className = 'pw-field';
        input.replaceWith(wrap);
        wrap.append(input);

        const icon = document.createElement('span');
        icon.setAttribute('aria-hidden', 'true');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'pw-toggle';
        button.append(icon);
        wrap.append(button);

        const paint = () => {
            const shown = input.type === 'text';
            icon.innerHTML = shown ? EYE_OFF : EYE_ON;
            button.setAttribute('aria-label', (shown ? 'Hide ' : 'Show ') + noun);
            button.setAttribute('aria-pressed', String(shown));
        };
        const hide = () => { input.type = 'password'; paint(); };

        button.addEventListener('click', () => {
            input.type = input.type === 'password' ? 'text' : 'password';
            paint();
            input.focus();
        });

        pwHiders.push(hide);
        paint();
    });
}

addPasswordToggles();

// Never leave a password showing
const hideAllPasswords = () => pwHiders.forEach(hide => hide());
authTabLogin.addEventListener('click', hideAllPasswords);
authTabRegister.addEventListener('click', hideAllPasswords);
loginForm.addEventListener('reset', hideAllPasswords);
registerForm.addEventListener('reset', hideAllPasswords);

// After the server says yes: keep the account and draw the app
async function startSession(user) {
    me = user;
    USER_NAME = user.fullName.split(' ')[0];
    showGreeting();
    chats[0].messages[0].text = `Hi ${USER_NAME}, welcome to Tethys Capital!`;

    profileFromAccount(user);
    renderProfile();

    authScreen.hidden = true;
    appGrid.hidden = false;
    // An unknown or empty # opens the page chosen in Settings > General
    if (!PAGES.includes(location.hash.slice(1))) location.hash = GENERAL.startPage;
    renderPage();

    await refreshWallet();
    openPaymentRequest();   // a ?pay= link fills the Send form
}

// A payment link opens the app with the person and the amount ready.
function openPaymentRequest() {
    const params = new URLSearchParams(location.search);
    const pay = params.get('pay');
    if (!pay) return;

    const amount = params.get('amount');
    document.getElementById('recipient').value = pay;
    if (amount && Number(amount) > 0) document.getElementById('sendAmount').value = amount;
    showPage('send');
}

loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    const error = document.getElementById('loginError');
    error.textContent = '';

    try {
        const user = await api('/login', {
            method: 'POST',
            body: {
                username: document.getElementById('loginUsername').value.trim(),
                password: document.getElementById('loginPassword').value
            }
        });
        loginForm.reset();
        await startSession(user);
    } catch (err) {
        error.textContent = err.message;
    }
});

registerForm.addEventListener('submit', async event => {
    event.preventDefault();
    const error = document.getElementById('registerError');
    error.textContent = '';

    const password = document.getElementById('regPassword').value;
    const pin = document.getElementById('regPin').value;

    if (password !== document.getElementById('regPassword2').value) {
        error.textContent = 'The two passwords do not match.';
        return;
    }
    if (pin !== document.getElementById('regPin2').value) {
        error.textContent = 'The two PINs do not match.';
        return;
    }

    try {
        const user = await api('/register', {
            method: 'POST',
            body: {
                fullName: document.getElementById('regFullName').value.trim(),
                username: document.getElementById('regUsername').value.trim(),
                email: document.getElementById('regEmail').value.trim(),
                password,
                pin
            }
        });
        registerForm.reset();
        await startSession(user);
    } catch (err) {
        error.textContent = err.message;
    }
});

/*|  HEADER: the log-out button  |*/
async function logout() {
    try { await api('/logout', { method: 'POST' }); } catch (err) { /* the session ends either way */ }

    me = null;
    wallet = { balance: 0, wallets: [], transactions: [] };
    selectedWalletId = null;
    renderWallet();
    clearTxFilters();                       // NEW
    document.getElementById('recipient').value = '';
    loginForm.reset();
    registerForm.reset();
    location.hash = '#dashboard';
    showAuth('login');
}

// First thing on load: is somebody already logged in?
async function boot() {
    try {
        await startSession(await api('/me'));
    } catch (err) {
        if (err.code === 'offline') {
            authNote.textContent = 'The server is not running. Open a terminal in the project folder and run: npm start';
        }
        showAuth('login');
    }
}

boot();