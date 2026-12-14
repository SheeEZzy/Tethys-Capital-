/* Money rules and fees.
   Only the server uses this file, so the fee cannot be changed in the browser. */

const MAX_TX_CENTS = 5000000;        /* ₱50,000 per transaction */
const MAX_DAILY_CENTS = 5000000;     /* ₱50,000 that leaves the wallet each day */
const MAX_BALANCE_CENTS = 10000000;  /* ₱100,000 wallet limit */

const CHANNELS = {
    cashin: {
        bank: { label: 'Linked bank account',      flat: 0,    rate: 0 },
        card: { label: 'Debit / credit card',      flat: 0,    rate: 2 },
        otc:  { label: 'Over-the-counter partner', flat: 1000, rate: 0 }
    },
    cashout: {
        bank: { label: 'Bank account',             flat: 1500, rate: 0, status: 'Pending',   note: 'about a minute in this demo' },
        otc:  { label: 'Over-the-counter partner', flat: 2500, rate: 0, status: 'Completed', note: 'instant' }
    },
    load: {
        globe: { label: 'Globe / TM',  flat: 0, rate: 0 },
        smart: { label: 'Smart / TNT', flat: 0, rate: 0 },
        dito:  { label: 'DITO',        flat: 0, rate: 0 }
    },
    transfer: {
        instapay: { label: 'InstaPay', flat: 1000, rate: 0, status: 'Completed', note: 'arrives in minutes' },
        pesonet:  { label: 'PESONet',  flat: 1500, rate: 0, status: 'Pending',   note: 'about a minute in this demo' }
    },
    bills: {
        meralco:  { label: 'Meralco',      flat: 0, rate: 0 },
        maynilad: { label: 'Maynilad',     flat: 0, rate: 0 },
        pldt:     { label: 'PLDT',         flat: 0, rate: 0 },
        globe:    { label: 'Globe At Home', flat: 0, rate: 0 }
    },
    send: {
        wallet: { label: 'Tethys Capital wallet', flat: 0, rate: 0 }
    }
};

/* true = money leaves the wallet. Every type except cash in. */
const IS_OUTGOING = {
    cashin: false, cashout: true, send: true,
    load: true, transfer: true, bills: true
};

/* true = the confirmation step must send the PIN. */
const NEEDS_PIN = {
    cashin: false, cashout: true, send: true,
    load: true, transfer: true, bills: true
};

function findChannel(type, key) {
    const group = CHANNELS[type];
    return group && group[key] ? { key, ...group[key] } : null;
}

function feeOf(channel, amountCents) {
    return channel.flat + Math.round(amountCents * channel.rate / 100);
}

module.exports = {
    MAX_TX_CENTS, MAX_DAILY_CENTS, MAX_BALANCE_CENTS,
    IS_OUTGOING, NEEDS_PIN, findChannel, feeOf
};
