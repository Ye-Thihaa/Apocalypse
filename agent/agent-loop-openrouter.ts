/**
 * PowerPlanner agent loop — OpenRouter (free tier) version.
 * ---------------------------------------------------------
 * Same plan->act->adapt loop, but calls OpenRouter. OpenRouter is
 * OpenAI-API-compatible, so we use the `openai` SDK and just swap the
 * baseURL + key + model. Tool-calling uses the OpenAI format.
 *
 *   npm i openai
 *   # PowerShell:
 *   $env:OPENROUTER_API_KEY="your-key-from-openrouter.ai"
 *   npx tsx agent-loop-openrouter.ts
 *
 * Free-tier notes:
 *   - No credit card needed. Sign up at openrouter.ai, create an API key.
 *   - Limits: 20 requests/minute, 50/day (1000/day if you ever buy $10 credit).
 *   - NOT every free model supports tool calling. This file uses one that does.
 *     If it ever rotates out, switch MODEL to "openrouter/free" — an auto-router
 *     that only picks free models supporting the features your request needs
 *     (including tool calling).
 */
import OpenAI from "openai";
import { readFileSync } from "node:fs";
import { callMcpTool } from "./mcp-client.ts";

const MODEL = "openrouter/free";

const client = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "https://openrouter.ai/api/v1",
  // Optional: these just attribute your app on OpenRouter's dashboards.
  defaultHeaders: {
    "HTTP-Referer": "https://localhost",
    "X-Title": "PowerPlanner",
  },
});

const SYSTEM_PROMPT = readFileSync(
  new URL("./system-prompt.md", import.meta.url),
  "utf8"
);

// Reuse the same tools.json — convert each tool to the OpenAI tool format.
const raw = JSON.parse(
  readFileSync(new URL("./tools.json", import.meta.url), "utf8")
) as { tools: { name: string; description: string; input_schema: any }[] };

const tools: OpenAI.Chat.ChatCompletionTool[] = raw.tools.map((t) => ({
  type: "function",
  function: {
    name: t.name,
    description: t.description,
    parameters: t.input_schema,
  },
}));

/** Route a tool call to its backend. Replace mock bodies with real calls. */
async function executeTool(name: string, args: any): Promise<string> {
  console.error(`  -> tool: ${name}(${JSON.stringify(args)})`);
  switch (name) {
    // --- REAL: routed to your PowerPlanner MCP server ---
    case "get_outage_schedule":
    case "get_crowd_status":
    case "report_live_outage":
      return await callMcpTool(name, args);

    // --- Still mocked: wire these up later ---
    // read_calendar / create_reminder -> Google Calendar MCP
    // retrieve_knowledge              -> pgvector RAG
    case "read_calendar":
      return JSON.stringify({
        date: args.date,
        events: [{ title: "Client call", start: "11:00", end: "12:00" }],
      });
    case "create_reminder":
      return JSON.stringify({ ok: true, created: args });
    case "draft_reschedule":
      return JSON.stringify({ ok: true, proposal: args });
    case "retrieve_knowledge":
      return JSON.stringify({
        query: args.query,
        results: [
          "A 20000mAh power bank takes ~4-5 hours to fully charge from a wall socket.",
        ],
      });
    default:
      return JSON.stringify({ error: `unknown tool: ${name}` });
  }
}

async function run(userMessage: string) {
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: userMessage },
  ];

  for (let turn = 0; turn < 10; turn++) {
    const res = await client.chat.completions.create({
      model: MODEL,
      messages,
      tools,
    });

    const msg = res.choices[0].message;
    if (msg.content) console.log(msg.content);

    const calls = msg.tool_calls ?? [];
    if (calls.length === 0) return; // final answer reached

    // Record the assistant turn (with its tool_calls), then answer each call.
    messages.push(msg);
    for (const call of calls) {
      if (call.type !== "function") continue;
      const args = JSON.parse(call.function.arguments || "{}");
      const out = await executeTool(call.function.name, args);
      messages.push({ role: "tool", tool_call_id: call.id, content: out });
    }
  }
}

run(
  "I'm in Hlaing township. Plan my day for 2026-07-18 around the power cuts."
).catch((e) => {
  console.error(e);
  process.exit(1);
});
