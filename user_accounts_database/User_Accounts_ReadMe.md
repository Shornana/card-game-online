# User Accounts Backend

The account system for Card Games Online: player registration, login, logout and protected routes. It is a separate Node.js server that the website (and later the multiplayer server) talks to over HTTP.

- **Language:** TypeScript
- **Server:** Express 5
- **Database:** PostgreSQL hosted on Neon, accessed through Prisma 7
- **Validation:** Zod 4
- **Security:** bcrypt (password hashing) and JSON Web Tokens (login sessions)

## Where this came from

This backend was built by following this guide:

**[User authentication and authorization in Node.js, Express.js app, using Typescript, Prisma, Zod and JWT](https://dev.to/owo_frostyy_df9242c6be6f5/user-authentication-and-authorization-in-nodejs-expressjs-app-using-typescript-prisma-zod-and-jwt-5b8d)** by owo FROSTYY on DEV Community.

The code follows the guide's structure, but it has been changed in places. The guide was written for older versions of Prisma, Express and Zod, it was built for a business app rather than a game, and it has some security bugs. See [Differences from the guide](#differences-from-the-guide) before comparing the two.

The background research and planning for accounts, leaderboards and achievements is in [docs/specification/back-end/game_accounts.md](../docs/specification/back-end/game_accounts.md).

---

## How it works

### Logging in

1. A player **registers** or **logs in**. The server checks their details and sends back two tokens:
   - an **access token**, which lasts 15 minutes. The client keeps it and sends it with every request that needs a logged-in player, in the header `Authorization: Bearer <token>`.
   - a **refresh token**, which lasts 1 day. It is stored in a cookie called `jwt` that browser JavaScript can't read.
2. When the access token expires, the client calls **refresh**. The server checks the cookie and sends back a **new** access token and a **new** refresh token. The old refresh token stops working. If an old refresh token is ever used again, the server treats it as possibly stolen and logs that player out everywhere.
3. **Logout** clears the cookie and deletes the stored refresh token, so it can't be used again.

Passwords are never stored. Only a bcrypt hash is saved. Refresh tokens are saved only as a SHA-256 hash.

### How a request moves through the code

Every request passes through the same layers, top to bottom:

```
Request
  → app.ts                   reads JSON bodies and cookies
  → routes/                  matches the URL to a controller
  → middlewares/             checks the login token, role and request body
  → controllers/             reads the request, sends the response
  → services/                the logic: hashing, tokens, rules
  → repositories/            the only layer that talks to the database
  → Prisma → Neon database
```

If anything goes wrong at any layer, the error is passed to `middlewares/ErrorHandler.ts`. It sends back a consistent JSON response:

```json
{ "errors": ["Username is already taken"] }
```

### Roles

Each account has one role:

| Role | Who | Can do |
|---|---|---|
| `USER` | Every new player (the default) | Register, log in, refresh, log out |
| `ADMIN` | Site moderators | All of the above, plus the `/api/users` routes (list, view, create, edit and delete accounts) |

---

## Getting it running on your machine

### 1. What you need

- **Node.js 22 or newer.** It was developed on Node 26. Check your version with `node -v`.
- **Git**, and a copy of this repository on the `account_schema_jt` branch (or `main` once it has been merged).
- **The database connection string.** Ask Jake for it, and see [Step 3](#3-create-your-env-file).
- **An API testing tool**, such as [Bruno](https://www.usebruno.com/), Postman or the VS Code Thunder Client extension.

### 2. Install the packages

From the repository root:

```bash
cd user_accounts_database
npm install
```

This installs everything listed in `package.json` into `node_modules/`. Don't commit that folder; git already ignores it.

> **Version warning:** keep the versions in `package.json`. In particular, **TypeScript 7 breaks `ts-node`**, and the **`prisma` and `@prisma/client` versions must match**. If you add or upgrade a package, check that `npm run typecheck` still passes.

### 3. Create your `.env` file

The server reads its settings and secrets from a file called `.env`. That file is **never committed to git**, so you need to make your own copy:

```bash
cp .env.example .env
```

Then fill it in.

**Database URL.** Set `DATABASE_URL` to the Neon connection string:

```
DATABASE_URL="postgresql://...neon.tech/neondb?sslmode=verify-full&channel_binding=require"
```

The connection string contains the database password. Ask for it privately, for example in a direct message, and **never paste it into GitHub, issues or group chats**. If you would rather have your own separate database, create a free project at [neon.com](https://neon.com) and use its connection string instead.

**JWT secrets.** These are used to sign login tokens. Run this command once. It creates two random secrets and adds them, with the expiry settings, to the end of your `.env`, without printing the secrets on screen:

```bash
node -e "const c=require('crypto');console.log('\nACCESS_TOKEN_SECRET=\"'+c.randomBytes(64).toString('hex')+'\"\nACCESS_TOKEN_EXPIRY=\"15m\"\nREFRESH_TOKEN_SECRET=\"'+c.randomBytes(64).toString('hex')+'\"\nREFRESH_TOKEN_EXPIRY=\"1d\"')" >> .env
```

The `.env.example` file already has empty lines for these four settings. Delete those empty lines, or the file will list each setting twice.

Your finished `.env` should contain these settings:

| Setting | What it is |
|---|---|
| `DATABASE_URL` | The Neon connection string. Prisma uses it for migrations and the app uses it for queries. |
| `ACCESS_TOKEN_SECRET` | A random secret for signing access tokens |
| `ACCESS_TOKEN_EXPIRY` | How long access tokens last (`15m`) |
| `REFRESH_TOKEN_SECRET` | A random secret for signing refresh tokens. It must be different from the access secret. |
| `REFRESH_TOKEN_EXPIRY` | How long refresh tokens last (`1d`) |

If a secret is missing, the server refuses to start and prints `Missing environment variable: ...`.

### 4. Set up Prisma

```bash
npx prisma generate
npx prisma migrate deploy
```

- **`prisma generate`** builds the database client code in `src/generated/prisma/`. That folder isn't committed, so **everyone has to run this after cloning**, and again whenever `prisma/schema.prisma` changes. If you skip it, the app fails with "Cannot find module '../generated/prisma/client'".
- **`prisma migrate deploy`** creates any missing tables in the database. If you're using the shared database, the tables already exist and it will say there's nothing to apply. That's fine.

### 5. Start the server

```bash
npm run dev
```

You should see:

```
[server]: Server is running at http://localhost:3000/api
[database]: connected!
```

The server restarts by itself when you save a file in `src/`. It does **not** restart when you change `.env`, so stop it with `Ctrl + C` and start it again after editing `.env`. The port is fixed at 3000.

### 6. Check it works

Send a `POST` request to `http://localhost:3000/api/auth/register` with this JSON body:

```json
{
  "username": "your_name",
  "email": "you@example.com",
  "password": "at-least-8-characters"
}
```

You should get `201 Created` with an `accessToken`. Usernames are 3 to 20 characters long and can only contain letters, numbers and underscores. Send the details in the **JSON body**, never as URL parameters, so passwords don't end up in logs or browser history.

---

## npm scripts

Run these from `user_accounts_database/`:

| Command | What it does |
|---|---|
| `npm run dev` | Starts the server and restarts it whenever a file in `src/` changes. Use this while coding. |
| `npm run typecheck` | Checks the whole project for TypeScript errors without running it. Run this before committing. |
| `npm run build` | Compiles the TypeScript into JavaScript in `dist/` |
| `npm start` | Runs the compiled version from `dist/`. Run `npm run build` first. |

These are the Prisma commands you'll use:

| Command | What it does |
|---|---|
| `npx prisma generate` | Rebuilds the database client after cloning or after a schema change |
| `npx prisma migrate deploy` | Applies existing migrations to the database |
| `npx prisma migrate dev --name <name>` | After you change `schema.prisma`: creates a new migration and applies it. Commit the new folder in `prisma/migrations/`. |
| `npx prisma studio` | Opens a visual editor for the database in your browser |

---

## API endpoints

All routes start with `http://localhost:3000/api`.

### Auth: open to everyone

| Method | Route | Body | Response |
|---|---|---|---|
| `POST` | `/auth/register` | `{ username, email, password }` | `201` + `{ accessToken }` + refresh cookie |
| `POST` | `/auth/login` | `{ username, password }` or `{ email, password }` | `200` + `{ accessToken }` + refresh cookie |
| `POST` | `/auth/refresh` | None (uses the cookie) | `200` + new `{ accessToken }` + new refresh cookie |
| `POST` | `/auth/logout` | None (uses the cookie) | `204`, and the cookie is cleared |

### Users: admins only

Every request needs the header `Authorization: Bearer <accessToken>` from an `ADMIN` account.

| Method | Route | What it does |
|---|---|---|
| `GET` | `/users` | Lists all users |
| `GET` | `/users/:id` | Gets one user |
| `POST` | `/users` | Creates a user, and can set their role |
| `PATCH` | `/users/:id` | Edits a user |
| `DELETE` | `/users/:id` | Deletes a user |

### Common error responses

| Status | Meaning |
|---|---|
| `400` | The request body failed validation, or the login details were wrong |
| `401` | No access token was sent, or no refresh cookie |
| `403` | The token is invalid or expired, or your role isn't allowed to do this |
| `404` | The route or user doesn't exist |
| `409` | That username or email is already registered |

### Making an account an admin

New accounts are always `USER`. To promote one:

1. Run `npx prisma studio`.
2. Open the `User` table, find the account, and change `role` to `ADMIN`.
3. Save, then **log in again**. Your old access token still says `USER` until it's replaced.

---

## The database

| | |
|---|---|
| **Provider** | [Neon](https://neon.com), serverless PostgreSQL on the free plan |
| **Region** | AWS Europe West 2 (London) |
| **Neon project** | `card-games-online` |
| **Branch / database** | `production` / `neondb` |
| **Tables** | `users` |

Neon puts the database to sleep when it isn't being used, so the first request after a quiet period can take a second or two longer.

### The `users` table

Defined in [prisma/schema.prisma](prisma/schema.prisma):

| Column | Type | Notes |
|---|---|---|
| `id` | text (UUID) | Primary key, generated automatically |
| `username` | text | Unique. Stored in lowercase. |
| `email` | text | Unique. Stored in lowercase. |
| `passwordHash` | text | bcrypt hash. The real password is never stored. |
| `role` | `USER` or `ADMIN` | Defaults to `USER` |
| `refreshTokenHash` | text or null | SHA-256 hash of the current refresh token. `null` when logged out. |
| `createdAt` | timestamp | Set when the account is created |
| `updatedAt` | timestamp | Updated on every change |
| `lastLoginAt` | timestamp or null | Set on every login |

To change the database structure, edit `schema.prisma`, then run `npx prisma migrate dev --name describe_the_change`. Commit both the schema and the new migration folder, so everyone else can apply it with `npx prisma migrate deploy`.

---

## File overview

```
user_accounts_database/
├── .env                     Your secrets (not in git, you create it)
├── .env.example             Template for .env (in git)
├── .gitignore               Keeps .env, node_modules, dist and generated code out of git
├── package.json             Packages and npm scripts
├── package-lock.json        Exact package versions (in git, don't edit by hand)
├── tsconfig.json            TypeScript settings
├── prisma7.config.ts        Tells Prisma where the schema, migrations and database URL are
├── prisma/
│   ├── schema.prisma        The database structure (the User model and Role enum)
│   └── migrations/          SQL history of every change to the database structure
└── src/
    ├── app.ts               Entry point: starts Express, adds middleware and routes, connects to the database
    ├── generated/prisma/    Database client made by `npx prisma generate` (not in git, never edit)
    ├── config/
    │   ├── db.ts            Creates the Prisma database connection
    │   └── permissions.ts   Which roles can read, create, update and delete
    ├── routes/
    │   ├── AppRoutes.ts     Main router: /auth is public, /users is admin-only
    │   ├── AuthRoutes.ts    /register, /login, /refresh, /logout
    │   └── UserRoutes.ts    User routes (list, view, create, edit, delete)
    ├── middlewares/
    │   ├── Auth.ts             verifyToken, verifyRoles, verifyPermissions
    │   ├── ValidateRequest.ts  Checks and cleans request bodies using the Zod schemas
    │   └── ErrorHandler.ts     Turns every error into a JSON response
    ├── controllers/
    │   ├── AuthController.ts   Handles auth requests and sets or clears the refresh cookie
    │   └── UserController.ts   Handles the /users requests
    ├── services/
    │   ├── AuthService.ts      Register, login, refresh (with rotation) and logout logic
    │   ├── UserService.ts      User logic: password hashing, lookups, saving token hashes
    │   └── JwtService.ts       Creates and checks access and refresh tokens
    ├── repositories/
    │   └── UserRepository.ts   The only file that queries the users table
    ├── validations/
    │   └── UserValidations.ts  Zod rules for usernames, emails, passwords and login
    └── utils/
        └── HttpExceptions.ts   Error classes that carry an HTTP status code
```

Git also ignores `.agents/`, `.claude/`, `.windsurf/` and `skills-lock.json`. These are notes for AI coding assistants that `prisma init` added. The app doesn't use them.

---

## Differences from the guide

If you're comparing this code with the guide, these are the deliberate changes.

| Area | Guide | This project | Why |
|---|---|---|---|
| Prisma | Prisma 5/6, `@prisma/client`, URL in the schema | Prisma 7: generated client in `src/generated/prisma`, `prisma7.config.ts`, `@prisma/adapter-pg` | Prisma 7 changed how it is set up |
| TypeScript | Latest | TypeScript 6 | TypeScript 7 doesn't work with `ts-node` |
| User fields | `fname`, `lname`, `phone`, `password`, `roles[]` | `username`, `email`, `passwordHash`, one `role` | Built for a game, not a business app |
| Roles | `USER`, `MANAGER`, `ADMIN` | `USER`, `ADMIN` | A game has no managers |
| Login | By phone or email | By username or email, and one must be sent | Fixes the guide's bug where a login with neither field could match a random user |
| Validation | Checks the body, then discards the cleaned result | Replaces the body with the cleaned result | Otherwise lowercasing and the removal of unknown fields never take effect |
| Refresh tokens | Stored as plain text and never changed | Stored as a SHA-256 hash, replaced on every refresh, with reuse detection | A leaked database can't be used to log in, and stolen tokens stop working |
| Token contents | Email and roles | User id, username and role | The id never changes, and the username is useful in game rooms |
| Cookie | `SameSite=None` | `SameSite=Lax`, only sent to `/api/auth` | Browsers drop `SameSite=None` cookies on plain `http://localhost` |
| Access token expiry | 60 seconds | 15 minutes | 60 seconds is only for demonstrations |
| Duplicate accounts | Generic `400 Bad Request` | `409` with a clear message | Players can see what went wrong |
| Missing secrets | The server starts, then fails at the first login | The server refuses to start and names the missing setting | Problems show up immediately |

---

## Known issues and next steps

These are already known and planned:

- **User responses include `passwordHash` and `refreshTokenHash`.** Only admins can reach those routes, but these fields should never be sent. This is the next fix.
- **No rate limiting** on login and register, so password guessing isn't blocked yet. The plan is to add `express-rate-limit`.
- **No security headers.** The plan is to add `helmet`.
- **The server starts even when the database is down.** It should stop with a clear error instead.
- **Leaderboards and achievements** (`Score`, `Achievement` and `UserAchievement` tables) are planned in `docs/specification/back-end/game_accounts.md`. Their `userId` columns will need to be text to match the user `id`.
- **Not yet connected to the website.** The `client/` login page will call these routes.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `Cannot find module '../generated/prisma/client'` | Run `npx prisma generate` |
| `Missing environment variable: ...` | Add the missing setting to `.env`, then restart the server |
| `EADDRINUSE: address already in use :::3000` | Another program is using port 3000, probably an old server. Stop it with `Ctrl + C` in its terminal. |
| `[database]: connection error` | Check that `DATABASE_URL` in `.env` is correct and in quotes |
| A `SECURITY WARNING` about SSL modes | Change `sslmode=require` to `sslmode=verify-full` in `DATABASE_URL` |
| `/auth/refresh` returns `401` | The refresh cookie wasn't sent. Log in again first, using the same tool. |
| `/users` returns `403` | Your account isn't an admin. See [Making an account an admin](#making-an-account-an-admin). |
| `npm run typecheck` errors after an upgrade | Check you're still on TypeScript 6, and that `prisma` and `@prisma/client` are the same version |
