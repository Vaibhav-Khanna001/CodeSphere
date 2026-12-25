process.env.MONGO_URI = 'unused';
process.env.JWT_SECRET = 'test-secret';
process.env.RUN_TOKEN = 'unused';
process.env.GEMINI_API_KEY = 'test-key';

const test = require('node:test');
const assert = require('node:assert/strict');
const axios = require('axios');
const express = require('express');
const jwt = require('jsonwebtoken');
const Problem = require('../models/Problem');
const TestCase = require('../models/TestCase');

const cases = [
    { input: 'SAMPLE_IN', expectedOutput: 'SAMPLE_OUT', isSample: true },
    { input: 'HIDDEN_IN', expectedOutput: 'HIDDEN_OUT', isSample: false },
];
Problem.findById = async () => ({ name: 'Sum', statement: 'Add them', solutionCode: { py: 'REFERENCE_SOLUTION' } });
TestCase.find = async (query) => cases.filter((tc) => !('isSample' in query) || tc.isSample === query.isSample);

const reply = (text) => async () => ({ data: { candidates: [{ content: { parts: [{ text }] } }] } });
const good = reply('{"cause":"c","hint":"h"}');

let server;
test.before(async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/hint', require('../routes/hint'));
    await new Promise((resolve) => { server = app.listen(0, resolve); });
});
test.after(() => server.close());

const ask = async (user, body = {}) => {
    const res = await fetch(`http://localhost:${server.address().port}/api/hint`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(user && { 'x-auth-token': jwt.sign({ user: { id: user } }, 'test-secret') }),
        },
        body: JSON.stringify({ language: 'py', code: 'print(1)', result: 'Wrong Answer', problemId: 'a'.repeat(24), ...body }),
    });
    return { status: res.status, body: await res.json() };
};

test('returns the cause and hint without sending hidden tests or the solution', async () => {
    let sent;
    axios.post = async (url, body) => { sent = JSON.stringify(body); return good(); };
    assert.deepEqual(await ask('u1'), { status: 200, body: { cause: 'c', hint: 'h' } });
    assert.match(sent, /SAMPLE_IN/);
    assert.doesNotMatch(sent, /HIDDEN_|REFERENCE_SOLUTION/);
});

test('rejects anonymous and invalid requests', async () => {
    axios.post = good;
    assert.equal((await ask(null)).status, 401);
    assert.equal((await ask('u2', { language: 'rust' })).status, 400);
    assert.equal((await ask('u2', { problemId: 'nope' })).status, 400);
    assert.equal((await ask('u2', { code: 'x'.repeat(20001) })).status, 400);
});

test('provider failures become 502, never a 401 that signs the user out', async () => {
    axios.post = async () => { throw Object.assign(new Error('denied'), { response: { status: 401 } }); };
    assert.equal((await ask('u3')).status, 502);
    axios.post = reply('not json');
    assert.equal((await ask('u3')).status, 502);
});

test('limits each user separately, and failures do not count', async () => {
    axios.post = async () => { throw new Error('down'); };
    await ask('u4');
    axios.post = good;
    const statuses = await Promise.all(Array.from({ length: 12 }, async () => (await ask('u4')).status));
    assert.equal(statuses.filter((status) => status === 200).length, 10);
    assert.equal(statuses.filter((status) => status === 429).length, 2);
    assert.equal((await ask('u5')).status, 200);
});

test('overlapping failures are all refunded', async () => {
    axios.post = async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
        throw new Error('down');
    };
    await Promise.all(Array.from({ length: 10 }, () => ask('u6')));
    axios.post = good;
    const statuses = await Promise.all(Array.from({ length: 10 }, async () => (await ask('u6')).status));
    assert.ok(statuses.every((status) => status === 200), statuses.join());
});
