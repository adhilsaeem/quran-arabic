# Quran Arabic

Learn Arabic through the words of the Quran. React + Vite + TypeScript, fully static.

- `npm run dev` — start; `npm run build` — production build
- `node scripts/fetch-quran.mjs` then `node scripts/build-data.mjs` — regenerate `public/data/`
  (morphology: Quranic Arabic Corpus via mustafa0x/quran-morphology (GPL); words/translation: quran.com API)
- Illustrations: `scripts/emoji-map.mjs` (root → emoji); add SVGs later.
