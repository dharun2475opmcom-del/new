"use strict";
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../src/app').default;
const { connectDatabase } = require('../src/config/database');
const { closeRedis } = require('../src/config/redis');

let mongo;
let sessionCookie;

function authenticatedRequest() {
    const withCookie = test => test.set('Cookie', sessionCookie);
    return {
        get: path => withCookie(request(app).get(path)),
        post: path => withCookie(request(app).post(path)),
        patch: path => withCookie(request(app).patch(path))
    };
}

beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await connectDatabase(mongo.getUri());
});

beforeEach(async () => {
    const response = await request(app).post('/api/auth/signup').send({
        name: 'Test User',
        email: 'test@example.com',
        password: 'test-password'
    });
    expect(response.status).toBe(201);
    sessionCookie = response.headers['set-cookie'][0].split(';')[0];
});

afterEach(async () => {
    for (const collection of Object.values(mongoose.connection.collections)) {
        await collection.deleteMany({});
    }
});

afterAll(async () => {
    await closeRedis();
    await mongoose.disconnect();
    await mongo.stop();
});

describe('IT Helpdesk API', () => {
    it('GET /api/health responds without authentication', async () => {
        const response = await request(app).get('/api/health');
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
    });

    it('creates a ticket for an authenticated user', async () => {
        const response = await authenticatedRequest().post('/api/tickets').send({
            title: 'Wi-Fi down',
            description: 'Cannot connect',
            employeeName: 'Test User',
            employeeEmail: 'test@example.com'
        });
        expect(response.status).toBe(201);
        expect(response.body.data.ticketNumber).toMatch(/^IT-/);
    });

    it('rejects unauthenticated access to tickets', async () => {
        const response = await request(app).get('/api/tickets');
        expect(response.status).toBe(401);
    });

    it('validates required ticket fields', async () => {
        const response = await authenticatedRequest().post('/api/tickets').send({ title: 'Missing fields' });
        expect(response.status).toBe(400);
    });

    it('lists tickets', async () => {
        await authenticatedRequest().post('/api/tickets').send({
            title: 'Wi-Fi down',
            description: 'Cannot connect',
            employeeName: 'Test User',
            employeeEmail: 'test@example.com'
        });
        const response = await authenticatedRequest().get('/api/tickets');
        expect(response.status).toBe(200);
        expect(response.body.data.total).toBe(1);
    });

    it('returns 404 for an unknown ticket', async () => {
        const response = await authenticatedRequest().get('/api/tickets/64b000000000000000000000');
        expect(response.status).toBe(404);
    });

    it('rejects invalid status', async () => {
        const created = await authenticatedRequest().post('/api/tickets').send({
            title: 'Issue',
            description: 'Details',
            employeeName: 'Test User',
            employeeEmail: 'test@example.com'
        });
        const response = await authenticatedRequest()
            .patch(`/api/tickets/${created.body.data._id}/status`)
            .send({ status: 'Unknown' });
        expect(response.status).toBe(400);
    });

    it('returns dashboard statistics', async () => {
        const response = await authenticatedRequest().get('/api/dashboard/stats');
        expect(response.status).toBe(200);
        expect(response.body.data.total).toBe(0);
    });

    it('returns technicians list', async () => {
        const response = await authenticatedRequest().get('/api/technicians');
        expect(response.status).toBe(200);
    });

    it('returns knowledge list', async () => {
        const response = await authenticatedRequest().get('/api/knowledge');
        expect(response.status).toBe(200);
    });

    it('validates AI chat input', async () => {
        const response = await authenticatedRequest().post('/api/ai/chat').send({});
        expect(response.status).toBe(400);
    });
});
