import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

// A stand-in for Supabase's REST API, so no real project or key is needed.
let reply = { status: 200, body: [] };
const queries = [];
const fakeSupabase = http.createServer((req, res) => {
  queries.push(`${req.method} ${req.url}`);
  res.writeHead(reply.status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(reply.body));
});

const listen = (server) =>
  new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
const urlOf = (server) => `http://127.0.0.1:${server.address().port}`;

let api;

before(async () => {
  await listen(fakeSupabase);
  // Must be set before the app is imported: the client is built at import time.
  process.env.SUPABASE_URL = urlOf(fakeSupabase);
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-key';
  const { createApp } = await import('../app.js');
  api = await listen(http.createServer(createApp()));
});

after(() => {
  api?.close();
  fakeSupabase.close();
});

test('returns 200 after querying the database', async () => {
  reply = { status: 200, body: [{ id: 'secret-user-id' }] };
  queries.length = 0;

  const res = await fetch(`${urlOf(api)}/api/health/db`);

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok' });
  assert.deepEqual(queries, ['GET /rest/v1/users?select=id&limit=1']);
});

test('returns 503 without leaking details when the query fails', async (t) => {
  t.mock.method(console, 'error', () => {});
  reply = { status: 401, body: { message: 'Invalid API key' } };

  const res = await fetch(`${urlOf(api)}/api/health/db`);

  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { status: 'error' });
});

test('plain health check does not touch the database', async () => {
  queries.length = 0;

  const res = await fetch(`${urlOf(api)}/api/health`);

  assert.equal(res.status, 200);
  assert.deepEqual(queries, []);
});
