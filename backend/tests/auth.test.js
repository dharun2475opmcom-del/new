"use strict";
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../src/app').default;
const User = require('../src/models/User').default;
const { connectDatabase } = require('../src/config/database');

let mongo;

async function signup(overrides = {}) {
    return request(app).post('/api/auth/signup').send({
        name: 'Taylor Example',
        email: 'taylor@example.com',
        password: 'a-secure-password',
        ...overrides
    });
}

beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await connectDatabase(mongo.getUri());
});

afterEach(async () => {
    for (const collection of Object.values(mongoose.connection.collections)) {
        await collection.deleteMany({});
    }
});

afterAll(async () => {
    await mongoose.disconnect();
    await mongo.stop();
});

describe('account authentication', () => {
    it('creates an employee account, hashes its password, and starts a session', async () => {
        const response = await signup({ email: 'Taylor@Example.com', role: 'Admin' });
        const storedUser = await User.findOne({ email: 'taylor@example.com' }).select('+passwordHash');

        expect(response.status).toBe(201);
        expect(response.body.data.user).toMatchObject({
            name: 'Taylor Example',
            email: 'taylor@example.com',
            role: 'Employee'
        });
        expect(response.body.data.user.passwordHash).toBeUndefined();
        expect(storedUser.passwordHash).not.toBe('a-secure-password');
        expect(response.headers['set-cookie'][0]).toMatch(/HttpOnly/i);
        expect(response.headers['set-cookie'][0]).toMatch(/SameSite=Lax/i);
    });

    it('rejects duplicate accounts and invalid sign-up details', async () => {
        await signup();
        const duplicate = await signup({ name: 'Another Person' });
        const invalid = await signup({ email: 'not-an-email', password: 'short' });

        expect(duplicate.status).toBe(409);
        expect(invalid.status).toBe(400);
    });

    it('does not expose public administrator registration', async () => {
        const response = await request(app).post('/api/auth/signup-admin').send({
            name: 'Admin Example',
            email: 'admin@example.com',
            password: 'a-secure-password'
        });

        expect(response.status).toBe(401);
    });

    it('signs in and returns the active account from the session', async () => {
        await signup();
        const login = await request(app).post('/api/auth/login').send({
            email: 'TAYLOR@example.com',
            password: 'a-secure-password',
            rememberMe: true
        });
        const cookie = login.headers['set-cookie'][0].split(';')[0];
        const current = await request(app).get('/api/auth/me').set('Cookie', cookie);
        const tickets = await request(app).get('/api/tickets').set('Cookie', cookie);

        expect(login.status).toBe(200);
        expect(login.headers['set-cookie'][0]).toMatch(/Max-Age=/i);
        expect(current.body.data.user.email).toBe('taylor@example.com');
        expect(tickets.status).toBe(200);
    });

    it('rejects invalid credentials without disclosing whether the email exists', async () => {
        await signup();
        const wrongPassword = await request(app).post('/api/auth/login').send({
            email: 'taylor@example.com',
            password: 'wrong-password'
        });
        const unknownEmail = await request(app).post('/api/auth/login').send({
            email: 'unknown@example.com',
            password: 'wrong-password'
        });

        expect(wrongPassword.status).toBe(401);
        expect(unknownEmail.status).toBe(401);
        expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
    });

    it('ends the session and blocks dashboard API access after sign-out', async () => {
        const created = await signup();
        const cookie = created.headers['set-cookie'][0].split(';')[0];
        const logout = await request(app).post('/api/auth/logout').set('Cookie', cookie);
        const current = await request(app).get('/api/auth/me').set('Cookie', cookie);
        const tickets = await request(app).get('/api/tickets').set('Cookie', cookie);

        expect(logout.status).toBe(200);
        expect(current.status).toBe(401);
        expect(tickets.status).toBe(401);
    });
});
