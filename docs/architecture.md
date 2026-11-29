# Architecture

Reviewed 29 November 2026 at `bb743111c3b7`.

PowerPlanner is a hackathon starter with a stdio MCP outage server and alternative agent loops; schedules and crowd data are in-memory fixtures.

## Component and data flow

```mermaid
flowchart LR
  A["OpenRouter agent loop"] --> C["MCP client"] -->|stdio| S["MCP server"] --> D["In-memory fixtures"]
  A --> M["Mock calendar and knowledge tools"]
```

- [mcp-server/src/index.ts](../mcp-server/src/index.ts) — Three MCP tools over stdio.
- [mcp-server/src/db.ts](../mcp-server/src/db.ts) — In-memory schedule and crowd reports.
- [agent/mcp-client.ts](../agent/mcp-client.ts) — Lazy MCP client connection.
- [agent/agent-loop-openrouter.ts](../agent/agent-loop-openrouter.ts) — Outage tool calls via MCP.
- [agent/agent-loop-gemini.ts](../agent/agent-loop-gemini.ts) — Alternative loop with mocked executors.
- [agent/tools.json](../agent/tools.json) — Tool definitions.

## Runtime and dependencies

TypeScript, MCP SDK, Zod, Google GenAI/OpenRouter clients.

The MCP server can be inspected without an LLM API key. Agent loops require provider credentials and make external requests; they were not executed. The Anthropic loop imports a package absent from agent/package.json.

## Boundaries and limitations

- The OpenRouter loop connects the outage tools to MCP, but calendar/reminder/knowledge actions remain mocked.
- No persistent database, production RAG pipeline or dashboard is present in the inspected source.
- getCrowdStatus mixes a UTC calendar date with host-local time.
- The repository tracks node_modules.

See [security](security.md) for trust boundaries and [design decisions](design-decisions.md) for trade-offs.
