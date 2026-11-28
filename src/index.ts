const ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><path d="M16 0C7.163 0 0 7.163 0 16s7.163 16 16 16 16-7.163 16-16S24.837 0 16 0zm0 29C8.929 29 3 23.071 3 16S8.929 3 16 3s13 4.929 13 13-4.929 13-13 13zm-1.5-9.5v-5h-1v5h-5v1h5v5h1v-5h5v-1h-5z"/></svg>`;

import { page } from "./page";

const text = (s: string) => new Response(`${s}\n`, { headers: { "content-type": "text/plain; charset=utf-8" } });

// Everything comes from Cloudflare's own edge data (request.cf) and the request headers; no external lookups.
export function info(req: Request) {
  const cf = (req as { cf?: Record<string, unknown> }).cf ?? {};
  const s = (k: string) => (cf[k] == null || cf[k] === "" ? undefined : String(cf[k]));
  const ip = req.headers.get("cf-connecting-ip") ?? "unknown";
  const h = (k: string) => req.headers.get(k) ?? undefined;
  return {
    ip,
    ip_version: ip.includes(":") ? "IPv6" : ip.includes(".") ? "IPv4" : undefined,
    isp: s("asOrganization") ?? "unknown",
    asn: s("asn"),
    continent: s("continent"),
    country: s("country"),
    eu: cf.isEUCountry === "1" || cf.isEUCountry === true ? true : undefined,
    region: s("region"),
    city: s("city"),
    postal_code: s("postalCode"),
    metro_code: s("metroCode"),
    latitude: s("latitude"),
    longitude: s("longitude"),
    timezone: s("timezone"),
    colo: s("colo"),
    http_protocol: s("httpProtocol"),
    tls_version: s("tlsVersion"),
    tls_cipher: s("tlsCipher"),
    tcp_rtt_ms: s("clientTcpRtt"),
    user_agent: h("user-agent"),
    languages: h("accept-language"),
  };
}

export function handle(req: Request): Response {
  const { pathname } = new URL(req.url);
  const d = info(req);
  switch (pathname) {
    case "/ip":
      return text(d.ip);
    case "/isp":
      return text(d.isp);
    case "/ip_and_isp":
      return text(`${d.ip} - ${d.isp}`);
    case "/json":
      return Response.json(d);
    case "/favicon.ico":
      return new Response(ICON, { headers: { "content-type": "image/svg+xml" } });
    case "/":
      break;
    default:
      return new Response("Not found\n", { status: 404 });
  }
  if (!(req.headers.get("accept") ?? "").includes("text/html")) return text(`${d.ip} - ${d.isp}`);
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(12))));
  return new Response(page(d, new URL(req.url).origin, nonce), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; img-src 'self'; base-uri 'none'; form-action 'none'`,
    },
  });
}

export default { fetch: (req: Request) => handle(req) };
