"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const ollama_service_1 = require("../src/services/ollama.service");
const originalApiKey = process.env.GEMINI_API_KEY;
afterEach(() => {
    jest.restoreAllMocks();
    if (originalApiKey === undefined)
        delete process.env.GEMINI_API_KEY;
    else
        process.env.GEMINI_API_KEY = originalApiKey;
});
describe('Gemini AI provider', () => {
    beforeEach(() => {
        process.env.GEMINI_API_KEY = 'test-key';
    });
    it('uses the Gemini API for text generation without exposing the key in the URL', async () => {
        const fetch = jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify({
            candidates: [{ content: { parts: [{ text: 'Generated answer' }] } }]
        })));
        await expect((0, ollama_service_1.generate)('Test prompt')).resolves.toBe('Generated answer');
        expect(fetch).toHaveBeenCalledWith('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', expect.objectContaining({
            headers: expect.objectContaining({ 'x-goog-api-key': 'test-key' })
        }));
        expect(fetch.mock.calls[0][0]).not.toContain('test-key');
    });
    it('requests Gemini retrieval embeddings with the requested task type', async () => {
        const fetch = jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify({
            embedding: { values: [0.1, 0.2, 0.3] }
        })));
        await expect((0, ollama_service_1.embed)('Helpdesk guide', 'RETRIEVAL_DOCUMENT')).resolves.toEqual([0.1, 0.2, 0.3]);
        expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toEqual({
            content: { parts: [{ text: 'Helpdesk guide' }] },
            taskType: 'RETRIEVAL_DOCUMENT'
        });
    });
    it('surfaces Gemini API errors instead of silently switching providers', async () => {
        jest.spyOn(global, 'fetch').mockResolvedValue(new Response('quota exceeded', { status: 429 }));
        await expect((0, ollama_service_1.generate)('Test prompt')).rejects.toThrow('Gemini API request failed (429)');
    });
});
