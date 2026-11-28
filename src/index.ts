const ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><path d="M16 0C7.163 0 0 7.163 0 16s7.163 16 16 16 16-7.163 16-16S24.837 0 16 0zm0 29C8.929 29 3 23.071 3 16S8.929 3 16 3s13 4.929 13 13-4.929 13-13 13zm-1.5-9.5v-5h-1v5h-5v1h5v5h1v-5h5v-1h-5z"/></svg>`;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const text = (s: string) => new Response(`${s}\n`, { headers: { "content-type": "text/plain; charset=utf-8" } });

// Everything comes from Cloudflare's own edge data (request.cf); no external lookups.
export function info(req: Request) {
  const cf = (req as { cf?: Record<string, unknown> }).cf ?? {};
  const s = (k: string) => (cf[k] == null ? undefined : String(cf[k]));
  return {
    ip: req.headers.get("cf-connecting-ip") ?? "unknown",
    isp: s("asOrganization") ?? "unknown",
    asn: s("asn"),
    country: s("country"),
    region: s("region"),
    city: s("city"),
    timezone: s("timezone"),
    colo: s("colo"),
  };
}

const LINKS = ["/ip", "/isp", "/ip_and_isp", "/json"];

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
  const rows = Object.entries(d)
    .filter(([k, v]) => v && k !== "ip" && k !== "isp")
    .map(([k, v]) => `<tr><th>${k}</th><td>${esc(String(v))}</td></tr>`)
    .join("");
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.ip)}</title><link rel="icon" href="/favicon.ico"><style>body{font:16px system-ui;max-width:32rem;margin:3rem auto;padding:0 1rem}th{text-align:left;padding-right:1rem;color:#666}</style></head><body><h1>${esc(d.ip)}</h1><h2>${esc(d.isp)}</h2><table>${rows}</table><p>${LINKS.map((l) => `<a href="${l}">${l}</a>`).join(" · ")}</p></body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8" } },
  );
}

export default { fetch: (req: Request) => handle(req) };
