// Pure IPv4 CIDR maths. No network calls.
export interface CidrResult {
  network: string;
  broadcast: string;
  mask: string;
  firstHost: string;
  lastHost: string;
  usableHosts: number;
  prefix: number;
}

const toIp = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");

export function parseCidr(input: string): CidrResult | { error: string } {
  const m = input.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
  if (!m) return { error: "Use the form a.b.c.d/nn, for example 10.20.0.0/22." };
  const octets = m.slice(1, 5).map(Number);
  const prefix = Number(m[5]);
  if (octets.some((o) => o > 255) || prefix > 32) return { error: "Octets must be 0-255 and the prefix 0-32." };
  const ip = octets.reduce((acc, o) => ((acc << 8) | o) >>> 0, 0);
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const network = (ip & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const size = 2 ** (32 - prefix);
  // /31 (RFC 3021) and /32 have no network/broadcast reservation.
  const usableHosts = prefix >= 31 ? size : size - 2;
  const firstHost = prefix >= 31 ? network : network + 1;
  const lastHost = prefix >= 31 ? broadcast : broadcast - 1;
  return { network: toIp(network), broadcast: toIp(broadcast), mask: toIp(mask), firstHost: toIp(firstHost), lastHost: toIp(lastHost), usableHosts, prefix };
}
