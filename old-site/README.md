# Saʿy has moved to https://saay-app.github.io/

This is the old address's page (it was adhilsaeem.github.io/quran-arabic). It forwards visitors to the new address and
takes their saved progress along (`?carry=…`, read by `src/lib/carry.ts` in the app). `sw.js` replaces the old app's
service worker so the old cached app stops loading. Publish it with GitHub Pages: deploy from branch `main`, root.
