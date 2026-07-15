/**
 * PowerPlanner agent loop — Gemini (free tier) version.
 * -----------------------------------------------------
 * Same plan->act->adapt loop as agent-loop.ts, but calls Gemini via the
 * @google/genai SDK instead of Anthropic. Uses ai.chats so the SDK threads
 * the function-call history for you.
 *
 *   npm i @google/genai
 *   # PowerShell:
 *   $env:GEMINI_API_KEY="your-key-from-aistudio.google.com"
 *   npx tsx agent-loop-gemini.ts
 *
 * The tool executors are mocked so it runs with no other setup. Swap the
 * bodies in executeTool for real MCP client / calendar / RAG calls later.
 */
import { GoogleGenAI } from "@google/genai";
import { readFileSync } from "node:fs";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SYSTEM_PROMPT = readFileSync(
  new URL("./system-prompt.md", import.meta.url),
  "utf8"
);

// Reuse the same tools.json — convert each tool to a Gemini functionDeclaration.
const raw = JSON.parse(
  readFileSync(new URL("./tools.json", import.meta.url), "utf8")
) as { tools: { name: string; description: string; input_schema: unknown }[] };

const functionDeclarations = raw.tools.map((t) => ({
  name: t.name,
  description: t.description,
  parametersJsonSchema: t.input_schema, // standard JSON Schema is accepted directly
}));

/** Route a tool call to its backend. Replace mock bodies with real calls. */
async function executeTool(name: string, args: any): Promise<string> {
  console.error(`  -> tool: ${name}(${JSON.stringify(args)})`);
  switch (name) {
    case "get_outage_schedule":
      return JSON.stringify({
        township: args.township,
        date: args.date,
        windows: [
          { start: "10:00", end: "13:00" },
          { start: "19:00", end: "21:00" },
        ],
      });
    case "get_crowd_status":
      return JSON.stringify({
        township: args.township,
        actualOut: true,
        confidence: "crowd_override",
        conflictsWithSchedule: true,
      });
    case "report_live_outage":
      return JSON.stringify({ ok: true, recorded: args });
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
  const chat = ai.chats.create({
    model: "gemini-2.5-flash", // free-tier friendly; bump to a newer flash if you like
    config: {
      systemInstruction: SYSTEM_PROMPT,
      tools: [{ functionDeclarations }],
    },
  });

  let response = await chat.sendMessage({ message: userMessage });

  for (let turn = 0; turn < 10; turn++) {
    if (response.text) console.log(response.text);

    const calls = response.functionCalls ?? [];
    if (calls.length === 0) return; // final answer reached

    // Run every requested tool, then send all results back in one turn.
    const parts = [];
    for (const call of calls) {
      const out = await executeTool(call.name ?? "", call.args ?? {});
      parts.push({
        functionResponse: {
          name: call.name ?? "",
          response: { output: out },
        },
      });
    }
    response = await chat.sendMessage({ message: parts });
  }
}

run(
  "I'm in Hlaing township. Plan my day for 2026-07-18 around the power cuts."
).catch((e) => {
  console.error(e);
  process.exit(1);
});
