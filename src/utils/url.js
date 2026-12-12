/**
 * API URL Normalization & Loopback Helpers
 * Pure string/regex implementation (no WHATWG URL setters) so it runs identically
 * in Hermes (React Native), Web browsers, and Node.js.
 */

export const DEFAULT_BACKEND_PORT = 3000;

const parseHttpUrlParts = (rawUrl) => {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z\d+\-.]*):\/\//);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme !== 'http' && scheme !== 'https') {
      return null;
    }
  }

  const withScheme = schemeMatch ? trimmed : `http://${trimmed}`;
  const parts = withScheme.match(/^(https?):\/\/([^/?#]+)([^?#]*)/i);
  if (!parts) return null;

  const protocol = parts[1].toLowerCase();
  const authority = parts[2];
  const rawPath = parts[3] || '';

  // Reject userinfo or malformed empty authority
  if (!authority || authority.includes('@')) return null;

  let hostname = authority;
  let port = '';

  if (authority.startsWith('[')) {
    const bracketEnd = authority.indexOf(']');
    if (bracketEnd === -1) return null;
    hostname = authority.slice(0, bracketEnd + 1).toLowerCase();
    const afterBracket = authority.slice(bracketEnd + 1);
    if (afterBracket) {
      const portMatch = afterBracket.match(/^:(\d{1,5})$/);
      if (!portMatch) return null;
      port = portMatch[1];
    }
  } else {
    const colonCount = (authority.match(/:/g) || []).length;
    if (colonCount > 1) return null;
    if (colonCount === 1) {
      const idx = authority.indexOf(':');
      hostname = authority.slice(0, idx).toLowerCase();
      port = authority.slice(idx + 1);
      if (!hostname || !/^\d{1,5}$/.test(port)) return null;
    } else {
      hostname = authority.toLowerCase();
    }
  }

  return { protocol, hostname, port, rawPath };
};

/**
 * Normalize user- or .env-provided API base URLs so partial inputs such as:
 * - "127.0.0.1"
 * - "127.0.0.1:3000"
 * - "http://127.0.0.1:3000"
 * - "http://127.0.0.1:3000/"
 * always resolve cleanly to "<scheme>://<host>:<port>/api".
 */
export const normalizeApiUrl = (rawUrl, defaultPort = DEFAULT_BACKEND_PORT) => {
  const parsed = parseHttpUrlParts(rawUrl);
  if (!parsed) return '';

  const isIpv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname);
  const resolvedPort =
    !parsed.port &&
    parsed.protocol === 'http' &&
    (parsed.hostname === 'localhost' || isIpv4)
      ? String(defaultPort)
      : parsed.port;

  const cleanPath = parsed.rawPath.replace(/\/+$/, '');
  const apiPath = !cleanPath || cleanPath === '/' ? '/api' : cleanPath;
  const portSegment = resolvedPort ? `:${resolvedPort}` : '';

  return `${parsed.protocol}://${parsed.hostname}${portSegment}${apiPath}`;
};

/**
 * Check whether an API URL points to phone/USB/emulator loopback addresses
 * rather than a remote Wi-Fi LAN IP.
 */
export const isLoopbackApiUrl = (url) => {
  const normalized = normalizeApiUrl(url);
  if (!normalized) return false;
  const parsed = parseHttpUrlParts(normalized);
  if (!parsed) return false;
  return (
    parsed.hostname === '127.0.0.1' ||
    parsed.hostname === 'localhost' ||
    parsed.hostname === '10.0.2.2'
  );
};
