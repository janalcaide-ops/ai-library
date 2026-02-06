# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
## Library Manager (AI-assisted) — scaffolded

This workspace includes a full stack for a Library Management System with MCP (Model Context Protocol) powered AI chatbot that can scrape live web content.

**Architecture:**
- **Frontend** (`src/`): React + Vite + Tailwind CSS. Components for books, appointments, and an integrated MCP-enabled AI chatbot.
- **Backend** (`backend/`): Express server with JSON file DB. Routes for `/api/books`, `/api/appointments`, `/api/chat`, and `/api/scrape`.
- **MCP Server** (`mcp-server/`): Playwright-based HTTP server for browser automation. Exposes endpoints for navigation, JS evaluation, screenshots, and page scraping.

### Quick start (requires Node.js):

1. **MCP Server** (browser automation)
```bash
cd mcp-server
npm install
npx playwright install
npm run dev  # runs on http://localhost:4060
```

2. **Backend**
```bash
cd backend
npm install
cp .env.example .env
# set OPENAI_API_KEY to enable real AI responses
# set MCP_SERVER=http://localhost:4060 (default)
npm run dev  # runs on http://localhost:4000
```

3. **Frontend**
```bash
cd ..
npm install
npm run dev  # runs on http://localhost:5174
```

### Features

**AI Chatbot (MCP-enabled):**
- Ask questions about the library.
- Optionally provide a URL; the chatbot will scrape it via MCP and include the content in its response.
- Powered by OpenAI (requires `OPENAI_API_KEY`).

**Scrape Endpoint:**
- `POST /api/scrape` — scrape a URL and return its HTML content.
- `POST /api/scrape/eval` — navigate to a URL and evaluate JS expressions.

**Book & Appointment Management:**
- Create, list, and delete books.
- Schedule appointments with availability checking.

### Integration Points

- Chat route accepts optional `url` parameter; if provided, the backend calls MCP to scrape the page and augments the AI prompt with the content.
- Chatbot UI includes an optional URL input field for easy integration.

This is a starting point — I can next wire up a production-ready database (Postgres/Prisma), add authentication, or further polish the UI.

