"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
exports.requireRoles = requireRoles;
const http_status_codes_1 = require("http-status-codes");
const jwt_1 = require("../utils/jwt");
const error_1 = require("./error");
function requireAuth(req, _res, next) {
    try {
        const header = req.headers.authorization;
        const token = header?.startsWith("Bearer ") ? header.split(" ")[1] : undefined;
        if (!token)
            throw new error_1.ApiError(http_status_codes_1.StatusCodes.UNAUTHORIZED, "Missing token");
        const payload = (0, jwt_1.verifyAccessToken)(token);
        req.authUser = payload;
        next();
    }
    catch (err) {
        next(new error_1.ApiError(http_status_codes_1.StatusCodes.UNAUTHORIZED, "Invalid or expired token"));
    }
}
function requireRoles(roles) {
    return (req, _res, next) => {
        if (!req.authUser)
            return next(new error_1.ApiError(http_status_codes_1.StatusCodes.UNAUTHORIZED, "Unauthenticated"));
        if (!roles.includes(req.authUser.role)) {
            return next(new error_1.ApiError(http_status_codes_1.StatusCodes.FORBIDDEN, "Insufficient permissions"));
        }
        next();
    };
}
//# sourceMappingURL=auth.js.map