import { z } from 'zod';

const configSchema = z.object({
  LEFTOVER_API_URL: z
    .url()
    .refine((value) => ['http:', 'https:'].includes(new URL(value).protocol)),
  LEFTOVER_AGENT_EMAIL: z.email(),
  LEFTOVER_AGENT_PASSWORD: z.string().min(1),
});

export type ApiConfig = z.infer<typeof configSchema>;

export function readConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  const parsed = configSchema.safeParse({
    LEFTOVER_API_URL: env.LEFTOVER_API_URL ?? 'http://localhost:3000',
    LEFTOVER_AGENT_EMAIL: env.LEFTOVER_AGENT_EMAIL,
    LEFTOVER_AGENT_PASSWORD: env.LEFTOVER_AGENT_PASSWORD,
  });
  if (!parsed.success) {
    // Never print Zod input values, passwords or tokens.
    throw new BackendError(
      'Nastavi LEFTOVER_API_URL, LEFTOVER_AGENT_EMAIL in LEFTOVER_AGENT_PASSWORD v lokalni projektni .env. Za prijavo uporabi e-pošto, ne prikaznega imena.',
    );
  }
  return parsed.data;
}

export class BackendError extends Error {}

export class ApiClient {
  private token?: string;

  constructor(
    private config?: ApiConfig,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  private async send(
    path: string,
    method: string,
    body?: unknown,
    token?: string,
  ): Promise<Response> {
    this.config ??= readConfig();
    try {
      return await this.fetcher(`${this.config.LEFTOVER_API_URL.replace(/\/$/, '')}/${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(10_000),
        redirect: 'error',
      });
    } catch {
      throw new BackendError('Backend ni dosegljiv ali se ni pravočasno odzval.');
    }
  }

  private async login(): Promise<void> {
    this.config ??= readConfig();
    const response = await this.send('auth/login', 'POST', {
      email: this.config.LEFTOVER_AGENT_EMAIL,
      password: this.config.LEFTOVER_AGENT_PASSWORD,
    });
    if (!response.ok)
      throw new BackendError('Prijava agenta ni uspela. Preveri račun in poverilnice.');
    const session = z.object({ accessToken: z.string().min(1) }).safeParse(await response.json());
    if (!session.success) throw new BackendError('Backend je vrnil neveljaven odgovor prijave.');
    this.token = session.data.accessToken;
  }

  async request(path: string, method = 'GET', body?: unknown): Promise<unknown> {
    if (!this.token) await this.login();
    let response = await this.send(path, method, body, this.token);
    if (response.status === 401) {
      this.token = undefined;
      await this.login();
      response = await this.send(path, method, body, this.token);
    }
    if (!response.ok) {
      // Do not forward arbitrary backend bodies or auth responses to the model.
      throw new BackendError(
        `Backend je zavrnil zahtevo (HTTP ${response.status}). Preveri podatke in članstvo agenta v gospodinjstvu.`,
      );
    }
    return response.json();
  }
}
