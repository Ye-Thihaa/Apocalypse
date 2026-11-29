# Earlier project reference

Preserved from the README at `bb743111c3b79953f33f3c1dbca70c36edacb0c0`. This is historical reference material, not the current setup or verification record. Statements about live deployment, test counts, completed integrations and future features may be stale. Use the [current README](../README.md) and reviewed documents for current source-backed status. Credential examples and private addresses have been omitted.

# PowerPlanner — hackathon starter kit

An autonomous agent that plans your day around electricity outages, using RAG for
coping knowledge and two MCP servers (Google Calendar + a custom one you own) for
real actions.

```
powerplanner-starter/
├── agent/
│   ├── tools.json         # Anthropic Messages API tool definitions
│   ├── system-prompt.md   # the agent's system prompt (plan-act-adapt loop)
│   └── agent-loop.ts      # minimal tool-use loop wiring tools + prompt + executors
└── mcp-server/            # custom PowerPlanner MCP server (stdio)
    ├── src/index.ts       # 3 tools: get_outage_schedule, report_live_outage, get_crowd_status
    ├── src/db.ts          # in-memory mock store — swap for Prisma/Postgres later
    ├── package.json
    └── tsconfig.json
```

## 1. Run the custom MCP server

```bash
cd mcp-server
npm install
npm run dev        # runs on stdio; logs to stderr
```

To try it inside Claude Desktop, build it and add to the MCP config:

```bash
npm run build
```

```json
{ "mcpServers": {
    "powerplanner": { "command": "node", "args": ["<abs-path>/mcp-server/dist/index.js"] }
} }
```

Then ask Claude Desktop: *"What's the outage schedule for Hlaing on 2026-07-18?"*

## 2. Run the agent loop

```bash
cd agent
npm init -y && npm i @anthropic-ai/sdk
[Credential example omitted; use your private configuration.]
```

Out of the box the tool executors are mocked, so it runs with no other setup and
you can see the full reason -> act flow immediately. Then wire the real backends
in `executeTool`:

- `get_outage_schedule` / `get_crowd_status` / `report_live_outage` → an MCP client
  call to the PowerPlanner server above
- `read_calendar` / `create_reminder` → the Google Calendar MCP server
- `retrieve_knowledge` → a pgvector similarity query over your knowledge base

## 3. What to build on top

- Replace `mcp-server/src/db.ts` with Prisma queries against Postgres.
- Add the RAG ingestion step: parse messy outage posts/PDFs into the schedule table,
  and embed coping docs into pgvector for `retrieve_knowledge`.
- Build the Next.js dashboard: schedule view, plan view, and a live reasoning-trace
  panel fed by the text blocks the agent emits each turn.

## Notes

- Built on the stable MCP SDK v1.x (`@modelcontextprotocol/sdk`). The v2 beta
  (`@modelcontextprotocol/server`) targets the 2026-07-28 spec and stabilizes
  July 28 — after the hackathon — so v1 is the safe choice for now.
- `agent-loop.ts` uses `claude-sonnet-4-6`; change the model string as you like.
- The MCP server writes protocol JSON to stdout, so all its logging goes to stderr.
  Keep it that way or you'll corrupt the JSON-RPC stream.
