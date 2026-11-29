# Security considerations

This is a source-based review of `bb743111c3b7`, prepared 29 November 2026; it is not a security certification or exhaustive penetration test.

## Trust boundaries

- Treat external tool results and model output as untrusted.
- A claimed reminder in a mocked executor is not an actual calendar event.
- Do not connect real calendar writes without explicit confirmation behavior.

## Known implementation limits

- The OpenRouter loop connects the outage tools to MCP, but calendar/reminder/knowledge actions remain mocked.
- No persistent database, production RAG pipeline or dashboard is present in the inspected source.
- getCrowdStatus mixes a UTC calendar date with host-local time.
- The repository tracks node_modules.

## Evidence

- [mcp-server/src/index.ts](../mcp-server/src/index.ts) — Three MCP tools over stdio.
- [mcp-server/src/db.ts](../mcp-server/src/db.ts) — In-memory schedule and crowd reports.
- [agent/mcp-client.ts](../agent/mcp-client.ts) — Lazy MCP client connection.
- [agent/agent-loop-openrouter.ts](../agent/agent-loop-openrouter.ts) — Outage tool calls via MCP.
- [agent/agent-loop-gemini.ts](../agent/agent-loop-gemini.ts) — Alternative loop with mocked executors.
- [agent/tools.json](../agent/tools.json) — Tool definitions.

## Verification still required

mcp-server has a TypeScript build script. The agent test script deliberately exits with 'no test specified'. No application test suite was found.

Complete one deterministic MCP smoke test and label every mock; defer RAG/dashboard expansion until the basic flow is reliable.

Do not put credentials, real personal records or internal topology into public issues or demonstration artifacts. Report suspected sensitive-data exposure privately to the maintainers; no dedicated security contact or response SLA is asserted here.
