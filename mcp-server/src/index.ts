import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ApiClient } from './api-client.js';
import { createServer } from './server.js';

try {
  await createServer(new ApiClient()).connect(new StdioServerTransport());
} catch {
  // stdout is reserved for MCP; never log credentials or raw exception objects.
  console.error(
    'Leftover MCP se ni zagnal. Preveri okoljske spremenljivke in mcp-server/README.md.',
  );
  process.exitCode = 1;
}
