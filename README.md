# PowerPlanner — MCP and agent prototype

PowerPlanner is a hackathon starter with a stdio MCP outage server and alternative agent loops; schedules and crowd data are in-memory fixtures.

**Status:** Prototype or proof of concept. Source reviewed on 29 November 2026 at `bb743111c3b7`. This status does not imply production readiness.

[Architecture](docs/architecture.md) · [Development log](docs/development-log.md) · [Design decisions](docs/design-decisions.md) · [Security](docs/security.md) · [Earlier project reference](docs/project-reference.md)

## What is implemented

| Location | Responsibility |
|---|---|
| [mcp-server/src/index.ts](mcp-server/src/index.ts) | Three MCP tools over stdio |
| [mcp-server/src/db.ts](mcp-server/src/db.ts) | In-memory schedule and crowd reports |
| [agent/mcp-client.ts](agent/mcp-client.ts) | Lazy MCP client connection |
| [agent/agent-loop-openrouter.ts](agent/agent-loop-openrouter.ts) | Outage tool calls via MCP |
| [agent/agent-loop-gemini.ts](agent/agent-loop-gemini.ts) | Alternative loop with mocked executors |
| [agent/tools.json](agent/tools.json) | Tool definitions |

**Stack:** TypeScript, MCP SDK, Zod, Google GenAI/OpenRouter clients.

## Setup and run

Commands below start in the repository root unless an explicit directory change is shown.

The MCP server can be inspected without an LLM API key. Agent loops require provider credentials and make external requests; they were not executed. The Anthropic loop imports a package absent from agent/package.json.

```powershell
cd mcp-server
npm.cmd ci
npm.cmd run build
npm.cmd run dev
```

## Verification

mcp-server has a TypeScript build script. The agent test script deliberately exits with 'no test specified'. No application test suite was found.

Runtime tests were not rerun for this repository during the documentation audit. Commands and source paths were checked against the snapshot; environment-dependent behavior remains unverified.

## Known limitations

- The OpenRouter loop connects the outage tools to MCP, but calendar/reminder/knowledge actions remain mocked.
- No persistent database, production RAG pipeline or dashboard is present in the inspected source.
- getCrowdStatus mixes a UTC calendar date with host-local time.
- The repository tracks node_modules.

## Proposed next step

Complete one deterministic MCP smoke test and label every mock; defer RAG/dashboard expansion until the basic flow is reliable.

## License

No project license file is present at the repository root in this snapshot. No new license has been selected; retain all existing third-party notices.
