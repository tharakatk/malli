// Raw MCP wire client — lazy singleton with reset-on-error.
// Saves the initialize handshake within a warm serverless instance.

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const MCP_URL = () =>
  process.env.KAPRUKA_MCP_URL ?? "https://mcp.kapruka.com/mcp";

let clientPromise: Promise<Client> | null = null;

async function connect(): Promise<Client> {
  const client = new Client({ name: "malli", version: "1.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(MCP_URL())));
  return client;
}

export async function getMcp(): Promise<Client> {
  if (!clientPromise) clientPromise = connect();
  try {
    return await clientPromise;
  } catch (e) {
    clientPromise = null;
    throw e;
  }
}

export function resetMcp(): void {
  const stale = clientPromise;
  clientPromise = null;
  stale?.then((c) => c.close()).catch(() => {});
}
