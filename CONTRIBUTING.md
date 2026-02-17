# Contributing

## Local Setup

1. Install Node.js 20+.
2. Install dependencies:

```bash
npm install
```

3. Copy env template:

```bash
cp .env.example .env
```

4. Add your API keys to `.env`.

## Development

Run dev server:

```bash
npm run dev
```

Before opening a PR:

```bash
npm run check
npm run build
```

## Pull Requests

- Keep PRs focused and small when possible.
- Include a clear summary and validation steps.
- If behavior changes, update `README.md`.

## Adding Verified HTTP Endpoints

When adding docs-verified fallback support for a new app/action:

1. Add a template in `src/catalog/developerDocsCatalog.ts`.
2. Include official docs URL and endpoint evidence snippets.
3. Confirm generation succeeds with `requireVerifiedEndpoints=true`.
