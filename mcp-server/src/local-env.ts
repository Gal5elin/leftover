import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const localEnvPath = fileURLToPath(new URL('../../.env', import.meta.url));
const keys = ['LEFTOVER_API_URL', 'LEFTOVER_AGENT_EMAIL', 'LEFTOVER_AGENT_PASSWORD'] as const;

export function loadLocalEnv(path = localEnvPath): void {
  let values: ReturnType<typeof parseEnv>;
  try {
    values = parseEnv(readFileSync(path, 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
    // Never print file contents, parsed values or the original exception.
    throw new Error('Lokalne .env ni mogoče naložiti. Preveri pravice dostopa.');
  }
  for (const key of keys) {
    // Local settings win over stale exports from a previous terminal session.
    if (values[key] !== undefined) process.env[key] = values[key];
  }
}
