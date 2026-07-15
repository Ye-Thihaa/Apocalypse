#!/usr/bin/env node
/**
 * PowerPlanner MCP server
 * -----------------------
 * Exposes your outage data to the agent as MCP tools over stdio.
 * Three tools:
 *   - get_outage_schedule : official scheduled cut windows for a township + date
 *   - report_live_outage  : record a crowd-sourced "power is actually out/back" report
 *   - get_crowd_status    : blend the official schedule with live crowd reports
 *
 * For the hackathon this is backed by an in-memory store (./db.ts).
 * Swap the three functions in db.ts for real Prisma/Postgres queries later —
 * this file does not need to change.
 *
 * Run locally:   npm run dev
 * Or register in Claude Desktop's mcp config with:
 *   { "command": "node", "args": ["<abs-path>/dist/index.js"] }
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { getOutageSchedule, reportLiveOutage, getCrowdStatus } from "./db.js";
const server = new McpServer({
    name: "powerplanner-mcp",
    version: "0.1.0",
});
server.registerTool("get_outage_schedule", {
    title: "Get outage schedule",
    description: "Return the scheduled electricity outage windows for a township on a given date. " +
        "Times are local Myanmar time (MMT, UTC+6:30) in 24-hour HH:MM. " +
        "Use this to find exactly when power will be off before planning the day.",
    inputSchema: {
        township: z
            .string()
            .describe("Township name, e.g. 'Hlaing', 'Insein', 'Kamayut'"),
        date: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD")
            .describe("Date in YYYY-MM-DD format"),
    },
}, async ({ township, date }) => {
    const windows = getOutageSchedule(township, date);
    const payload = { township, date, source: "official_schedule", windows };
    return { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] };
});
server.registerTool("report_live_outage", {
    title: "Report live outage",
    description: "Record a crowd-sourced report that power is currently OUT or has been RESTORED " +
        "in a township, right now. These reports make get_crowd_status more accurate than " +
        "the official schedule alone. Call this when a user reports real-time power state.",
    inputSchema: {
        township: z.string().describe("Township the report is about"),
        status: z
            .enum(["out", "restored"])
            .describe("'out' = power just went off, 'restored' = power just came back"),
        note: z.string().optional().describe("Optional free-text note from the reporter"),
    },
}, async ({ township, status, note }) => {
    const report = reportLiveOutage(township, status, note);
    return {
        content: [
            {
                type: "text",
                text: JSON.stringify({ ok: true, recorded: report }, null, 2),
            },
        ],
    };
});
server.registerTool("get_crowd_status", {
    title: "Get crowd status",
    description: "Return the best current view of power state for a township by blending the official " +
        "schedule with recent crowd reports. If crowd reports disagree with the schedule " +
        "(e.g. an unscheduled cut, or power back early), the crowd signal wins and is flagged. " +
        "Prefer this over get_outage_schedule when you need the *actual* current state.",
    inputSchema: {
        township: z.string().describe("Township to check"),
    },
}, async ({ township }) => {
    const status = getCrowdStatus(township);
    return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }] };
});
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    // Log to stderr — stdout is reserved for the JSON-RPC protocol.
    console.error("[powerplanner-mcp] running on stdio");
}
main().catch((err) => {
    console.error("[powerplanner-mcp] fatal:", err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map