import type { info } from "./index";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const CONTINENTS: Record<string, string> = { AF: "Africa", AN: "Antarctica", AS: "Asia", EU: "Europe", NA: "North America", OC: "Oceania", SA: "South America" };

type Data = ReturnType<typeof info>;

const CSS = `
:root{color-scheme:light dark;--bg:#f5f6f8;--card:#fff;--fg:#14171f;--mut:#667085;--line:#e4e7ec;--acc:#2563eb;--accbg:#eff4ff}
@media(prefers-color-scheme:dark){:root{--bg:#0d1017;--card:#161a23;--fg:#e8ebf2;--mut:#98a2b3;--line:#262c39;--acc:#7aa2ff;--accbg:#1a2338}}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;grid-template-columns:minmax(0,1fr);place-items:center;padding:1.25rem;background:var(--bg);color:var(--fg);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{width:100%;max-width:40rem;min-width:0}
.card{background:var(--card);border:1px solid var(--line);border-radius:1rem;padding:1.75rem;box-shadow:0 1px 2px #0000000d}
.label{font-size:.8rem;letter-spacing:.06em;text-transform:uppercase;color:var(--mut);margin:0 0 .35rem}
.ip{display:flex;gap:.75rem;align-items:center;flex-wrap:wrap}
.ip code{font:600 clamp(1.5rem,6vw,2.4rem)/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;word-break:break-all}
button{font:inherit;font-size:.85rem;padding:.35rem .8rem;border-radius:.5rem;border:1px solid var(--line);background:var(--accbg);color:var(--acc);cursor:pointer}
button:hover{border-color:var(--acc)}
.isp{margin:.6rem 0 0;font-size:1.15rem}
.pill{display:inline-block;margin-left:.4rem;padding:.05rem .55rem;border-radius:99px;background:var(--accbg);color:var(--acc);font-size:.8rem;vertical-align:middle}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(12rem,1fr));gap:.75rem;margin:1.5rem 0 0}
.wide{grid-column:1/-1}
.tile{border:1px solid var(--line);border-radius:.75rem;padding:.7rem .9rem}
.tile .label{margin:0}
.tile div:last-child{font-weight:550;overflow-wrap:anywhere}
h2{font-size:.8rem;letter-spacing:.06em;text-transform:uppercase;color:var(--mut);margin:1.75rem 0 .6rem;font-weight:500}
.grid{margin:0}
pre{white-space:pre-wrap;overflow-wrap:anywhere;margin:0;padding:.85rem 1rem;border-radius:.75rem;background:var(--bg);border:1px solid var(--line);overflow-x:auto;font:.85rem/1.7 ui-monospace,SFMono-Regular,Menlo,monospace}
pre a{color:inherit;text-decoration:none}pre a:hover{color:var(--acc)}
`;

export function page(d: Data, origin: string, nonce: string): string {
  const where = [d.city, d.region, d.country].filter(Boolean).map((v) => esc(v!)).join(", ");
  const coords = d.latitude && d.longitude ? `${Number(d.latitude).toFixed(2)}, ${Number(d.longitude).toFixed(2)}` : "";
  const group = (title: string, rows: [string, string | undefined | false, boolean?][]) => {
    const t = rows
      .filter(([, v]) => v)
      .map(([k, v, w]) => `<div class="tile${w ? " wide" : ""}"><div class="label">${k}</div><div>${v}</div></div>`)
      .join("");
    return t ? `<h2>${title}</h2><div class="grid">${t}</div>` : "";
  };
  const tiles =
    group("Location (approximate)", [
      ["Place", where],
      ["Continent", d.continent && esc(CONTINENTS[d.continent] ?? d.continent) + (d.eu ? " · EU member" : "")],
      ["Postal code", d.postal_code && esc(d.postal_code)],
      ["Coordinates", coords && esc(coords)],
      ["Time zone", d.timezone && esc(d.timezone)],
    ]) +
    group("Connection", [
      ["Protocol", d.http_protocol && esc(d.http_protocol)],
      ["TLS", d.tls_version && esc(d.tls_version)],
      ["Cipher", d.tls_cipher && esc(d.tls_cipher), true],
      ["Round trip", d.tcp_rtt_ms && `${esc(d.tcp_rtt_ms)} ms to edge`],
      ["Cloudflare edge", d.colo && esc(d.colo)],
    ]) +
    group("Your browser", [
      ["Languages", d.languages && esc(d.languages), true],
      ["User agent", d.user_agent && esc(d.user_agent), true],
    ]);
  const host = esc(origin);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.ip)} · what is my ip</title><link rel="icon" href="/favicon.ico"><style>${CSS}</style></head><body><main><div class="card">
<p class="label">Your IP address</p>
<div class="ip"><code id="ip">${esc(d.ip)}</code><button id="copy" type="button">Copy</button></div>
<p class="isp">${esc(d.isp)}${d.asn ? `<span class="pill">AS${esc(d.asn)}</span>` : ""}${d.ip_version ? `<span class="pill">${d.ip_version}</span>` : ""}</p>
${tiles}
<h2>From a terminal</h2>
<pre><a href="/ip">curl ${host}/ip</a>
<a href="/isp">curl ${host}/isp</a>
<a href="/ip_and_isp">curl ${host}/ip_and_isp</a>
<a href="/json">curl ${host}/json</a></pre>
</div></main>
<script nonce="${nonce}">const b=document.getElementById("copy");b.onclick=async()=>{try{await navigator.clipboard.writeText(document.getElementById("ip").textContent);b.textContent="Copied ✓"}catch{b.textContent="Press Ctrl+C"}setTimeout(()=>b.textContent="Copy",1500)}</script>
</body></html>`;
}
