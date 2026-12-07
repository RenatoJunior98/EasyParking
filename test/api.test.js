// API tests with the database mocked out, so they run without MySQL.
process.env.GATE_API_KEY = 'test-gate-key';

jest.mock('../src/db', () => ({ query: jest.fn(), transaction: jest.fn() }));

const request = require('supertest');
const db = require('../src/db');
const { createApp } = require('../src/app');

// bcrypt hash of "demo1234" (same as db/02-seed.sql)
const DEMO_HASH = '$2a$12$jzMlWbnA7Ms56ryf9C44euisWszMWvNoK.2oO9gF419zNn5sqjSYe';
const DEMO_USER = { UserID: 7, Nome: 'Conta Demo', PasswordHash: DEMO_HASH };

let app;
beforeEach(() => {
  db.query.mockReset();
  app = createApp();
});

/** Logs in as the demo user and returns a supertest agent that keeps the session cookie. */
async function loggedInAgent() {
  const agent = request.agent(app);
  db.query.mockResolvedValueOnce([DEMO_USER]);
  await agent.post('/api/auth/login').send({ username: 'demo', password: 'demo1234' }).expect(200);
  return agent;
}

describe('authentication', () => {
  test('rejects an unknown user with a generic message', async () => {
    db.query.mockResolvedValueOnce([]);
    const res = await request(app).post('/api/auth/login').send({ username: 'nobody', password: 'whatever1' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid username or password');
  });

  test('rejects a wrong password with the same message', async () => {
    db.query.mockResolvedValueOnce([DEMO_USER]);
    const res = await request(app).post('/api/auth/login').send({ username: 'demo', password: 'wrong-pass' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid username or password');
  });

  test('SQL injection payload is passed as a bound parameter, not concatenated', async () => {
    db.query.mockResolvedValueOnce([]);
    const payload = `" OR "1"="1`;
    const res = await request(app).post('/api/auth/login').send({ username: payload, password: payload });
    expect(res.status).toBe(401);
    const [sql, params] = db.query.mock.calls[0];
    expect(sql).not.toContain(payload);
    expect(params).toEqual([payload]);
  });

  test('successful login sets an httpOnly session cookie and /me returns the user', async () => {
    const agent = request.agent(app);
    db.query.mockResolvedValueOnce([DEMO_USER]);
    const res = await agent.post('/api/auth/login').send({ username: 'demo', password: 'demo1234' });
    expect(res.status).toBe(200);
    const cookie = res.headers['set-cookie'].join(';');
    expect(cookie).toMatch(/ep\.sid=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body).toEqual({ nome: 'Conta Demo' });
  });

  test('logout ends the session', async () => {
    const agent = await loggedInAgent();
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  test('register stores a bcrypt hash, never the plain password', async () => {
    db.query.mockResolvedValueOnce({ insertId: 1 });
    const res = await request(app)
      .post('/api/auth/register')
      .send({ nome: 'Ana', username: 'ana', password: 'correct-horse' });
    expect(res.status).toBe(201);
    const [, params] = db.query.mock.calls[0];
    expect(params[1]).toMatch(/^\$2[aby]\$12\$/);
    expect(params).not.toContain('correct-horse');
  });

  test('register returns 409 for a taken username', async () => {
    db.query.mockRejectedValueOnce(Object.assign(new Error('dup'), { code: 'ER_DUP_ENTRY' }));
    const res = await request(app).post('/api/auth/register').send({ nome: 'Ana', username: 'ana', password: 'correct-horse' });
    expect(res.status).toBe(409);
  });

  test('register rejects short passwords', async () => {
    const res = await request(app).post('/api/auth/register').send({ nome: 'Ana', username: 'ana', password: 'short' });
    expect(res.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });
});

describe('authorisation on reservations', () => {
  test('requires login', async () => {
    await request(app).get('/api/reservas').expect(401);
    await request(app).post('/api/reservas').send({ parqueID: 1, diaReserva: '2030-01-01' }).expect(401);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('lists only the logged-in user’s reservations (user ID from the session)', async () => {
    const agent = await loggedInAgent();
    db.query.mockResolvedValueOnce([]);
    await agent.get('/api/reservas').expect(200);
    const [sql, params] = db.query.mock.calls[1];
    expect(sql).toMatch(/WHERE r\.User_ID = \?/);
    expect(params).toEqual([DEMO_USER.UserID]);
  });

  test('cannot mark another user’s notification as seen', async () => {
    const agent = await loggedInAgent();
    db.query.mockResolvedValueOnce({ affectedRows: 0 }); // reservation 99 belongs to someone else
    await agent.put('/api/reservas/99/notificacao').expect(404);
    const [sql, params] = db.query.mock.calls[1];
    expect(sql).toMatch(/AND User_ID = \?/);
    expect(params).toEqual([99, DEMO_USER.UserID]);
  });

  test('rejects invalid reservation dates', async () => {
    const agent = await loggedInAgent();
    await agent.post('/api/reservas').send({ parqueID: 1, diaReserva: '2030-02-30' }).expect(400);
    await agent.post('/api/reservas').send({ parqueID: 1, diaReserva: 'tomorrow' }).expect(400);
  });
});

describe('gate check-in (service API key)', () => {
  test('rejects a missing or wrong key', async () => {
    await request(app).post('/api/gate/checkin').send({ codigo: 'ABC', parqueID: 1 }).expect(401);
    await request(app)
      .post('/api/gate/checkin')
      .set('x-gate-key', 'nope')
      .send({ codigo: 'ABC', parqueID: 1 })
      .expect(401);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('a code can only be consumed once', async () => {
    db.query.mockResolvedValueOnce({ affectedRows: 1 }).mockResolvedValueOnce({ affectedRows: 0 });
    const send = () =>
      request(app).post('/api/gate/checkin').set('x-gate-key', 'test-gate-key').send({ codigo: 'b9fd4lue2', parqueID: 3 });
    await send().expect(200);
    await send().expect(404);
    expect(db.query.mock.calls[0][1].slice(0, 3)).toEqual([4, 'B9FD4LUE2', 3]);
  });
});

describe('robustness', () => {
  test('database errors return a generic 500 without internal details', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    db.query.mockRejectedValueOnce(new Error("ER_NO_SUCH_TABLE: Table 'easyparking.Parque' doesn't exist"));
    const res = await request(app).get('/api/parques');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
  });

  test('car-park search uses a bound parameter', async () => {
    db.query.mockResolvedValueOnce([]);
    await request(app).get('/api/parques').query({ nome: "x' UNION SELECT * FROM User --" }).expect(200);
    expect(db.query.mock.calls[0][1]).toEqual(["x' UNION SELECT * FROM User --", "x' UNION SELECT * FROM User --"]);
  });

  test('unknown API routes return 404 JSON', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Not found');
  });
});
