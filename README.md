# EverythingETFs.com

Static site for every U.S.-listed ETF. GitHub Actions fetches fresh data, builds `dist/` and deploys to GitHub Pages (weekday evenings plus a daily morning run, and on every push).

- `scripts/fetch-data.mjs` pulls the ETF universe and market data into `data/`
- `scripts/build.mjs` writes every page into `dist/`
- `content/guides.json` holds the guides
- `assets/` holds CSS, JS and images
