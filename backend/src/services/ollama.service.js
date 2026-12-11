"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiProvider = aiProvider;
exports.embed = embed;
exports.generate = generate;
exports.modelStatus = modelStatus;
const ollama_1 = require("../config/ollama");
const geminiChatModel = () => process.env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash';
const geminiEmbeddingModel = () => process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001';
function aiProvider() {
    return process.env.GEMINI_API_KEY?.trim() ? 'gemini' : 'ollama';
}
async function geminiRequest(model, method, body) {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey)
        throw new Error('Gemini API key is not configured. Set GEMINI_API_KEY or start Ollama.');
    const baseUrl = (process.env.GEMINI_API_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, '');
    const response = await fetch(`${baseUrl}/models/${encodeURIComponent(model)}:${method}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(body)
    });
    if (!response.ok) {
        const detail = await response.text();
        throw new Error(`Gemini API request failed (${response.status}): ${detail}`);
    }
    return response.json();
}
async function embed(text, taskType = 'RETRIEVAL_QUERY') {
    if (aiProvider() === 'gemini') {
        const result = await geminiRequest(geminiEmbeddingModel(), 'embedContent', {
            content: { parts: [{ text }] },
            taskType
        });
        const values = result.embedding?.values;
        if (!values?.length || !values.every(Number.isFinite))
            throw new Error('Gemini returned an invalid embedding.');
        return values;
    }
    const result = await ollama_1.ollama.embeddings({ model: (0, ollama_1.embeddingModel)(), prompt: text });
    return result.embedding;
}
async function generate(prompt) {
    if (aiProvider() === 'gemini') {
        const result = await geminiRequest(geminiChatModel(), 'generateContent', { contents: [{ role: 'user', parts: [{ text: prompt }] }] });
        const text = result.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim();
        if (!text)
            throw new Error('Gemini returned no generated text.');
        return text;
    }
    const result = await ollama_1.ollama.chat({ model: (0, ollama_1.chatModel)(), messages: [{ role: 'user', content: prompt }], stream: false });
    return result.message.content;
}
async function modelStatus() {
    if (aiProvider() === 'gemini') {
        return {
            connected: false,
            configured: true,
            provider: 'gemini',
            models: [geminiChatModel(), geminiEmbeddingModel()],
            chatAvailable: true,
            embeddingAvailable: true
        };
    }
    try {
        const result = await ollama_1.ollama.list();
        const names = result.models.map(m => m.name);
        return { connected: true, configured: true, provider: 'ollama', models: names, chatAvailable: names.some(n => n.startsWith((0, ollama_1.chatModel)().split(':')[0])), embeddingAvailable: names.some(n => n.startsWith((0, ollama_1.embeddingModel)().split(':')[0])) };
    }
    catch {
        return { connected: false, configured: false, provider: 'ollama', models: [], chatAvailable: false, embeddingAvailable: false };
    }
}
