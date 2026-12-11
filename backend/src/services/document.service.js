"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.processUploadedFile = processUploadedFile;
const fs_1 = __importDefault(require("fs"));
const pdf_parse_1 = __importDefault(require("pdf-parse"));
const rag_service_1 = require("./rag.service");
async function processUploadedFile(file) {
    let content = '';
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
        const parsed = await (0, pdf_parse_1.default)(fs_1.default.readFileSync(file.path));
        content = parsed.text;
    }
    else
        content = fs_1.default.readFileSync(file.path, 'utf8');
    if (!content.trim())
        throw new Error('No readable text found in this document.');
    return (0, rag_service_1.ingestDocument)(file.originalname, file.mimetype, content);
}
