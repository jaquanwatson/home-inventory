# 3. Private access over Tailscale, never the public internet

- Status: Accepted
- Date: 2026-12-02

## Context

The app holds a list of everything valuable in a home, where it is, serial numbers and photos
of receipts. Exposed publicly, it would be a burglar's shopping list. It still needs to be reachable
from a phone, both at home and away, and installing it to the home screen as a PWA requires HTTPS.

Options considered:

1. **Public internet** (port forwarding or a reverse proxy, with a domain and Let's Encrypt).
2. **LAN only** (http://192.168.x.x:3000).
3. **VPN mesh: Tailscale**, using Tailscale Serve for HTTPS on the tailnet.

## Decision

Reach the app only through **Tailscale**. In `compose.yaml` a `tailscale` container joins the
tailnet, and **Tailscale Serve** terminates HTTPS on `https://<hostname>.<tailnet>.ts.net` with an
automatically issued certificate. The app container shares that container's network namespace and
listens on `127.0.0.1` only: it publishes no host ports and isn't reachable from the LAN.
Funnel (Tailscale's public sharing) is explicitly disabled in `tailscale/serve.json`.

The app still has its own password (defense in depth): every device on the tailnet can reach it,
and a lost phone shouldn't mean open access.

## Consequences

- Nothing to port-forward, no public DNS, and no exposure to internet-wide scanning.
- Real HTTPS, so the PWA installs, cookies are `Secure`, and the camera input works.
- Works away from home with no extra setup beyond the Tailscale app on the phone.
- Depends on Tailscale's coordination service. The data never passes through it (connections are
  peer-to-peer and end-to-end encrypted), but if Tailscale is down, a new device can't join.
- Requires MagicDNS and HTTPS certificates to be enabled in the tailnet's admin console.
- Anyone the tailnet is shared with can reach the login page; use Tailscale ACLs if the tailnet
  has other people on it.
