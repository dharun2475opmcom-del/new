"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listTickets = listTickets;
exports.getTicket = getTicket;
exports.createTicket = createTicket;
exports.updateTicket = updateTicket;
exports.updateStatus = updateStatus;
exports.deleteTicket = deleteTicket;
const crypto_1 = require("crypto");
const Ticket_1 = __importDefault(require("../models/Ticket"));
const cache_service_1 = require("../services/cache.service");
async function listTickets(req, res, next) {
    try {
        const key = `tickets:${JSON.stringify(req.query)}`;
        const cached = await (0, cache_service_1.cacheGet)(key);
        if (cached)
            return res.json({ success: true, data: cached, cached: true });
        const filter = {};
        if (req.query.status)
            filter.status = req.query.status;
        if (req.query.priority)
            filter.priority = req.query.priority;
        if (req.query.search)
            filter.$or = [{ title: new RegExp(String(req.query.search), 'i') }, { description: new RegExp(String(req.query.search), 'i') }, { ticketNumber: new RegExp(String(req.query.search), 'i') }];
        const page = Math.max(1, Number(req.query.page) || 1), limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
        const [items, total] = await Promise.all([Ticket_1.default.find(filter).populate('assignedTechnician', 'name email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), Ticket_1.default.countDocuments(filter)]);
        const data = { items, total, page, limit };
        await (0, cache_service_1.cacheSet)(key, data, 30);
        res.json({ success: true, data, cached: false });
    }
    catch (e) {
        next(e);
    }
}
async function getTicket(req, res, next) {
    try {
        const key = `tickets:detail:${req.params.id}`;
        const cached = await (0, cache_service_1.cacheGet)(key);
        if (cached)
            return res.json({ success: true, data: cached, cached: true });
        const ticket = await Ticket_1.default.findById(req.params.id).populate('assignedTechnician', 'name email');
        if (!ticket)
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        await (0, cache_service_1.cacheSet)(key, ticket, 60);
        res.json({ success: true, data: ticket });
    }
    catch (e) {
        next(e);
    }
}
async function createTicket(req, res, next) {
    try {
        const { title, description, category, priority, employeeName, employeeEmail } = req.body;
        if (!title || !description || !employeeName || !employeeEmail)
            return res.status(400).json({ success: false, message: 'title, description, employeeName and employeeEmail are required' });
        const ticket = await Ticket_1.default.create({ ticketNumber: `IT-${Date.now().toString().slice(-8)}-${(0, crypto_1.randomUUID)().slice(0, 4).toUpperCase()}`, title, description, category, priority, employeeName, employeeEmail });
        await (0, cache_service_1.invalidateTicketCache)();
        res.status(201).json({ success: true, data: ticket });
    }
    catch (e) {
        next(e);
    }
}
async function updateTicket(req, res, next) {
    try {
        const ticket = await Ticket_1.default.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        if (!ticket)
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        await (0, cache_service_1.invalidateTicketCache)();
        res.json({ success: true, data: ticket });
    }
    catch (e) {
        next(e);
    }
}
async function updateStatus(req, res, next) {
    try {
        const allowed = ['Open', 'In Progress', 'Pending', 'Resolved', 'Closed'];
        if (!allowed.includes(req.body.status))
            return res.status(400).json({ success: false, message: 'Invalid status' });
        const update = { status: req.body.status };
        if (req.body.resolution !== undefined)
            update.resolution = req.body.resolution;
        if (req.body.status === 'Resolved')
            update.resolvedAt = new Date();
        const ticket = await Ticket_1.default.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
        if (!ticket)
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        await (0, cache_service_1.invalidateTicketCache)();
        res.json({ success: true, data: ticket });
    }
    catch (e) {
        next(e);
    }
}
async function deleteTicket(req, res, next) {
    try {
        const ticket = await Ticket_1.default.findByIdAndDelete(req.params.id);
        if (!ticket)
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        await (0, cache_service_1.invalidateTicketCache)();
        res.json({ success: true, message: 'Ticket deleted' });
    }
    catch (e) {
        next(e);
    }
}
