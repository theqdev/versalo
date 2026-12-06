# Versalo landing page

One-page landing page for Versalo, a fictional Shopify translation app. Built with [Astro](https://astro.build) as a static site: no client framework, one small inline script for the signup form.

## Run it

Needs Node 22 (`nvm use` reads `.nvmrc`).

```sh
npm install
npm run dev       # http://localhost:3000
npm run build     # static output in dist/
npm run preview   # serve dist/
```

## Deploy

Any static host works. Build command `npm run build`, output folder `dist`.

Set `SITE_URL` to the public address (for example `https://versalo.pages.dev`) so the canonical link and Open Graph URLs point at it. The fallback lives in `astro.config.mjs`.

## What's where

| Path | What |
| --- | --- |
| `src/pages/index.astro` | The page, title and meta description |
| `src/layouts/BaseLayout.astro` | `<head>`: canonical, Open Graph, `dataLayer` setup, font preload |
| `src/components/` | Header, Hero, Benefits, Pricing, SignupForm, Footer |
| `src/components/SignupForm.astro` | Validation, inline errors, success state, `generate_lead` push |
| `public/og-image.png` | 1200×630 share image, rendered from `scripts/og-image.html` |
| `scripts/check.sh` | Headless checks of the built page against the brief |

## Signup tracking

On a valid submit the form shows a success message without reloading and runs:

```js
window.dataLayer.push({event: "generate_lead", plan: "starter"})
```

`window.dataLayer` is created in `<head>`, so the push works with or without a tag manager on the page.
