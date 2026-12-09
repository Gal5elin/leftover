import { mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClient } from './api-client.js';
import { loadLocalEnv } from './local-env.js';

const directory = mkdtempSync(join(tmpdir(), 'leftover-local-env-'));
const path = join(directory, 'synthetic-settings.txt');

afterEach(() => {
  vi.unstubAllEnvs();
  try {
    unlinkSync(path);
  } catch {
    /* The missing-file test creates no file. */
  }
});

afterAll(() => rmdirSync(directory));

describe('local MCP settings', () => {
  it('loads quoted credentials, overrides stale exports and leaves unrelated backend settings alone', async () => {
    vi.stubEnv('LEFTOVER_API_URL', undefined);
    vi.stubEnv('LEFTOVER_AGENT_EMAIL', 'stale@example.com');
    vi.stubEnv('LEFTOVER_AGENT_PASSWORD', 'stale-synthetic-password');
    vi.stubEnv('DB_PASSWORD', 'unchanged-synthetic-value');
    writeFileSync(
      path,
      [
        'LEFTOVER_API_URL=http://localhost:3000',
        'LEFTOVER_AGENT_EMAIL=agent@example.com',
        'LEFTOVER_AGENT_PASSWORD="synthetic # password"',
        'DB_PASSWORD=ignored-synthetic-value',
      ].join('\n'),
    );
    loadLocalEnv(path);
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ accessToken: 'synthetic-token' }))
      .mockResolvedValueOnce(Response.json([]));
    expect(await new ApiClient(undefined, fetcher).request('households')).toEqual([]);
    expect(JSON.parse(fetcher.mock.calls[0][1]!.body as string)).toEqual({
      email: 'agent@example.com',
      password: 'synthetic # password',
    });
    expect(process.env.DB_PASSWORD).toBe('unchanged-synthetic-value');
  });

  it('keeps exported settings when the local file is absent', () => {
    vi.stubEnv('LEFTOVER_AGENT_EMAIL', 'agent@example.com');
    loadLocalEnv(path);
    expect(process.env.LEFTOVER_AGENT_EMAIL).toBe('agent@example.com');
  });

  it('preserves values for keys absent from the file', () => {
    vi.stubEnv('LEFTOVER_AGENT_EMAIL', 'agent@example.com');
    writeFileSync(path, '# no MCP settings\n');
    loadLocalEnv(path);
    expect(process.env.LEFTOVER_AGENT_EMAIL).toBe('agent@example.com');
  });

  it('reports an unreadable file without exposing exception details', () => {
    expect(() => loadLocalEnv(directory)).toThrow('Lokalne .env ni mogoče naložiti');
  });
});
