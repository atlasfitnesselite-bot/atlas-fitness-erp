"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeOrigin = normalizeOrigin;
exports.getEnvCorsOrigins = getEnvCorsOrigins;
exports.isOriginAllowed = isOriginAllowed;
exports.resolveFrontendBaseUrl = resolveFrontendBaseUrl;
exports.getCorsConfig = getCorsConfig;
const STATIC_ALLOWED_ORIGINS = [
    'https://atlasadmin.in',
    'https://www.atlasadmin.in',
    'https://atlas-fitness-erp.vercel.app',
    'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:3000',
];
const ALLOWED_ORIGIN_PATTERNS = [
    /^https:\/\/([a-z0-9-]+\.)?atlasadmin\.in$/i,
    /^https:\/\/atlas-fitness-erp[a-z0-9-]*\.vercel\.app$/i,
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i,
];
function normalizeOrigin(origin) {
    return origin.trim().replace(/\/+$/, '');
}
function getEnvCorsOrigins() {
    if (!process.env.CORS_ORIGIN)
        return [];
    return process.env.CORS_ORIGIN.split(',')
        .map(normalizeOrigin)
        .filter(Boolean);
}
function isOriginAllowed(origin) {
    if (!origin)
        return true;
    const normalized = normalizeOrigin(origin);
    if (STATIC_ALLOWED_ORIGINS.includes(normalized))
        return true;
    if (getEnvCorsOrigins().includes(normalized))
        return true;
    return ALLOWED_ORIGIN_PATTERNS.some((pattern) => pattern.test(normalized));
}
function resolveFrontendBaseUrl(requestOrigin) {
    if (requestOrigin && isOriginAllowed(requestOrigin)) {
        return normalizeOrigin(requestOrigin);
    }
    const envFirst = getEnvCorsOrigins()[0];
    return envFirst || 'https://atlasadmin.in';
}
function getCorsConfig() {
    return {
        origin: (origin, callback) => {
            callback(null, isOriginAllowed(origin));
        },
        credentials: true,
    };
}
//# sourceMappingURL=cors.js.map