# Legacy guide addresses

The September sitemap advertised six English slugs, although the article data
used Russian slugs. The October sitemap correction removed the English entries
without providing redirects. Five now have matching content:

| Former slug under `/guides/` | Current article |
| --- | --- |
| top-10-behance-tags-strategy | kak-pravilno-podbirat-tegi-na-behance |
| how-behance-search-algorithm-works-2026 | algoritmy-poiska-i-rekomendatsij-behance |
| how-to-promote-case-on-behance-without-spam | kak-vyvesti-kejs-v-top-poiska-behance |
| how-to-fix-zero-views-on-behance | 5-oshibok-v-tegakh-iz-za-kotorykh-kejs-ne-vidyat |
| how-to-get-behance-badge-curated | algoritmy-poiska-i-rekomendatsij-behance#curated-galleries |

`behance-seo-vs-instagram-dribbble` has no matching article and retains HTTP 404.
Do not redirect it to the homepage or include it in the canonical sitemap.

Edit `src/seo/legacyGuides.ts`, then build to regenerate
`deploy/nginx-legacy-guides.conf`. The same map handles client-side navigation.
`npm run check:seo` checks destinations, fragments, sitemap exclusion and that
the generated Nginx file matches the map.

## Server installation

The unprivileged application deployment does not change Nginx configuration.
After reviewing and deploying the matching article release, an administrator
must install the generated snippet root-owned, mode 0644, at
`/etc/nginx/snippets/beranked-legacy-guides.conf`. Include it once inside the
BeRanked HTTPS server block in `/etc/nginx/sites-available/domcraft.conf`:

```nginx
include /etc/nginx/snippets/beranked-legacy-guides.conf;
```

Back up the active configuration first. Run `nginx -t`, reload Nginx, and check
all five addresses both with and without a trailing slash. Check HTTP 301,
the intended Location, preserved query parameters, destination HTTP 200, the
curation anchor and HTTP 404 for the unmatched address. Restore the backup if
validation fails. Subsequent redirect-map changes require repeating this step.
Do not include a user-writable generated file directly in the root-owned Nginx
configuration. Ordinary article deployments preserve the installed redirects.
