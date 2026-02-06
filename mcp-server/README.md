MCP Server (Playwright)

This folder contains a minimal MCP-style HTTP server that uses Playwright to launch headless Chromium sessions and expose simple endpoints for navigation, evaluation, screenshots, and closing sessions.

Quick start

1. Install dependencies:

```bash
cd mcp-server
npm install
```

2. Install Playwright browsers (required):

```bash
npx playwright install
```

3. Start the server:

```bash
npm run dev
# or
npm start
```

Default port: `4060`. Endpoints:

- `GET /mcp/health` — health check
- `POST /mcp/launch` — launches a browser session; returns `{ id }`
- `POST /mcp/:id/navigate` — { url } navigates and returns `{ content }`
- `POST /mcp/:id/eval` — { expression } evaluates in page and returns `{ result }`
- `POST /mcp/:id/screenshot` — returns PNG image bytes
- `POST /mcp/:id/close` — close session

Security

This is a prototype. Do not expose to the public without authentication and usage limits. Playwright can load arbitrary pages; run in isolated environments for untrusted content.
