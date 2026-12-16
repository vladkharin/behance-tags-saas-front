# Browser API on the website origin

Before releasing the client, install deploy/reliability/beranked-observability.conf in the nginx http context and deploy/nginx-browser-api.conf as a root-owned snippet. Include the latter only in the HTTPS server for beranked.domcraft.digital alongside beranked-network.conf. Do not serve a mutable checkout from nginx. Back up the current files, check nginx -t, then reload gracefully. A rollback must restore the previous client first and allow old open tabs to drain before removing the route.

Verify /api/billing/availability returns the same JSON as the API host, /api/auth/me returns 401 to a guest, and the website rejects payment callbacks with JSON 404. Responses are private and non-cacheable. Provider callbacks and redirect URLs stay on the original API host. The site uses the existing bearer token. On the site use the document’s same-origin credentials mode to allow connection reuse. The front proxy must strip Cookie and Set-Cookie in both directions. No automatic redirects or replay of writes. Only the read of billing availability retries once after transient failure.

This reduces independent connection setup and browser preflights. It cannot solve a TCP timeout before the first page is delivered. Compare time to connect, TLS completion and first byte separately when investigating availability.
