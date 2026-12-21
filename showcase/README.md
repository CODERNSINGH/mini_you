# MiniU showcase

A small React + Vite site that walks through the MiniU app: every screen with an explanation, how an email becomes a push notification, the mini agents, the stack, and the mascot Mini.

```bash
cd showcase
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/ (deploy anywhere: Render static site, Netlify, GitHub Pages)
```

## What's inside

| File | Purpose |
|---|---|
| `src/content.ts` | All the text: screens, features, agents, flow, stack. Edit copy here |
| `src/App.tsx` | Page sections (hero, features, screen tour, how it works, Meet Mini, stack) |
| `src/Mascot.tsx` | Mini, ported from `mobile/src/components/Mascot.tsx` (same SVG, web tags, CSS bob) |
| `src/styles.css` | Same colour tokens as the app: cream canvas, ink outlines, hard shadows |
| `public/screens/` | Screenshots from `docs/screenshots` (taken from the app's live demo in Chrome) |

The screen tour can also be driven with the ← → arrow keys.
