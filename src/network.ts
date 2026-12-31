import { randomBytes, timingSafeEqual } from 'node:crypto';
import os from 'node:os';

const VIRTUAL = /vethernet|wsl|virtualbox|vmware|docker|hyper-v|loopback|tailscale|zerotier/i;

/** IPv4 addresses of this computer in its networks, the most likely home network first. */
export function networkAddresses(all = os.networkInterfaces()): string[] {
  return Object.entries(all)
    .flatMap(([name, list = []]) => list.filter((a) => a.family === 'IPv4' && !a.internal).map((a) => ({ name, address: a.address })))
    .sort((a, b) => rank(a) - rank(b))
    .map((a) => a.address);
}

const rank = (a: { name: string; address: string }): number =>
  (VIRTUAL.test(a.name) ? 4 : 0) + (a.address.startsWith('169.254.') ? 2 : 0) + (a.address.startsWith('192.168.') ? 0 : 1);

export const isThisComputer = (address = ''): boolean => /^(::ffff:)?127\./.test(address) || address === '::1';

export const newKey = (): string => randomBytes(16).toString('hex');

export function sameKey(given: string | null | undefined, key: string): boolean {
  const a = Buffer.from(given ?? ''), b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}
