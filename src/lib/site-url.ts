const PUBLIC_ORIGIN = "https://www.danangdriverguide.com";

/** Keep development URLs out of public metadata, even if the deployment copied a local .env. */
export function resolveSiteOrigin(configured: string | undefined, production: boolean) {
  try {
    const url = new URL(configured?.trim() || PUBLIC_ORIGIN);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return PUBLIC_ORIGIN;
    const local = ['localhost', '127.0.0.1', '0.0.0.0', '[::1]'].includes(url.hostname) || url.hostname.endsWith('.localhost');
    return production && local ? PUBLIC_ORIGIN : url.origin;
  } catch {
    return PUBLIC_ORIGIN;
  }
}
