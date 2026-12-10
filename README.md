## Architecture reference

General ecosystem architecture reference for where this project belongs:

![Ecosystem architecture diagram](docs/fb85ba63-e0f7-4047-8216-8dc9ac93651b.svg)

## App configuration

The production app runtime does not require custom environment variables.
(CI/E2E may still set `VITE_*`/`E2E_*` variables.)

The auth login URL and fixed CCC API URLs are defined in `src/app.config.ts`.
Execution API URLs are still selected at runtime from the Playwright runtime catalog and persisted in the page URL.

## Execution deep links

`/create` preloads the execution wizard from query params, so an execution can be launched from a single link:

```
/create?key=<base64 token>&runtime=<id>&app=<name>&targetUrl=<api url>&client=<id>&clinic=<id>&project=<name>&bot=<id>&execution=<id>&workers=2&retries=1&execute=true
```

- `key`: base64 auth token. It is saved, removed from the URL, and the page reloads on the same path and query.
- `runtime`, `app`, `targetUrl`: execution target. Without them the dashboard asks for one.
- `client`, `clinic`, `project`, `bot`, `execution`: IDs (project by name) resolved through the CCC API. Bot credentials are never read from the URL, the password is decrypted through the API.
- `workers`, `retries`, `scheduledAt` (`YYYY-MM-DDTHH:mm`): optional configuration.
- `execute`: optional boolean (`true` or `false`). When `true` and all selections are valid, the execution is submitted automatically without clicking the submit button and navigates to the execution detail page.
- With every selection present and `execute` omitted or `false`, the wizard opens on the review step, ready to submit. Otherwise it opens on the first step with what resolved.

## Docker

Build and start the production-like container with Docker Compose:

```bash
docker compose up --build
```

The app will be available at `http://localhost:8080`.

To stop it:

```bash
docker compose down
```

To rebuild after code changes:

```bash
docker compose up --build
```

## E2E tests

Create `.env.e2e.local` with the test login credentials and auth endpoint:

```bash
E2E_AUTH_LOGIN_URL=.../api/v2/auth/login
E2E_TEST_USERNAME=
E2E_TEST_PASSWORD=
```

Then run:

```bash
pnpm run test:e2e
```

If Playwright cannot install its browser on your machine, use an installed Chromium binary instead:

```bash
PW_CHROMIUM_EXECUTABLE_PATH=/snap/bin/chromium pnpm run test:e2e
```

This fallback runs with one worker for better stability with system-installed browsers. When
`PW_CHROMIUM_EXECUTABLE_PATH` is not set, Playwright uses its default managed browser and worker settings.
