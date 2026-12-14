// Read-only MCP tool. It only calls GET /api/lookup, so it cannot change data.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const base = process.env.API_URL || 'http://localhost:5000';
const server = new McpServer({ name: 'drift-ledger', version: '1.0.0' });

server.tool('who_owns', 'Find who to contact about an asset', { name: z.string().min(2) }, async ({ name }) => {
  const res = await fetch(`${base}/api/lookup?q=${encodeURIComponent(name)}`);
  return { content: [{ type: 'text', text: await res.text() }], isError: !res.ok };
});

await server.connect(new StdioServerTransport());
