import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClient, readConfig } from './api-client.js';

const config = {
  LEFTOVER_API_URL: 'http://localhost:3000/',
  LEFTOVER_AGENT_EMAIL: 'agent@example.com',
  LEFTOVER_AGENT_PASSWORD: 'synthetic-password',
};
const login = () => Response.json({ accessToken: 'synthetic-token' });

afterEach(() => vi.unstubAllEnvs());

describe('configuration', () => {
  it('uses the local backend by default', () => {
    expect(
      readConfig({
        LEFTOVER_AGENT_EMAIL: config.LEFTOVER_AGENT_EMAIL,
        LEFTOVER_AGENT_PASSWORD: config.LEFTOVER_AGENT_PASSWORD,
      }).LEFTOVER_API_URL,
    ).toBe('http://localhost:3000');
  });
  it('accepts explicit settings and rejects missing credentials and invalid URLs without leaking values', () => {
    expect(readConfig(config)).toEqual(config);
    expect(() => readConfig({})).toThrow('Nastavi');
    expect(() => readConfig({ ...config, LEFTOVER_API_URL: 'file:///tmp/test' })).toThrow(
      'Nastavi',
    );
    expect(() => readConfig({ ...config, LEFTOVER_AGENT_EMAIL: 'invalid' })).toThrow('Nastavi');
  });
});

describe('backend client', () => {
  it('loads environment credentials only on the first API call', async () => {
    vi.stubEnv('LEFTOVER_API_URL', config.LEFTOVER_API_URL);
    vi.stubEnv('LEFTOVER_AGENT_EMAIL', config.LEFTOVER_AGENT_EMAIL);
    vi.stubEnv('LEFTOVER_AGENT_PASSWORD', config.LEFTOVER_AGENT_PASSWORD);
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(login())
      .mockResolvedValueOnce(Response.json([]));
    const api = new ApiClient(undefined, fetcher);
    expect(fetcher).not.toHaveBeenCalled();
    expect(await api.request('households')).toEqual([]);
  });

  it('reports missing environment settings without attempting login', async () => {
    vi.stubEnv('LEFTOVER_AGENT_EMAIL', undefined);
    vi.stubEnv('LEFTOVER_AGENT_PASSWORD', undefined);
    const fetcher = vi.fn<typeof fetch>();
    await expect(new ApiClient(undefined, fetcher).request('households')).rejects.toThrow(
      'Za prijavo uporabi e-pošto',
    );
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('logs in once, forwards the JWT and writes through the existing API', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(login())
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(Response.json({ id: 'food' }));
    const api = new ApiClient(config, fetcher);
    await api.request('households');
    await api.request('households/id/food-items', 'POST', { name: 'Riž' });
    expect(fetcher.mock.calls[0][0]).toBe('http://localhost:3000/auth/login');
    expect(JSON.parse(fetcher.mock.calls[0][1]!.body as string)).toEqual({
      email: config.LEFTOVER_AGENT_EMAIL,
      password: config.LEFTOVER_AGENT_PASSWORD,
    });
    expect(fetcher.mock.calls[1][1]!.headers).toHaveProperty(
      'Authorization',
      'Bearer synthetic-token',
    );
    expect(fetcher.mock.calls[2][1]!.body).toBe('{"name":"Riž"}');
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
  it('renews expired JWT once and retries the rejected request', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(login())
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(login())
      .mockResolvedValueOnce(Response.json([]));
    expect(await new ApiClient(config, fetcher).request('households')).toEqual([]);
    expect(fetcher).toHaveBeenCalledTimes(4);
  });
  it.each([400, 403, 404, 500])(
    'reports HTTP %s without forwarding sensitive error bodies',
    async (status) => {
      const fetcher = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(login())
        .mockResolvedValueOnce(new Response('synthetic-secret', { status }));
      await expect(new ApiClient(config, fetcher).request('households')).rejects.toThrow(
        `HTTP ${status}`,
      );
    },
  );
  it('stops after the second unauthorized response', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(login())
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(login())
      .mockResolvedValueOnce(new Response(null, { status: 401 }));
    await expect(new ApiClient(config, fetcher).request('households')).rejects.toThrow('HTTP 401');
    expect(fetcher).toHaveBeenCalledTimes(4);
  });
  it('does not automatically repeat writes after a network error', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(login())
      .mockRejectedValueOnce(new Error('synthetic-secret'));
    await expect(new ApiClient(config, fetcher).request('food', 'POST', {})).rejects.toThrow(
      'Backend ni dosegljiv',
    );
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it('rejects failed login and malformed session responses', async () => {
    const denied = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('synthetic-secret', { status: 401 }));
    await expect(new ApiClient(config, denied).request('households')).rejects.toThrow(
      'Prijava agenta ni uspela',
    );
    const invalid = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({ user: {} }));
    await expect(new ApiClient(config, invalid).request('households')).rejects.toThrow(
      'neveljaven odgovor',
    );
  });
});
