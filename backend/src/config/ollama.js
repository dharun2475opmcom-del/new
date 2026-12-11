"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.embeddingModel = exports.chatModel = exports.ollama = void 0;
const ollama_1 = require("ollama");
exports.ollama = new ollama_1.Ollama({ host: process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434' });
const chatModel = () => process.env.OLLAMA_CHAT_MODEL || 'qwen2.5:3b';
exports.chatModel = chatModel;
const embeddingModel = () => process.env.OLLAMA_EMBEDDING_MODEL || 'nomic-embed-text';
exports.embeddingModel = embeddingModel;
