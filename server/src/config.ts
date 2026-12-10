import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readPort(name: string, fallback: number): number {
  const value = process.env[name];
  if (!value) return fallback;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} must be a port number between 1 and 65535, got "${value}"`);
  }
  return port;
}

export const config = {
  host: '127.0.0.1',
  port: readPort('SORREL_API_PORT', 4311),
  dbPath: path.resolve(process.env.SORREL_DB_PATH || path.join(serverRoot, 'data', 'sorrel.db')),
};
