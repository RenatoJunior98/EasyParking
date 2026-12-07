# EasyParking

Web app for finding and reserving parking spaces in Lisbon's public car parks (EMEL): browse car parks on a map, see live availability and prices, get driving directions, book a space for a future day, receive a reservation code, and leave reviews.

**Stack:** Node.js · Express 5 · MySQL 8 · Leaflet / OpenStreetMap · GraphHopper routing · Docker Compose · Jest + Supertest · GitHub Actions

> **Origin:** two-person university project (Software Engineering, Universidade Europeia, 2020–21) by **Renato Júnior** and **Ricardo Cruz**. In 2026 Renato revisited it and hardened its authentication, authorisation and data handling. See [Security hardening](#security-hardening-2026). The UI is in Portuguese.

![Car-park map and availability list](docs/screenshots/map.png)

![Project poster](docs/poster.png)

## Features

- Map of all car parks with search by name; colour-coded list by availability
- Car-park page: address, type, total / free / accessible spaces, daily price, reviews and average rating
- Directions from any point on the map to the car park (GraphHopper, optional)
- Accounts: register, log in, log out
- Reservations for a future day, with a unique code that the car-park gate validates once
- Reservation lifecycle handled by a server job: *Em espera* (pending) → *Ativa* (today, space held) → *Utilizada* (used) or *Cancelada* (no-show, space released)
- Notifications for pending and active reservations

## Run it locally

**With Docker** (MySQL is created and seeded automatically):

```bash
cp .env.example .env        # then set DB_PASSWORD and SESSION_SECRET
docker compose up --build
```

Open http://localhost:4000 and log in as **demo / demo1234**. All seeded accounts use that password.

**Without Docker:** create a MySQL 8 database, run `db/01-schema.sql` then `db/02-seed.sql`, fill in `.env`, then:

```bash
npm install
npm start
```

**Tests:** `npm test` runs 23 tests against a mocked database, so MySQL isn't needed.

## Architecture

```
public/          static frontend (HTML, CSS, vanilla JS, Leaflet)
src/
  app.js         Express app: helmet, JSON body limit, session cookie, routes, error handler
  server.js      starts the HTTP server and the hourly reservation-state job
  config.js      configuration from environment variables
  db.js          mysql2 pool: parameterised queries and transactions
  routes/        auth, parques, reservas, reviews, gate
  middleware/    requireLogin, requireGateKey, central error handling
  jobs/          reservation lifecycle (transactional)
db/              schema and seed data
test/            Jest + Supertest
```

### API

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | none | Create account (bcrypt-hashed password) |
| POST | `/api/auth/login` | none (rate-limited) | Start a session |
| POST | `/api/auth/logout` | session | End the session |
| GET | `/api/auth/me` | session | Current user |
| GET | `/api/parques?nome=` | none | List / search car parks |
| GET | `/api/parques/:id` | none | Car-park details |
| GET | `/api/parques/:id/reviews` | none | Reviews and average rating |
| PUT | `/api/parques/:id/lugares` | session | Simulated entry/exit sensor (`{"delta": 1 \| -1}`) |
| GET | `/api/reservas` | session | The user's own reservations |
| GET | `/api/reservas/notificacoes` | session | The user's unread notifications |
| POST | `/api/reservas` | session | New reservation (`{parqueID, diaReserva}`) |
| PUT | `/api/reservas/:id/notificacao` | session (owner only) | Mark a notification as read |
| POST | `/api/reviews` | session | Add a review |
| POST | `/api/gate/checkin` | `x-gate-key` header | Validate and consume a reservation code |

## Security hardening (2026)

The 2021 version worked as a prototype but had the kinds of flaws that are common in student projects. This table lists what changed:

| Issue in the original | Fix |
|---|---|
| **SQL injection** in login and reservation-code checks (user input concatenated into SQL) | Parameterised queries everywhere (`mysql2` prepared statements); tests check that injection payloads arrive only as bound parameters |
| **Plaintext passwords** in the database | bcrypt (cost 12), 8–72 character policy |
| **Password in the URL** (`GET /LoginDados?username=…&pass=…`), which leaked into logs and browser history | `POST /api/auth/login` with a JSON body |
| **No server-side identity**: the browser stored `userID` in sessionStorage and sent it to the API | Server-side sessions: httpOnly, SameSite=Lax cookie, Secure in production; session ID regenerated on login (prevents session fixation) |
| **IDOR**: `/reservasUser/:userID` returned any user's reservations; reviews and bookings trusted a client-sent user ID | The user ID always comes from the session; ownership is checked in SQL (`… AND User_ID = ?`) |
| **Login brute force and user enumeration** | Rate limit on login/register; one error message for both cases; constant-time comparison against a dummy hash when the user doesn't exist |
| **Stored XSS**: names, comments and codes inserted with `innerHTML` | All dynamic values are escaped (`escapeHtml`), and map popups are built with DOM APIs |
| **Hardcoded secrets**: DB credentials, Mapbox token and GraphHopper key in source | Configuration from environment variables (`.env`, gitignored); the old keys were removed and are being revoked; OpenStreetMap tiles need no key |
| **Unauthenticated job trigger**: any visitor's browser ran the daily reservation update via `PUT /newState` | Server-side scheduled job, run in a DB transaction; it now also releases spaces held by no-shows |
| **Gate endpoint open to anyone** | Service-to-service API key (`x-gate-key`, constant-time check); the code is validated and consumed in one atomic `UPDATE`, so it can't be used twice |
| **Server crashes**: some handlers returned `undefined` or `null` and crashed the route | Central error handler; database errors become a generic 500 with no internal details |
| Reservation codes used `Math.random`, and the uniqueness check never worked (`codigos[0] > 0` compared an object with a number) | `crypto.randomInt` with an unambiguous alphabet; DB `UNIQUE` index plus retry |
| Race conditions when updating free spaces | Single conditional `UPDATE … WHERE LugaresDisponiveis + ? BETWEEN 0 AND LugaresTotal` and a DB `CHECK` constraint |
| Outdated dependencies (Express 4.16, mysql 2.18) | Express 5, mysql2 3, helmet; `npm audit` runs in CI |

### Known limitations

- **No Content-Security-Policy yet:** the pages still use inline event handlers, which a CSP would block. Moving them to `addEventListener` is the next step.
- **Session store:** sessions are kept in memory, which is fine for one instance. Multiple instances would need a shared store (Redis or MySQL).
- **Overbooking:** nothing caps how many reservations a car park can take for one day.
- **Single role:** there are no admin roles. The entry/exit sensor is simulated by any logged-in user.

## Documentation

`docs/project-report-pt.pdf`: the original project report (Portuguese), covering requirements, mockups, the ER diagram and usability tests.
