"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cacheGet = cacheGet;
exports.cacheSet = cacheSet;
exports.invalidateTicketCache = invalidateTicketCache;
const redis_1 = require("../config/redis");
async function cacheGet(key) {
    try {
        const r = (0, redis_1.getRedis)();
        if (r.status === 'wait')
            await r.connect();
        const value = await r.get(key);
        return value ? JSON.parse(value) : null;
    }
    catch {
        return null;
    }
}
async function cacheSet(key, value, ttl = 30) {
    try {
        const r = (0, redis_1.getRedis)();
        if (r.status === 'wait')
            await r.connect();
        await r.set(key, JSON.stringify(value), 'EX', ttl);
    }
    catch { /* graceful cache fallback */ }
}
async function invalidateTicketCache() {
    try {
        const r = (0, redis_1.getRedis)();
        if (r.status === 'wait')
            await r.connect();
        const keys = await r.keys('tickets:*');
        if (keys.length)
            await r.del(...keys);
        await r.del('dashboard:stats');
    }
    catch { }
}
