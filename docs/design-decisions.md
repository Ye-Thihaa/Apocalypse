# Design decisions

## Evidence and interpretation

Observed design separates three outage tools from their store and uses stdio for MCP. Retrospective trade-off: easy local experimentation, but fixtures cannot establish live outage accuracy.

## Source anchors

- [mcp-server/src/index.ts](../mcp-server/src/index.ts) — Three MCP tools over stdio.
- [mcp-server/src/db.ts](../mcp-server/src/db.ts) — In-memory schedule and crowd reports.
- [agent/mcp-client.ts](../agent/mcp-client.ts) — Lazy MCP client connection.
- [agent/agent-loop-openrouter.ts](../agent/agent-loop-openrouter.ts) — Outage tool calls via MCP.
- [agent/agent-loop-gemini.ts](../agent/agent-loop-gemini.ts) — Alternative loop with mocked executors.
- [agent/tools.json](../agent/tools.json) — Tool definitions.

## Trade-offs visible in the implementation

- The OpenRouter loop connects the outage tools to MCP, but calendar/reminder/knowledge actions remain mocked.
- No persistent database, production RAG pipeline or dashboard is present in the inspected source.
- getCrowdStatus mixes a UTC calendar date with host-local time.
- The repository tracks node_modules.

## Proposed improvement

Complete one deterministic MCP smoke test and label every mock; defer RAG/dashboard expansion until the basic flow is reliable.

This proposal is retrospective reviewer analysis, not an accepted roadmap or an implemented feature. No record proving a comparison with unspecified alternative technologies was found in the reviewed material. Existing project guides remain the source for any explicitly documented original rationale.
