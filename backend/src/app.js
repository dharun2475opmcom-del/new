"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const routes_1 = __importDefault(require("./routes"));
const app = (0, express_1.default)();
app.use((0, cors_1.default)({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(express_1.default.json({ limit: '2mb' }));
app.use((0, express_rate_limit_1.default)({ windowMs: 60000, max: 120, standardHeaders: true, legacyHeaders: false }));
app.use('/api', routes_1.default);
app.use((err, _req, res, _next) => {
    console.error(err);
    const status = err.status || (err.name === 'ValidationError' ? 400 : 500);
    res.status(status).json({ success: false, message: err.message || 'Internal server error' });
});
exports.default = app;
