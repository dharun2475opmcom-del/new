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
exports.stats = stats;
exports.activity = activity;
exports.history = history;
exports.technicians = technicians;
exports.createTechnician = createTechnician;
exports.updateTechnician = updateTechnician;
exports.knowledge = knowledge;
exports.upload = upload;
exports.deleteKnowledge = deleteKnowledge;
exports.searchKnowledge = searchKnowledge;
exports.aiChat = aiChat;
exports.suggestResolution = suggestResolution;
exports.categorize = categorize;
exports.health = health;
const Ticket_1 = __importDefault(require("../models/Ticket"));
const Technician_1 = __importDefault(require("../models/Technician"));
const KnowledgeDocument_1 = __importDefault(require("../models/KnowledgeDocument"));
const DocumentChunk_1 = __importDefault(require("../models/DocumentChunk"));
const cache_service_1 = require("../services/cache.service");
const rag_service_1 = require("../services/rag.service");
const ollama_service_1 = require("../services/ollama.service");
const document_service_1 = require("../services/document.service");
const fs_1 = __importDefault(require("fs"));
async function stats(_req, res, next) {
    try {
        const key = 'dashboard:stats';
        const cached = await (0, cache_service_1.cacheGet)(key);
        if (cached)
            return res.json({ success: true, data: cached, cached: true });
        const [total, open, inProgress, resolved, critical] = await Promise.all([Ticket_1.default.countDocuments(), Ticket_1.default.countDocuments({ status: 'Open' }), Ticket_1.default.countDocuments({ status: 'In Progress' }), Ticket_1.default.countDocuments({ status: 'Resolved' }), Ticket_1.default.countDocuments({ priority: 'Critical' })]);
        const data = { total, open, inProgress, resolved, critical };
        await (0, cache_service_1.cacheSet)(key, data, 30);
        res.json({ success: true, data });
    }
    catch (e) {
        next(e);
    }
}
async function activity(_req, res, next) { try {
    const data = await Ticket_1.default.find().sort({ updatedAt: -1 }).limit(8).select('ticketNumber title status priority updatedAt');
    res.json({ success: true, data });
}
catch (e) {
    next(e);
} }
async function history(_req, res, next) { try {
    const data = await Ticket_1.default.find({ status: { $in: ['Resolved', 'Closed'] } }).sort({ resolvedAt: -1, updatedAt: -1 }).limit(100);
    res.json({ success: true, data });
}
catch (e) {
    next(e);
} }
async function technicians(_req, res, next) { try {
    const data = await Technician_1.default.find().lean();
    const counts = await Ticket_1.default.aggregate([{ $match: { assignedTechnician: { $ne: null }, status: { $nin: ['Resolved', 'Closed'] } } }, { $group: { _id: '$assignedTechnician', count: { $sum: 1 } } }]);
    const map = new Map(counts.map(x => [String(x._id), x.count]));
    res.json({ success: true, data: data.map(t => ({ ...t, assignedCount: map.get(String(t._id)) || 0 })) });
}
catch (e) {
    next(e);
} }
async function createTechnician(req, res, next) { try {
    const data = await Technician_1.default.create(req.body);
    res.status(201).json({ success: true, data });
}
catch (e) {
    next(e);
} }
async function updateTechnician(req, res, next) { try {
    const data = await Technician_1.default.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!data)
        return res.status(404).json({ success: false, message: 'Technician not found' });
    res.json({ success: true, data });
}
catch (e) {
    next(e);
} }
async function knowledge(_req, res, next) { try {
    const data = await KnowledgeDocument_1.default.find().sort({ createdAt: -1 });
    res.json({ success: true, data });
}
catch (e) {
    next(e);
} }
async function upload(req, res, next) { try {
    if (!req.file)
        return res.status(400).json({ success: false, message: 'Upload a PDF or TXT file' });
    const doc = await (0, document_service_1.processUploadedFile)(req.file);
    try {
        fs_1.default.unlinkSync(req.file.path);
    }
    catch { }
    res.status(201).json({ success: true, data: doc });
}
catch (e) {
    if (req.file) {
        try {
            fs_1.default.unlinkSync(req.file.path);
        }
        catch { }
    }
    next(e);
} }
async function deleteKnowledge(req, res, next) { try {
    const doc = await KnowledgeDocument_1.default.findByIdAndDelete(req.params.id);
    if (!doc)
        return res.status(404).json({ success: false, message: 'Document not found' });
    await DocumentChunk_1.default.deleteMany({ documentId: doc._id });
    res.json({ success: true, message: 'Document deleted' });
}
catch (e) {
    next(e);
} }
async function searchKnowledge(req, res, next) { try {
    if (!req.body.query)
        return res.status(400).json({ success: false, message: 'query is required' });
    const data = await (0, rag_service_1.retrieve)(req.body.query);
    res.json({ success: true, data });
}
catch (e) {
    next(e);
} }
async function aiChat(req, res, next) { try {
    if (!req.body.message)
        return res.status(400).json({ success: false, message: 'message is required' });
    const data = await (0, rag_service_1.answerWithRag)(req.body.message);
    res.json({ success: true, data });
}
catch (e) {
    next(e);
} }
async function suggestResolution(req, res, next) { try {
    const { title, description } = req.body;
    if (!title || !description)
        return res.status(400).json({ success: false, message: 'title and description are required' });
    const data = await (0, rag_service_1.answerWithRag)(`${title}\n${description}`);
    res.json({ success: true, data });
}
catch (e) {
    next(e);
} }
async function categorize(req, res, next) { try {
    if (!req.body.description)
        return res.status(400).json({ success: false, message: 'description is required' });
    const answer = await (0, ollama_service_1.generate)(`Classify this IT issue into exactly one category: Network, Hardware, Software, Account Access, Email, Security, Other. Return only the category. Issue: ${req.body.description}`);
    const allowed = ['Network', 'Hardware', 'Software', 'Account Access', 'Email', 'Security', 'Other'];
    const category = allowed.find(x => answer.toLowerCase().includes(x.toLowerCase())) || 'Other';
    res.json({ success: true, data: { category } });
}
catch (e) {
    next(e);
} }
async function health(_req, res, next) { try {
    const { redisStatus } = await Promise.resolve().then(() => __importStar(require('../config/redis')));
    const [redis, ai] = await Promise.all([redisStatus(), (0, ollama_service_1.modelStatus)()]);
    res.json({ success: true, data: { api: 'ok', mongodb: (await Promise.resolve().then(() => __importStar(require('mongoose')))).default.connection.readyState === 1 ? 'connected' : 'disconnected', redis: redis ? 'connected' : 'disconnected', ollama: ai.provider === 'ollama' && ai.connected ? 'connected' : 'disconnected', aiProvider: ai.provider, aiConfigured: ai.configured ?? ai.connected, models: ai.models } });
}
catch (error) {
    next(error);
} }
