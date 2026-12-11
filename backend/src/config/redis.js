"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRedis = getRedis;
exports.redisStatus = redisStatus;
exports.closeRedis = closeRedis;
const ioredis_1 = __importDefault(require("ioredis"));
let client = null;
function getRedis() {
    if (!client) {
        client = new ioredis_1.default(process.env.REDIS_URL || 'redis://127.0.0.1:6379', {
            lazyConnect: true, maxRetriesPerRequest: 1, retryStrategy: () => null,
            connectTimeout: 1500
        });
        client.on('error', () => { });
    }
    return client;
}
async function redisStatus() {
    try {
        const r = getRedis();
        if (r.status === 'wait')
            await r.connect();
        return await r.ping() === 'PONG';
    }
    catch {
        return false;
    }
}
async function closeRedis() { if (client) {
    try {
        await client.quit();
    }
    catch { }
    client = null;
} }
