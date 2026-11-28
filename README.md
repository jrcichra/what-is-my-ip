# what-is-my-ip

Cloudflare Worker that returns your IP address and ISP, straight from Cloudflare's edge data (no external lookups, no storage).

| Path | Result |
|---|---|
| `/` | Page in a browser, `ip - isp` for curl |
| `/ip`, `/isp`, `/ip_and_isp` | Plain text |
| `/json` | ip, isp, asn, country, region, city, timezone, colo |

```bash
npm install && npm test
npx wrangler deploy
```

## Deploys

Pushes to `main` deploy automatically (Cloudflare Workers Builds). `npm test` runs in GitHub Actions on every push.
