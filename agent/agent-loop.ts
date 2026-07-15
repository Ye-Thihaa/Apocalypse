/**
 * PowerPlanner agent loop (minimal, framework-free).
 * ---------------------------------------------------
 * A hand-rolled Anthropic tool-use loop. It:
 *   1. sends the conversation + tools to the model
 *   2. if the model wants tools, runs each tool_use and feeds results back
 *   3. repeats until the model returns a final text answer
 *
 * The `executeTool` router is where you plug in the real backends:
 *   - get_outage_schedule / get_crowd_status / report_live_outage -> PowerPlanner MCP
 *   - read_calendar / create_reminder                             -> Google Calendar MCP
 *   - retrieve_knowledge                                          -> your pgvector RAG
 * For day one you can leave the mock executors below and swap them in later.
 *
 *   npm i @anthropic-ai/sdk
 *   ANTHROPIC_API_KEY=... npx tsx agent-loop.ts
 */
import Anthropic from "@anthropic-ai/sdk";
import { readFileSync } from "node:fs";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from env

const SYSTEM_PROMPT = readFileSync(new URL("./system-prompt.md", import.meta.url), "utf8");
const { tools } = JSON.parse(
  readFileSync(new URL("./tools.json", import.meta.url), "utf8")
) as { tools: Anthropic.Tool[] };

/**
 * Route a tool call to its backend. Replace the mock bodies with real
 * MCP client calls / calendar calls / RAG queries. Each returns a string
 * (JSON is fine — the model reads it).
 */
async function executeTool(name: string, input: any): Promise<string> {
  console.error(`  -> tool: ${name}(${JSON.stringify(input)})`);
  switch (name) {
    // --- PowerPlanner MCP (swap for a real MCP client call) ---
    case "get_outage_schedule":
      return JSON.stringify({
        township: input.township,
        date: input.date,
        windows: [
          { start: "10:00", end: "13:00" },
          { start: "19:00", end: "21:00" },
        ],
      });
    case "get_crowd_status":
      return JSON.stringify({
        township: input.township,
        actualOut: true,
        confidence: "crowd_override",
        conflictsWithSchedule: true,
      });
    case "report_live_outage":
      return JSON.stringify({ ok: true, recorded: input });

    // --- Google Calendar MCP (swap for a real MCP client call) ---
    case "read_calendar":
      return JSON.stringify({
        date: input.date,
        events: [{ title: "Client call", start: "11:00", end: "12:00" }],
      });
    case "create_reminder":
      return JSON.stringify({ ok: true, created: input });
    case "draft_reschedule":
      return JSON.stringify({ ok: true, proposal: input });

    // --- RAG (swap for a pgvector similarity query) ---
    case "retrieve_knowledge":
      return JSON.stringify({
        query: input.query,
        results: [
          "A 20000mAh power bank takes ~4-5 hours to fully charge from a wall socket.",
        ],
      });

    default:
      return JSON.stringify({ error: `unknown tool: ${name}` });
  }
}

async function run(userMessage: string) {
  const messages: Anthropic.MessageParam[] = [
    { role: "user", content: userMessage },
  ];

  for (let turn = 0; turn < 10; turn++) {
    const res = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      tools,
      messages,
    });

    // Print any text the model produced this turn (the reasoning trace).
    for (const block of res.content) {
      if (block.type === "text") console.log(block.text);
    }

    if (res.stop_reason !== "tool_use") return; // final answer reached

    // Run every requested tool and feed results back.
    messages.push({ role: "assistant", content: res.content });
    const toolResults: Anthropic.ToolResultBlockParam[] = [];
    for (const block of res.content) {
      if (block.type === "tool_use") {
        const out = await executeTool(block.name, block.input);
        toolResults.push({
          type: "tool_result",
          tool_use_id: block.id,
          content: out,
        });
      }
    }
    messages.push({ role: "user", content: toolResults });
  }
}

run(
  "I'm in Hlaing township. Plan my day for 2026-07-18 around the power cuts."
).catch((e) => {
  console.error(e);
  process.exit(1);
});
