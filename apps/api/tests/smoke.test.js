import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import app from '../src/app.js';

let server;
let base;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

function jar() {
  let cookies = [];
  return {
    header: () => cookies.join('; '),
    absorb(headers) {
      for (const entry of headers.getSetCookie?.() || []) {
        const pair = entry.split(';')[0];
        const name = pair.split('=')[0];
        cookies = cookies.filter((cookie) => !cookie.startsWith(`${name}=`));
        cookies.push(pair);
      }
    },
  };
}

async function call(path, { method = 'GET', body, cookies } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookies?.header() ? { Cookie: cookies.header() } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  cookies?.absorb(response.headers);
  const text = await response.text();
  return { status: response.status, data: text ? JSON.parse(text) : null };
}

test('health and public catalogue endpoints work', async () => {
  const health = await call('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');

  const games = await call('/api/games?limit=3');
  assert.equal(games.status, 200);
  assert.ok(games.data.items.length > 0);
  assert.ok(games.data.items[0].name);

  const news = await call('/api/news?category=community');
  assert.equal(news.status, 200);
  assert.ok(news.data.items.every((item) => item.category === 'community'));

  const events = await call('/api/events?upcoming=true');
  assert.equal(events.status, 200);
});

test('registration, authentication, authorization and favorites work end-to-end', async () => {
  const member = jar();
  const stamp = Date.now();
  const credentials = {
    username: `tester_${stamp}`,
    email: `tester_${stamp}@example.com`,
    password: 'Testpass123!',
    confirmPassword: 'Testpass123!',
    favoriteGame: 'valorant',
    interests: ['competitive'],
    event: 'valorant-championship',
  };

  const registered = await call('/api/auth/register', { method: 'POST', body: credentials, cookies: member });
  assert.equal(registered.status, 201);
  assert.equal(registered.data.user.role, 'MEMBER');

  const me = await call('/api/auth/me', { cookies: member });
  assert.equal(me.status, 200);
  assert.equal(me.data.user.email, credentials.email);

  const denied = await call('/api/games', {
    method: 'POST',
    cookies: member,
    body: { name: 'Nope', description: 'Nope', genre: 'FPS' },
  });
  assert.equal(denied.status, 403);

  const game = (await call('/api/games?limit=1')).data.items[0];
  const added = await call(`/api/favorites/${game.id}`, { method: 'POST', cookies: member });
  assert.equal(added.status, 201);
  const favorites = await call('/api/favorites', { cookies: member });
  assert.ok(favorites.data.gameIds.includes(game.id));

  const message = await call('/api/contact', {
    method: 'POST',
    body: { name: 'Test User', email: 'test@example.com', subject: 'question', message: 'Does the API work?' },
  });
  assert.equal(message.status, 201);

  const loggedOut = await call('/api/auth/logout', { method: 'POST', cookies: member });
  assert.equal(loggedOut.status, 200);
  const afterLogout = await call('/api/auth/me', { cookies: member });
  assert.equal(afterLogout.status, 401);
});

const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

test('admin login can create content and read contact messages', async () => {
  const admin = jar();
  const login = await call('/api/auth/login', {
    method: 'POST',
    cookies: admin,
    body: {
      identifier: process.env.ADMIN_EMAIL || 'admin@evodgaming.com',
      password: process.env.ADMIN_PASSWORD || 'Admin123!',
    },
  });
  assert.equal(login.status, 200, 'Seed the database before running tests');
  assert.equal(login.data.user.role, 'ADMIN');

  const created = await call('/api/games', {
    method: 'POST',
    cookies: admin,
    body: {
      name: `Smoke Test Game ${Date.now()}`,
      description: 'Created by the automated smoke test.',
      genre: 'RPG',
      slug: `smoke-game-${Date.now()}`,
      imageUrl: tinyPng,
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.game.imageUrl, tinyPng);

  const inbox = await call('/api/contact', { cookies: admin });
  assert.equal(inbox.status, 200);
  assert.ok(Array.isArray(inbox.data.messages));

  await call(`/api/games/${created.data.game.id}`, { method: 'DELETE', cookies: admin });
});
