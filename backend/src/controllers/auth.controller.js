"use strict";
const { createHash, randomBytes, scrypt, timingSafeEqual } = require('crypto');
const { promisify } = require('util');
const User = require('../models/User').default;

const scryptAsync = promisify(scrypt);
const cookieName = 'it_helpdesk_session';
const day = 24 * 60 * 60 * 1000;
const signupSessionDuration = 7 * day;
const rememberedSessionDuration = 30 * day;
const standardSessionDuration = day;
const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/'
};

function publicUser(user) {
    return { id: user._id, name: user.name, email: user.email, role: user.role };
}

function tokenHash(token) {
    return createHash('sha256').update(token).digest('hex');
}

function readSessionToken(req) {
    const cookieHeader = req.headers.cookie || '';
    const cookie = cookieHeader.split(';').map(value => value.trim()).find(value => value.startsWith(`${cookieName}=`));
    return cookie ? cookie.slice(cookieName.length + 1) : '';
}

function setSessionCookie(res, token, maxAge) {
    res.cookie(cookieName, token, { ...cookieOptions, ...(maxAge ? { maxAge } : {}) });
}

function clearSessionCookie(res) {
    res.clearCookie(cookieName, cookieOptions);
}

async function hashPassword(password) {
    const salt = randomBytes(16).toString('hex');
    const derivedKey = await scryptAsync(password, salt, 64);
    return `${salt}:${derivedKey.toString('hex')}`;
}

async function passwordMatches(password, storedHash) {
    const [salt, expectedHex] = (storedHash || '').split(':');
    if (!salt || !/^[a-f0-9]{128}$/i.test(expectedHex || '')) {
        await scryptAsync(password, 'helpdesk-invalid-password-salt', 64);
        return false;
    }
    const expected = Buffer.from(expectedHex, 'hex');
    const actual = await scryptAsync(password, salt, expected.length);
    return timingSafeEqual(expected, actual);
}

function validEmail(value) {
    return typeof value === 'string'
        && value.length <= 254
        && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function newSession(duration) {
    const token = randomBytes(32).toString('hex');
    return {
        token,
        tokenHash: tokenHash(token),
        expiresAt: new Date(Date.now() + duration)
    };
}

async function signup(req, res, next) {
    try {
        const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
        const name = typeof body.name === 'string' ? body.name.trim() : '';
        const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
        const password = typeof body.password === 'string' ? body.password : '';

        if (name.length < 2 || name.length > 100) {
            return res.status(400).json({ success: false, message: 'Name must be between 2 and 100 characters.' });
        }
        if (!validEmail(email)) {
            return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
        }
        if (password.length < 8 || password.length > 128) {
            return res.status(400).json({ success: false, message: 'Password must be between 8 and 128 characters.' });
        }
        if (await User.exists({ email })) {
            return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
        }

        const session = newSession(signupSessionDuration);
        const user = new User({
            name,
            email,
            passwordHash: await hashPassword(password),
            role: 'Employee',
            sessions: [{ tokenHash: session.tokenHash, expiresAt: session.expiresAt }]
        });
        await user.save();
        setSessionCookie(res, session.token, signupSessionDuration);
        return res.status(201).json({ success: true, data: { user: publicUser(user) } });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
        }
        return next(error);
    }
}

async function login(req, res, next) {
    try {
        const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
        const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
        const password = typeof body.password === 'string' ? body.password : '';
        if (!validEmail(email) || password.length < 1 || password.length > 128) {
            return res.status(401).json({ success: false, message: 'Email or password is incorrect.' });
        }

        const user = await User.findOne({ email }).select('+passwordHash');
        const matches = user && user.passwordHash
            ? await passwordMatches(password, user.passwordHash)
            : (await scryptAsync(password, 'helpdesk-login-timing-salt', 64), false);
        if (!matches) {
            return res.status(401).json({ success: false, message: 'Email or password is incorrect.' });
        }

        const duration = body.rememberMe === true ? rememberedSessionDuration : standardSessionDuration;
        const session = newSession(duration);
        const now = new Date();
        user.sessions = user.sessions.filter(existing => existing.expiresAt > now).slice(-9);
        user.sessions.push({ tokenHash: session.tokenHash, expiresAt: session.expiresAt });
        await user.save();
        setSessionCookie(res, session.token, body.rememberMe === true ? duration : undefined);
        return res.json({ success: true, data: { user: publicUser(user) } });
    } catch (error) {
        return next(error);
    }
}

async function findSessionUser(req) {
    const token = readSessionToken(req);
    if (!/^[a-f0-9]{64}$/i.test(token)) {
        return null;
    }
    const user = await User.findOne({
        sessions: {
            $elemMatch: {
                tokenHash: tokenHash(token),
                expiresAt: { $gt: new Date() }
            }
        }
    });
    return user ? { user, hashedToken: tokenHash(token) } : null;
}

async function currentUser(req, res, next) {
    try {
        const session = await findSessionUser(req);
        if (!session) {
            clearSessionCookie(res);
            return res.status(401).json({ success: false, message: 'Please sign in to continue.' });
        }
        return res.json({ success: true, data: { user: publicUser(session.user) } });
    } catch (error) {
        return next(error);
    }
}

async function logout(req, res, next) {
    try {
        const session = await findSessionUser(req);
        if (session) {
            session.user.sessions = session.user.sessions.filter(item => item.tokenHash !== session.hashedToken);
            await session.user.save();
        }
        clearSessionCookie(res);
        return res.json({ success: true });
    } catch (error) {
        return next(error);
    }
}

async function requireAuth(req, res, next) {
    try {
        const session = await findSessionUser(req);
        if (!session) {
            clearSessionCookie(res);
            return res.status(401).json({ success: false, message: 'Please sign in to continue.' });
        }
        req.user = publicUser(session.user);
        return next();
    } catch (error) {
        return next(error);
    }
}

module.exports = { signup, login, currentUser, logout, requireAuth };
