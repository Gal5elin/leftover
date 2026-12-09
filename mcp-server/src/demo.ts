import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { readConfig } from './api-client.js';
import { loadLocalEnv } from './local-env.js';

// A real MCP client: writes one clearly named item to the agent's test household.
const client = new Client({ name: 'leftover-demo', version: '1.0.0' });
try {
  loadLocalEnv();
  const config = readConfig();
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [fileURLToPath(new URL('./index.js', import.meta.url))],
      env: { ...config },
      stderr: 'inherit',
    }),
  );
  const householdsResult = await client.callTool({ name: 'list_households', arguments: {} });
  if (householdsResult.isError) throw new Error('Branje gospodinjstev ni uspelo.');
  const content = z
    .array(z.object({ type: z.literal('text'), text: z.string() }))
    .parse(householdsResult.content);
  const households = z
    .array(z.object({ id: z.uuid(), name: z.string() }))
    .parse(JSON.parse(content[0].text));
  const matches = households.filter((household) => household.name === 'test');
  if (matches.length !== 1)
    throw new Error('Agent mora imeti natanko eno gospodinjstvo z imenom test.');
  const householdId = matches[0].id;
  console.log('1. list_households: izbrano gospodinjstvo test.');

  const added = await client.callTool({
    name: 'add_food_item',
    arguments: {
      householdId,
      name: 'MCP testno živilo',
      quantity: 1,
      unit: 'kos',
      category: 'FRUIT',
      expirationDate: null,
    },
  });
  if (added.isError) throw new Error('Dodajanje ni uspelo. Pred ponovitvijo preveri zalogo.');
  console.log('2. add_food_item: dodan 1 kos MCP testno živilo.');
  const stock = await client.callTool({
    name: 'list_food_items',
    arguments: { householdId, search: 'MCP testno živilo' },
  });
  if (stock.isError)
    throw new Error(
      'Preverjanje zaloge ni uspelo. Živila ne dodajaj ponovno brez pregleda zaloge.',
    );
  console.log('3. list_food_items:', JSON.stringify(stock.content));
} catch (error) {
  console.error(
    error instanceof Error && !error.message.includes('password')
      ? error.message
      : 'Prikaz MCP ni uspel. Preveri nastavitev računa.',
  );
  process.exitCode = 1;
} finally {
  await client.close();
}
