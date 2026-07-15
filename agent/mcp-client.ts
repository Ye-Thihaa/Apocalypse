/**
 * MCP client helper.
 * ------------------
 * Spawns your PowerPlanner MCP server as a child process and talks to it over
 * stdio (exactly how Claude Desktop launches it). Exposes callMcpTool(name,args)
 * so the agent loop can route outage tools to the real server instead of mocks.
 *
 * PREREQUISITE — build the server once so dist/index.js exists:
 *   cd ../mcp-server
 *   npm install
 *   npm run build
 *
 * The connection is lazy + reused: the first callMcpTool spawns and connects the
 * server, and every later call reuses that same connection.
 */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
// Path to the BUILT server entry. If you'd rather run the TS source directly,
// see the note at the bottom of this file.
const SERVER_ENTRY = resolve(here, "../mcp-server/dist/index.js");

let clientPromise: Promise<Client> | null = null;

async function getClient(): Promise<Client> {
  if (!clientPromise) {
    clientPromise = (async () => {
      const transport = new StdioClientTransport({
        command: process.execPath, // the node binary that's running this script
        args: [SERVER_ENTRY],
      });
      const client = new Client({
        name: "powerplanner-agent",
        version: "1.0.0",
      });
      await client.connect(transport);
      console.error("[mcp-client] connected to PowerPlanner MCP server");
      return client;
    })();
  }
  return clientPromise;
}

/** Call a tool on the PowerPlanner MCP server and return its text output. */
export async function callMcpTool(
  name: string,
  args: Record<string, unknown>
): Promise<string> {
  const client = await getClient();
  const result = await client.callTool({ name, arguments: args });
  const blocks = (result.content ?? []) as Array<{ type: string; text?: string }>;
  const text = blocks
    .filter((b) => b.type === "text")
    .map((b) => b.text ?? "")
    .join("\n");
  return text || JSON.stringify(result);
}

/*
 * Alternative: run the TypeScript source directly (no build step) with tsx.
 * Replace the transport above with:
 *
 *   const transport = new StdioClientTransport({
 *     command: process.execPath,
 *     args: ["--import", "tsx", resolve(here, "../mcp-server/src/index.ts")],
 *   });
 *
 * This needs `tsx` installed in the mcp-server folder. The built-dist path
 * above is more robust on Windows, so it's the default.
 */
