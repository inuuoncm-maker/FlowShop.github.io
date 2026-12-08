# Song submission backend (Cloudflare Workers + D1)

The static GitHub Pages site cannot execute a backend. This Worker accepts song-submission JSON and stores it in a private Cloudflare D1 database. It does not expose a public endpoint for reading submissions and does not send email notifications.

## Deploy

1. Install Node.js and Wrangler: `npm install --global wrangler`, then authenticate with `wrangler login`.
2. Create the D1 database: `wrangler d1 create flow-song-submissions`.
3. Copy the returned database ID into `wrangler.toml`, replacing `REPLACE_WITH_D1_DATABASE_ID`.
4. Create the table: `wrangler d1 execute flow-song-submissions --remote --file=schema.sql`.
5. Deploy from this repository directory: `wrangler deploy`.
6. Copy the deployed `workers.dev` URL into `WORKER_URL` in `submit.html`, replacing the placeholder, then commit that change and publish the GitHub Pages site.
7. Open `https://inuuoncm-maker.github.io/FlowShop.github.io/submit.html` and submit a test entry. Submissions are stored in D1; inspect them with `wrangler d1 execute flow-song-submissions --remote --command="SELECT id, artist, title, created_at FROM submissions ORDER BY id DESC LIMIT 20"`.

If you use a custom domain or a different Pages origin, update `ALLOWED_ORIGIN` in `wrangler.toml` to the exact origin (scheme + hostname, no path), then deploy again. Keep D1 credentials private. The form only accepts HTTPS audio/cover links; it does not upload files. Add Turnstile or another stronger anti-spam control before promoting the public form. A successful form response confirms database storage, not review or acceptance by the label.
