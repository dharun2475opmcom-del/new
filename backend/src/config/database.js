"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDatabase = connectDatabase;
const mongoose_1 = __importDefault(require("mongoose"));
async function connectDatabase(uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/it_helpdesk') {
    await mongoose_1.default.connect(uri);
    console.log('MongoDB connected');
}
