import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { ApiClient, BackendError } from './api-client.js';

const householdId = z.uuid().describe('UUID gospodinjstva iz list_households.');
const foodInput = {
  householdId,
  name: z.string().trim().min(1).max(100).describe('Ime živila.'),
  quantity: z
    .number()
    .positive()
    .max(9_999_999.999)
    .multipleOf(0.001)
    .describe('Pozitivna količina z največ tremi decimalnimi mesti.'),
  unit: z.enum(['kos', 'g', 'kg', 'ml', 'l', 'porcija']).describe('Merska enota.'),
  category: z
    .enum([
      'FRUIT',
      'DAIRY',
      'MEAT_AND_FISH',
      'PREPARED_MEALS',
      'SPREADS',
      'VEGETABLES',
      'EGGS',
      'SAUCES',
      'DRINKS',
    ])
    .describe('Kategorija oziroma mesto v hladilniku.'),
  expirationDate: z.iso
    .date()
    .nullable()
    .optional()
    .describe('Rok uporabe YYYY-MM-DD ali null, če ni določen.'),
};

async function toolResult(action: () => Promise<unknown>) {
  try {
    return { content: [{ type: 'text' as const, text: JSON.stringify(await action()) }] };
  } catch (error) {
    return {
      isError: true,
      content: [
        {
          type: 'text' as const,
          text: error instanceof BackendError ? error.message : 'Zahteve ni bilo mogoče obdelati.',
        },
      ],
    };
  }
}

export function createServer(api: ApiClient): McpServer {
  const server = new McpServer({ name: 'leftover', version: '1.0.0' });

  server.registerTool(
    'list_households',
    {
      description:
        'Prebere gospodinjstva, katerih član je ločeni račun agenta. Najprej uporabi to orodje za izbiro pravega householdId.',
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    () => toolResult(() => api.request('households')),
  );

  server.registerTool(
    'list_food_items',
    {
      description:
        'Prebere zalogo izbranega gospodinjstva, količine, roke uporabe ter proste in rezervirane količine. Dostop omeji obstoječi backend.',
      inputSchema: {
        householdId,
        search: z
          .string()
          .trim()
          .max(100)
          .optional()
          .describe('Neobvezno iskanje po imenu živila.'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ householdId, search }) =>
      toolResult(() =>
        api.request(
          `households/${householdId}/food-items${search ? `?${new URLSearchParams({ search })}` : ''}`,
        ),
      ),
  );

  server.registerTool(
    'add_food_item',
    {
      description:
        'Doda živilo v izbrano gospodinjstvo. Spremeni dejansko zalogo; obstoječi backend lahko isto serijo združi s povečanjem količine. Zahteva vlogo član ali lastnik. Uporabi samo, ko uporabnik zahteva dodajanje.',
      inputSchema: foodInput,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    ({ householdId, ...food }) =>
      toolResult(() => api.request(`households/${householdId}/food-items`, 'POST', food)),
  );

  server.registerResource(
    'data-model',
    'leftover://data-model',
    {
      description: 'Podatkovni model, enote in pravila dostopa v aplikaciji Leftover.',
      mimeType: 'text/markdown',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'text/markdown',
          text: await readFile(new URL('../data-model.md', import.meta.url), 'utf8'),
        },
      ],
    }),
  );

  return server;
}
