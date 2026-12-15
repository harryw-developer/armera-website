#!/bin/sh
# Builds the site and publishes it.
#
#   armera-website  — the Cloudflare Worker that serves the site, including /admin
#   docs/           — the public pages only, for GitHub Pages (no admin, and
#                     GitHub cannot send security headers, so it is a mirror
#                     at best — retire it at launch)
#
# Both read content and files from armera-api, which is data only.
#
#   ./deploy.sh                 pre-launch: search engines are kept out
#   INDEXABLE=1 SITE_URL=https://www.armera.co.uk ./deploy.sh     the launch build
set -e
cd "$(dirname "$0")"

API=${API:-https://armera-api.harry-01f.workers.dev}

echo "— building —"
rm -rf cloudflare/site/public
INCLUDE_ADMIN=1 DATA_URL="$API" OUT_DIR=cloudflare/site/public node build.mjs

echo "— publishing to Cloudflare —"
(cd cloudflare/site && npx -y wrangler@latest deploy)

echo "— checking the printed QR code addresses on the live site —"
# Each must end, after any forwarding, on a page that answers properly.
LIVE=${LIVE:-https://armera.hayesbrow.com}
sleep 15
bad=0
grep -v '^#' data/qr-codes.txt | awk 'NF{print $1}' | while read -r path; do
  out=$(curl -s -o /dev/null -L --max-redirs 3 -w '%{http_code} %{url_effective}' -A 'Mozilla/5.0 armera-qr-check' "$LIVE$path")
  case "$out" in
    200*) echo "  ok   $path  ->  ${out#200 }" ;;
    *)    echo "  FAIL $path  ->  $out"; echo fail > /tmp/armera-qr-fail ;;
  esac
done
if [ -f /tmp/armera-qr-fail ]; then rm -f /tmp/armera-qr-fail; echo "!! A printed QR code address is NOT working on $LIVE. Fix data/redirects.txt and deploy again."; exit 1; fi

echo "— checking that every page on the site opens —"
# Each page in the sitemap must answer directly: not an error, and not a
# forward to somewhere else (which is how an endless loop would show up).
rm -f /tmp/armera-page-fail
grep -o '<loc>[^<]*</loc>' cloudflare/site/public/sitemap.xml | sed 's#<loc>https\{0,1\}://[^/]*##; s#</loc>##' | while read -r path; do
  # A page can answer with an error for a minute while a publish spreads, so
  # one that fails is given three more tries, twenty seconds apart.
  code=000
  for try in 1 2 3 4; do
    # a slow answer counts as a failed try, not a reason to stop the whole check
    code=$(curl -s -o /dev/null --max-time 20 -w '%{http_code}' -A 'Mozilla/5.0 armera-page-check' "$LIVE$path" || true)
    [ "$code" = "200" ] && break
    [ "$try" = 4 ] || sleep 20
  done
  [ "$code" = "200" ] || { echo "  FAIL $code $path"; echo fail > /tmp/armera-page-fail; }
done
if [ -f /tmp/armera-page-fail ]; then rm -f /tmp/armera-page-fail; echo "!! One or more pages are NOT opening on $LIVE."; exit 1; fi
echo "  every page in the sitemap opens"

echo "— building for GitHub Pages (public pages only) —"
DATA_URL="$API" BASE_PATH=/armera-website node build.mjs
echo "docs/ rebuilt — commit and push to publish"
