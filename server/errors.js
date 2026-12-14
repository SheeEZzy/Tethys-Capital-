/* One small error type for "the request was wrong" answers.
   A route throws it anywhere inside a transaction, the transaction undoes
   its changes, and the route turns it into the JSON reply the page expects. */

class ApiError extends Error {
    constructor(status, message, code) {
        super(message);
        this.status = status;
        this.apiCode = code;
    }
}

module.exports = { ApiError };
