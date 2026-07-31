# 🎟️ PromoCode

PromoCode is a web app to generate batches of unique discount codes (percentage or fixed amount), with CSV export. *(Version française : [README.md](README.md))*

- **100% client-side**: no backend, no account. Generated codes are stored in the browser's `localStorage`.
- **Reliable generation**: configurable length, prefix, quantity and charset, with an option to avoid ambiguous characters (`0`/`O`, `1`/`I`/`L`), guaranteed uniqueness within a batch.
- **Pattern or example code**: instead of a random length, describe the code's shape with a pattern (`AAAA-9999`) or paste an existing code (`SAVE-2026`) whose structure will be reproduced.
- **Bilingual**: interface available in French and English (`/fr`, `/en`).

## Tech stack

- [Next.js](https://nextjs.org) (App Router, Turbopack) + React + TypeScript
- [Tailwind CSS](https://tailwindcss.com) for styling
- [next-intl](https://next-intl.dev) for internationalization
- [Vitest](https://vitest.dev) for unit tests

## Getting started

```bash
npm install
npm run dev
```

The app runs locally on **http://localhost:3200** (a dedicated port to avoid clashing with other local projects).

## Tests

```bash
npm test        # run the Vitest suite once
npm run test:watch
```

Tests cover the code generation logic (`src/lib/promoCode.ts`): format, batch uniqueness, ambiguity-free charset, pattern/example generation, discount value and expiration date validation, CSV export.

## Build

```bash
npm run build
npm run start   # also serves on port 3200
```

## How it works

1. Fill in the prefix (optional), the discount type (percentage or fixed amount) and its value.
2. Choose how many codes to generate, then their shape: either a random length, or a pattern/example code (with a live preview), and an optional expiration date.
3. Click **Generate**: the codes are added to the top of the list, briefly highlighted, and saved in the browser.
4. Copy a code individually, delete it, or export the whole batch as CSV.

All data stays in the browser: clearing local storage or switching browser/device starts fresh.

## Deployment

The app is deployed on [Vercel](https://vercel.com).

## License

© 2026 Riadh MNASRI. All rights reserved.
