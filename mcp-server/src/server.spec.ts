import { afterEach, describe, expect, it, vi } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { ApiClient, BackendError } from './api-client.js';
import { createServer } from './server.js';

const householdId = 'c0bf2254-dead-4b13-9982-d2073be37fa1';
const food = {
  householdId,
  name: 'Riž',
  quantity: 0.125,
  unit: 'kg',
  category: 'VEGETABLES',
  expirationDate: '2026-12-10',
};
const sessions: { client: Client; server: ReturnType<typeof createServer> }[] = [];
async function setup(configured = true) {
  const api = new ApiClient(
    configured
      ? {
          LEFTOVER_API_URL: 'http://localhost:3000',
          LEFTOVER_AGENT_EMAIL: 'agent@example.com',
          LEFTOVER_AGENT_PASSWORD: 'synthetic-password',
        }
      : undefined,
  );
  const request = vi.spyOn(api, 'request').mockResolvedValue([]);
  const server = createServer(api);
  const client = new Client({ name: 'test', version: '1.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  sessions.push({ client, server });
  return { client, request };
}
afterEach(async () => {
  vi.unstubAllEnvs();
  await Promise.all(
    sessions.splice(0).map(async ({ client, server }) => {
      await client.close();
      await server.close();
    }),
  );
});

describe('MCP protocol', () => {
  it('starts and exposes tools and resources even before credentials are configured', async () => {
    vi.stubEnv('LEFTOVER_AGENT_EMAIL', undefined);
    vi.stubEnv('LEFTOVER_AGENT_PASSWORD', undefined);
    const { client, request } = await setup(false);
    request.mockRestore();
    expect((await client.listTools()).tools).toHaveLength(3);
    expect((await client.readResource({ uri: 'leftover://data-model' })).contents).toHaveLength(1);
    expect(await client.callTool({ name: 'list_households', arguments: {} })).toMatchObject({
      isError: true,
      content: [{ text: expect.stringContaining('LEFTOVER_AGENT_EMAIL') }],
    });
  });
  it('lists three tools with descriptions, schemas and write annotations', async () => {
    const { client } = await setup();
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name)).toEqual([
      'list_households',
      'list_food_items',
      'add_food_item',
    ]);
    expect(tools.every((tool) => tool.description && tool.inputSchema.type === 'object')).toBe(
      true,
    );
    expect(tools[2].annotations?.readOnlyHint).toBe(false);
    expect(tools[2].annotations?.idempotentHint).toBe(false);
  });
  it('calls household and stock reads, encoding the optional search safely', async () => {
    const { client, request } = await setup();
    await client.callTool({ name: 'list_households', arguments: {} });
    await client.callTool({ name: 'list_food_items', arguments: { householdId } });
    await client.callTool({
      name: 'list_food_items',
      arguments: { householdId, search: ' riž & moka ' },
    });
    expect(request.mock.calls).toEqual([
      ['households'],
      [`households/${householdId}/food-items`],
      [`households/${householdId}/food-items?search=ri%C5%BE+%26+moka`],
    ]);
  });
  it('validates, trims and forwards a write without sending householdId in the body', async () => {
    const { client, request } = await setup();
    await client.callTool({ name: 'add_food_item', arguments: { ...food, name: ' Riž ' } });
    const { householdId: _id, ...payload } = food;
    expect(request).toHaveBeenCalledWith(`households/${householdId}/food-items`, 'POST', payload);
  });
  it.each([
    { householdId: '../other' },
    { name: '  ' },
    { name: 'x'.repeat(101) },
    { quantity: 0 },
    { quantity: -1 },
    { quantity: 0.0001 },
    { quantity: 10_000_000 },
    { unit: 'ton' },
    { category: 'invalid' },
    { expirationDate: '2026-02-31' },
  ])('rejects invalid write arguments before any backend call: %j', async (invalid) => {
    const { client, request } = await setup();
    const result = await client.callTool({
      name: 'add_food_item',
      arguments: { ...food, ...invalid },
    });
    expect(result.isError).toBe(true);
    expect(request).not.toHaveBeenCalled();
  });
  it('exposes backend failures as tool errors and hides unexpected exception details', async () => {
    const { client, request } = await setup();
    request
      .mockRejectedValueOnce(new BackendError('HTTP 403'))
      .mockRejectedValueOnce(new Error('synthetic-secret'));
    expect(await client.callTool({ name: 'list_households', arguments: {} })).toMatchObject({
      isError: true,
      content: [{ text: 'HTTP 403' }],
    });
    const result = await client.callTool({ name: 'list_households', arguments: {} });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result)).not.toContain('synthetic-secret');
  });
  it('lists and reads the data model resource without accessing the backend', async () => {
    const { client, request } = await setup();
    expect((await client.listResources()).resources[0].uri).toBe('leftover://data-model');
    const { contents } = await client.readResource({ uri: 'leftover://data-model' });
    expect(contents[0].text).toContain('HouseholdMember');
    expect(contents[0].text).toContain('reservedQuantity');
    expect(request).not.toHaveBeenCalled();
  });
});
