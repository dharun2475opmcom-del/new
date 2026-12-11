"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const tickets = __importStar(require("../controllers/ticket.controller"));
const other = __importStar(require("../controllers/other.controller"));
const auth = require("../controllers/auth.controller");
const rateLimit = require("express-rate-limit");
const router = (0, express_1.Router)();
const authRateLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });
const upload = (0, multer_1.default)({ dest: path_1.default.join(process.cwd(), 'uploads'), limits: { fileSize: 10 * 1024 * 1024 }, fileFilter: (_req, file, cb) => { const ok = ['application/pdf', 'text/plain'].includes(file.mimetype) || /\.(pdf|txt)$/i.test(file.originalname); cb(ok ? null : new Error('Only PDF and TXT files are allowed'), ok); } });
router.get('/health', other.health);
router.post('/auth/signup', authRateLimit, auth.signup);
router.post('/auth/login', authRateLimit, auth.login);
router.get('/auth/me', auth.currentUser);
router.post('/auth/logout', auth.logout);
router.use(auth.requireAuth);
router.get('/tickets', tickets.listTickets);
router.post('/tickets', tickets.createTicket);
router.get('/tickets/:id', tickets.getTicket);
router.put('/tickets/:id', tickets.updateTicket);
router.patch('/tickets/:id/status', tickets.updateStatus);
router.delete('/tickets/:id', tickets.deleteTicket);
router.get('/dashboard/stats', other.stats);
router.get('/dashboard/activity', other.activity);
router.get('/technicians', other.technicians);
router.post('/technicians', other.createTechnician);
router.put('/technicians/:id', other.updateTechnician);
router.get('/knowledge', other.knowledge);
router.post('/knowledge/upload', upload.single('file'), other.upload);
router.delete('/knowledge/:id', other.deleteKnowledge);
router.post('/knowledge/search', other.searchKnowledge);
router.post('/ai/chat', other.aiChat);
router.post('/ai/suggest-resolution', other.suggestResolution);
router.post('/ai/categorize-ticket', other.categorize);
router.get('/history', other.history);
exports.default = router;
