# n8n Workflow Pro Builder (Template)

GitHub-ready template for building AI-generated n8n workflows using OpenAI, Anthropic, and Gemini.

The app takes a natural-language automation request and returns importable n8n JSON with error branches, connector resolution, and docs-verified HTTP fallbacks.

## Features

- Multi-model generation: OpenAI, Anthropic, Gemini, or ensemble mode.
- Per-request model API keys from the UI or API (no `.env` required if keys are provided at runtime).
- Automatic malformed-JSON recovery: local parser repair + same-model JSON-fix retry before provider failure.
- Automatic model failover: if selected provider(s) fail, remaining configured providers are tried automatically.
- n8n-native connector mapping for common apps and internal logic nodes.
- Strict endpoint verification for unsupported apps (fail-closed by default).
- Official-docs HTTP fallback templates (currently includes GoHighLevel contact creation).
- Automatic error routing in generated workflows.
- Web UI + API for generation and JSON download.

## Requirements

- Node.js 20+
- npm 10+
- At least one model API key (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or `GEMINI_API_KEY`)

## Quick Start

1. Install dependencies:

```bash
npm install
```

2. Create env file:

```bash
cp .env.example .env
```

3. Add your keys to `.env`.

4. Start locally:

```bash
npm run dev
```

5. Open:

`http://localhost:3000`

## Docker

Build and run with Docker Compose:

```bash
docker compose up --build
```

## GitHub Template Setup

After creating a new GitHub repository:

1. Initialize and commit:

```bash
git init
git add .
git commit -m "Initial template"
```

2. Set branch and push:

```bash
git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```

3. In GitHub repo settings, enable **Template repository** if you want one-click reuse.

## API

### `POST /api/generate`

```json
{
  "goal": "When a Stripe payment is successful, create a Notion page and post a Slack message.",
  "selectedProviders": ["openai", "anthropic", "gemini"],
  "strictNativeConnectors": false,
  "requireVerifiedEndpoints": true,
  "providerApiKeys": {
    "openai": "sk-...",
    "anthropic": "sk-ant-...",
    "gemini": "AIza..."
  },
  "apiKeys": {
    "GOHIGHLEVEL_API_KEY": "your_private_integration_token"
  }
}
```

Response includes:

- selected/winning model
- unresolved apps
- verified and unverified HTTP endpoint reports
- warnings
- generated n8n workflow JSON

## Endpoint Verification Model

When `requireVerifiedEndpoints=true` (default):

- Unsupported external app endpoints must be verified from official developer docs templates in `src/catalog/developerDocsCatalog.ts`.
- If no template exists, generation fails with an explicit message.

Internal n8n logic steps (for example `if/condition`, `schedule/cron`, `http/request`) are treated as native workflow nodes and do not require external docs verification.

## Project Scripts

- `npm run dev` - start local dev server with watch mode
- `npm run check` - TypeScript check
- `npm run build` - compile to `dist/`
- `npm run start` - run compiled server
- `npm run ci` - check + build (used by GitHub Actions)

## CI

GitHub Actions workflow runs on push/PR:

- install dependencies
- type-check
- build

See `.github/workflows/ci.yml`.

## Security Notes

- Never commit `.env`.
- `.env.example` is placeholder-only and should not contain real credentials.
- Rotate provider keys immediately if exposed.

## License

MIT. See `LICENSE`.
