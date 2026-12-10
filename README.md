# Sorrel CRM

Sorrel CRM is a small CRM for the Sorrel sales team. It has a pipeline board, deals with an
activity timeline, and a few reports. The code is TypeScript in two npm workspaces: `server` is an
Express API on SQLite, and `web` is a React app.

Here for a screening? Your task is in [TASK.md](TASK.md).

## Requirements

- Node.js 22.13 or newer, from an even-numbered release line: 22, 24 or 26. `.nvmrc` points at
  Node 22.
- Nothing else. The database is SQLite through Node's built-in `node:sqlite` module, so there is
  no native build step, no container and no external service.

## Quick start

```sh
npm install
npm run dev
```

Then open http://127.0.0.1:4310 in a browser.

`npm run dev` starts two processes and prefixes their output with `[api]` and `[web]`:

- The API on http://127.0.0.1:4311. It restarts when a server file or a migration changes.
- The web app on http://127.0.0.1:4310. Vite serves it and proxies `/api` to the API.

On the first start the API creates the database and loads the demo data.

### Without installing anything: GitHub Codespaces

You can also run the project in your browser, on a virtual machine from GitHub. On the
repository page click **Code**, then **Codespaces**, then **Create codespace on main**. The
codespace comes with Node 22 and runs `npm install` for you. When it is ready, run
`npm run dev` in its terminal and click **Open in Browser** in the notification that appears.
If you miss it, open the **Ports** tab next to the terminal and click the globe icon of port
4310. You need a GitHub account; personal accounts get some free Codespaces usage every
month.

## Scripts

Run them from the repository root.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the API and the web app together. If the web app fails, the API is stopped too. If the API fails, the web app keeps running: check the `[api]` output. |
| `npm test` | Runs the Vitest tests of both workspaces once. |
| `npm run typecheck` | Runs `tsc --noEmit` in both workspaces. |
| `npm run db:reset` | Drops every table and view and rebuilds the database from the migrations, demo data included. |
| `npm run format` | Formats the code with Prettier. `npm run format:check` checks without writing. |

`dev`, `test` and `typecheck` also run in one workspace: add `--workspace server` or
`--workspace web`, for example `npm run test --workspace server`.

## Project layout

```
sorrel-crm/
├── .devcontainer/          GitHub Codespaces setup
├── package.json            npm workspaces and the root scripts
├── scripts/                check-node.mjs
├── server/
│   ├── src/
│   │   ├── index.ts        entry: open the database, run migrations, listen
│   │   ├── app.ts          createApp({ db, now })
│   │   ├── config.ts       API port and database path
│   │   ├── validation.ts   zod schemas for request input
│   │   ├── types.ts        API response types
│   │   ├── db/             connection, migration runner, reset, migrations/*.sql
│   │   ├── queries/        raw SQL, one module per area
│   │   └── routes/         Express routers
│   └── test/               API tests on an in-memory database
└── web/
    ├── vite.config.ts      dev server port and the /api proxy
    └── src/
        ├── api.ts          fetch wrapper and one typed function per endpoint
        ├── types.ts        API types; the response types mirror server/src/types.ts
        ├── queryKeys.ts    TanStack Query keys
        ├── hooks.ts        query and mutation hooks
        ├── format.ts       money and date formatting
        ├── pages/          one component per page
        └── components/     shared components
```

## How it works

- **No authentication.** There is no login and no permission check. The "Signed in as" menu in
  the top bar picks a user, and the web app sends that user's id in the `X-User-Id` header. The
  API uses it for one thing: the author of a new activity. Without a known user id it uses the
  user with the lowest id. The API listens on `127.0.0.1` only.
- **Database file.** All data is in one SQLite file, `server/data/sorrel.db`. The API creates it
  on first start. Git ignores the folder. Set `SORREL_DB_PATH` to an absolute path to use a
  different file.
- **Migrations.** The schema and the demo data are numbered `.sql` files in
  `server/src/db/migrations`. Every time the API starts, it applies the files that are not yet
  recorded in the `schema_migrations` table, in file-name order, each in its own transaction.
  A file that is empty or has only comments is skipped until it has SQL in it. While
  `npm run dev` is running, saving a migration file restarts the API, so a new migration is
  applied as soon as you save it.
- **Demo data.** `002_demo_data.sql` adds 4 users, 6 stages, 28 companies, 28 contacts, 28 deals
  and 32 activities. Its dates are fixed: it shows the pipeline as of early December 2026.
- **Reset.** `npm run db:reset` drops every table and view and applies all migrations again. You
  get the demo data back and lose your own changes. The file itself is not deleted, so this also
  works while `npm run dev` is running.

## Conventions

- **Money** is integer cents: `amount_cents` in the database, `amountCents` in the API. No
  floats. In the web app, `formatMoney` and `dollarsToCents` in `web/src/format.ts` convert
  between cents and dollars.
- **Timestamps** are UTC ISO strings in the exact format of `Date.prototype.toISOString()`, for
  example `2026-11-24T15:20:00.000Z`. CHECK constraints in the schema enforce the shape. The
  server creates them with `now().toISOString()`, where `now` is the clock passed to
  `createApp`. SQL never asks the database for the current time. Dates without a time, such as
  the expected close date, are `YYYY-MM-DD` strings.
- **Dates in the UI** are absolute and in UTC, for example `27 Nov 2026`, whatever the time zone
  of the browser. Use `formatDate` from `web/src/format.ts`.
- **Migrations** are append-only. To change the schema or the data, add a file with the next
  number, for example `003_<name>.sql`. Do not edit a migration that has been applied: it does
  not run again. The exception is a migration you are still writing: after an edit,
  `npm run db:reset` rebuilds the database with the file as it is now.
- **Queries** live in `server/src/queries`, one module per area. They hold the raw SQL and map
  snake_case rows to the camelCase objects of the API.
- **Routes** live in `server/src/routes`. They handle HTTP, validate input with the zod schemas
  in `server/src/validation.ts`, and call the query modules.
- **Hooks** live in `web/src/hooks.ts`. Every `useQuery` and `useMutation` call is there.
- **Query keys** live in `web/src/queryKeys.ts` and nowhere else.

## Troubleshooting

**Port already in use.** The API uses port 4311 and the web app uses 4310. Neither falls back to
another port. Stop the process that holds the port, or choose other ports with `SORREL_API_PORT`
and `SORREL_WEB_PORT`. The `/api` proxy follows `SORREL_API_PORT`.

```
# macOS and Linux
SORREL_API_PORT=4411 SORREL_WEB_PORT=4410 npm run dev

# Windows PowerShell
$env:SORREL_API_PORT = "4411"; $env:SORREL_WEB_PORT = "4410"; npm run dev

# Windows Command Prompt
set SORREL_API_PORT=4411&& set SORREL_WEB_PORT=4410&& npm run dev
```

If only the API port is taken, `npm run dev` does not stop: the `[api]` output says
`Port 4311 is already in use`, and the web app sends its requests to the program that holds the
port. Stop `npm run dev`, free the port or choose another one, and start it again.

Only one `npm run dev` can run in a checkout at a time, whatever the ports: Vite does not start a
second dev server for the same project. Stop the earlier one first.

**`#`, `%` or `?` in the folder path.** Vite, Vitest and tsx fail when the path to the repository
contains one of these characters: the tests are not found, or the tools do not start. Move the
repository to a folder without them. Spaces and non-English letters are fine.

**Node too old.** `npm install`, `npm run dev`, `npm test` and `npm run typecheck` check the Node
version. On an old one they fail with a message that starts with
`Sorrel CRM needs Node.js 22.13 or newer`. Install the current LTS release of Node.js and run the
command again.

**SQLite warning on Node 22.** Node 22 still marks `node:sqlite` as experimental and can print
`ExperimentalWarning: SQLite is an experimental feature and might change at any time`.
It is harmless. The dev server, the tests and the reset script run with
`--disable-warning=ExperimentalWarning`, which hides it.

Private repository. Please do not publish it.
