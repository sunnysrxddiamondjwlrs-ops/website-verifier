import dns from 'node:dns';
import { env } from '@/config/env';
import { logger } from '@/config/logger';

/**
 * Overrides Node's DNS resolvers when `DNS_SERVERS` is configured.
 *
 * Node resolves SRV records (used by `mongodb+srv://`) through its bundled
 * c-ares resolver rather than the OS resolver. On some Windows/VPN setups
 * c-ares fails to read the system DNS config and defaults to `127.0.0.1`,
 * causing every SRV lookup to fail with ECONNREFUSED. Pointing it at a known
 * public resolver (e.g. 8.8.8.8) fixes this without touching the OS.
 *
 * Must be called before any DNS-dependent work (database, outbound HTTP).
 */
export const configureDns = (): void => {
  if (env.dnsServers.length === 0) {
    return;
  }

  dns.setServers(env.dnsServers);
  logger.info(`DNS resolvers overridden: ${env.dnsServers.join(', ')}`);
};
