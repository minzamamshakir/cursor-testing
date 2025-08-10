"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiError = void 0;
exports.notFoundHandler = notFoundHandler;
exports.errorHandler = errorHandler;
const http_status_codes_1 = require("http-status-codes");
class ApiError extends Error {
    constructor(statusCode, message, details) {
        super(message || (0, http_status_codes_1.getReasonPhrase)(statusCode));
        this.statusCode = statusCode;
        this.details = details;
    }
}
exports.ApiError = ApiError;
function notFoundHandler(req, res) {
    res.status(http_status_codes_1.StatusCodes.NOT_FOUND).json({ message: "Route not found" });
}
function errorHandler(err, req, res, _next) {
    if (res.headersSent)
        return;
    const isApiError = err instanceof ApiError;
    const statusCode = isApiError ? err.statusCode : http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR;
    const message = isApiError ? err.message : (0, http_status_codes_1.getReasonPhrase)(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR);
    res.status(statusCode).json({ message, ...(isApiError && err.details ? { details: err.details } : {}) });
}
//# sourceMappingURL=error.js.map