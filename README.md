# clickbeat

Free online metronome for [clickbeat.app](https://clickbeat.app): Web Audio timing, visual pulse, tap tempo. Built with [Astro](https://astro.build), TypeScript, and Tailwind CSS.

## Develop

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

Static output is written to `dist/`.

## Deploy (clickbeat.app)

Use any static host pointing at `dist/` after `npm run build`.

### Cloudflare Pages

1. Connect the Git repository in the Cloudflare dashboard.
2. **Build command:** `npm run build`
3. **Build output directory:** `dist`
4. **Environment:** Node 22+ (matches `package.json` `engines`).
5. After the first deploy, set the custom domain **clickbeat.app** and enable HTTPS.

Optional: set **`site`** in [astro.config.mjs](./astro.config.mjs) if the canonical URL ever differs (already `https://clickbeat.app` for sitemaps and meta).

### Netlify / Vercel

- Build: `npm run build`
- Publish dir: `dist`

## Repository CI

A GitHub Actions workflow runs `npm ci` and `npm run build` on push and pull requests so `main` stays green.
