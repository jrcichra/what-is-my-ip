import { test } from "node:test";
import assert from "node:assert/strict";
import { handle } from "../src/index";

const cf = { asOrganization: "Example <ISP>", asn: 64500, country: "US", city: "Springfield" };
const req = (path: string, headers: Record<string, string> = {}) =>
  Object.assign(new Request(`https://x.test${path}`, { headers: { "cf-connecting-ip": "203.0.113.7", ...headers } }), { cf });
const body = async (path: string, h?: Record<string, string>) => (await handle(req(path, h))).text();

test("plain routes", async () => {
  assert.equal(await body("/ip"), "203.0.113.7\n");
  assert.equal(await body("/isp"), "Example <ISP>\n");
  assert.equal(await body("/ip_and_isp"), "203.0.113.7 - Example <ISP>\n");
  assert.equal(await body("/"), "203.0.113.7 - Example <ISP>\n"); // curl
});
test("json has the edge data", async () => {
  const d = await handle(req("/json")).json<Record<string, unknown>>();
  assert.deepEqual([d.ip, d.isp, d.asn, d.country, d.city], ["203.0.113.7", "Example <ISP>", "64500", "US", "Springfield"]);
});
test("browsers get html, escaped", async () => {
  const r = handle(req("/", { accept: "text/html" }));
  assert.match(r.headers.get("content-type")!, /html/);
  const t = await r.text();
  assert.ok(t.includes("Example &#60;ISP&#62;") && !t.includes("<ISP>"));
});
test("exact paths only", async () => {
  assert.equal(handle(req("/ipfoo")).status, 404);
  assert.equal(handle(req("/favicon.ico")).headers.get("content-type"), "image/svg+xml");
});
test("no cf data still answers", async () => {
  const r = handle(new Request("https://x.test/ip_and_isp"));
  assert.equal(await r.text(), "unknown - unknown\n");
});

test("page shows the extra edge data and escapes the browser's own strings", async () => {
  const r = Object.assign(
    new Request("https://x.test/", { headers: { accept: "text/html", "cf-connecting-ip": "2001:db8::1", "user-agent": "<script>x</script>", "accept-language": "de" } }),
    { cf: { ...cf, continent: "EU", isEUCountry: "1", httpProtocol: "HTTP/3", tlsVersion: "TLSv1.3", clientTcpRtt: 12, postalCode: "60311", latitude: "50.11", longitude: "8.68" } },
  );
  const res = handle(r);
  const t = await res.text();
  for (const want of ["IPv6", "AS64500", "Europe · EU member", "HTTP/3", "TLSv1.3", "12 ms to edge", "60311", "50.11, 8.68", "&#60;script&#62;"]) assert.ok(t.includes(want), want);
  assert.ok(!t.includes("<script>x"));
  assert.match(res.headers.get("content-security-policy")!, /script-src 'nonce-/);
  const j = await handle(Object.assign(new Request("https://x.test/json", { headers: { "cf-connecting-ip": "2001:db8::1" } }), { cf: { httpProtocol: "HTTP/3" } })).json<Record<string, unknown>>();
  assert.equal(j.ip_version, "IPv6");
  assert.equal(j.http_protocol, "HTTP/3");
});
