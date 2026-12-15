# Canonical public HTML addresses

`src/seo/metadata.ts` generates `deploy/nginx-public-canonical.conf` from
`getSitemapEntries()` during the build. `npm run check:seo` requires an exact
byte match, the complete alias set, fixed-origin redirects, and the home/file/
method guards. The 26 public pages include `/behance-tag-generator`,
`/behance-title-generator`, `/behance-description-generator`,
`/behance-cover-checker`, `/behance-project-audit` and `/behance-competitor-analysis`.
They have 76 aliases in total. The homepage has
`/index.html`. Each other page has `.html`, trailing `/` and `/index.html`
aliases. The list excludes auth, demo,
admin, assets, downloads, error pages and unknown paths.

The snippet redirects GET/HEAD only. A missing canonical HTML file remains 404,
including when an old directory index survives; other methods are 405 only when
the canonical file exists. Locations use the fixed HTTPS origin and preserve
`$is_args$args`, never the incoming Host. The `/index.html` original-request guard
is essential: Nginx also resolves `/` internally to this file, and an unconditional
redirect there would loop the homepage. Do not remove or generalize these guards.

## Root-owned installation

The ordinary unprivileged frontend deployment does not install this configuration
or gain new privileges. First review/deploy the matching public HTML release,
and coordinate with existing deployments. Hold the normal locks in the same order:

1. `/home/vladkharin/.cache/beranked-frontend-deploy/deploy.lock`.
2. `/home/vladkharin/.beranked-build.lock`.

Keep them through installation, validation, graceful reload and checks. Resolve
the real active vhost behind `sites-enabled`, compare it with the reviewed current
version and back up that file plus the prior canonical snippet, if present. Do
not overwrite unrelated or concurrent vhost edits with an older captured file.

An administrator installs the reviewed generated snippet root-owned, mode 0644,
at `/etc/nginx/snippets/beranked-public-canonical.conf`. Add it once immediately
after the existing legacy snippet inside the existing BeRanked HTTPS server
block, preserving its TLS, document root, security/error handling and all other
vhosts. In that same block enable `gzip_vary on`:

```nginx
include /etc/nginx/snippets/beranked-legacy-guides.conf;
include /etc/nginx/snippets/beranked-public-canonical.conf;
gzip_vary on;
```

Never include a user-writable repository file directly from root-owned Nginx.
Do not change global logging, global compression, proxies, other services or
the deployment wrapper. Future changes to the route list need this separate
reviewed installation; a normal article release preserves installed snippets.

Run `nginx -t` against the actual installed production Nginx before a graceful
reload. Check all 76 alias responses and query-preserving Locations, all 26 clean
pages, the homepage without a redirect loop, all 10 legacy aliases, an unknown
404, 404 when the canonical file is missing, non-GET behaviour, gzip/Vary, auth/demo/admin, assets and
downloads. Compare protected application/container/resource/proxy state and
unrelated vhost blocks with the before snapshot. Local routing tests on another
Nginx version do not replace production syntax and response checks.

If syntax or checks fail, restore only the backed-up vhost/canonical-snippet pair,
run `nginx -t`, then gracefully reload. Do not restart Docker, touch volumes/DB/
queues or modify the unchanged legacy snippet. Keep proxy/VPN running throughout.
