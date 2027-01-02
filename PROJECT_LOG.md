# Project log · Saʿy (Quran Arabic)

A running record of what has been built, how to work on the project, and what is left. Update it with every change.

Live sites: https://quran-arabic.pages.dev/ (Cloudflare Pages; the only host: Share button and link preview point here). Admin (problem reports): https://quran-arabic-reports.quran-arabic-reports.workers.dev/admin/. GitHub Pages (adhilsaeem.github.io/quran-arabic) was turned off on 2027-01-01; the planned https://saay-app.github.io/ was never set up (see Known issues) · Repo: https://github.com/adhilsaeem/quran-arabic (public). Share: the link shows a preview card in chat apps (Open Graph tags in `index.html`, `public/og.jpg`); Profile has a Share row

## Status (2027-01-02)

| Area | State |
|---|---|
| Navigation | No tab bar. iOS-style bar: on Home, search (→ Words), Night/Parchment switch and profile avatar on the right; elsewhere a back chevron with the previous screen's name ("‹ Home", "‹ Words") and the theme switch. Mute lives in Profile → Settings |
| Course | No lesson path. Home = the سَعْي wordmark with the date and Hijri date (Umm al-Qurā, via `Intl`) over a girih band; a hero card “You understand N% of the Quran’s words” with a gold ring and the verse of the day (`verseOfDay` in the engine: a 3–10-word verse with the most words you know, the same all day; al-Fātiḥa 1:2 for beginners; known words underlined in gold, the rest dimmed, every word tappable); a row streak · XP today · level (each opens Profile); a gold Continue button fixed at the bottom that names the next step (“2 new words · جَنَّة garden”, “Grammar · …”, “Prayer · …”, “12 words to review”). Fits iPhone SE without scrolling. Play opens a swipe feed of sets (~14 cards) built by `src/lib/engine.ts` from one stream: 1,200 Quran words (91% of the Quran's text), 10 grammar steps, form lessons and 31 prayer & dua steps, in `curriculum.json` order |
| Word order | Every word first in its basic form (singular noun, "he did" verb), then its family right away: up to 2 of its forms after it (يَوْم → ٱلْيَوْم, أَيَّام), each card showing how the form is built (وَ "and" + ٱلْ "the" + يَوْم "day"). Words written with the same letters (مَا what / مَا not, مِن / مَن, إِنَّ / إِن, عَلِمَ / عِلْم / عَلَّمَ; 59 groups) come in the same lesson with a "Same letters, different words" card (each word with a few words of a verse around it) and a "what does the highlighted word mean here?" verse check. Little words that share an English meaning (لَا / مَا / لَمْ / لَنْ "not", إِذَا / إِذْ / لَمَّا / مَتَى "when", مِن / عَن, أَن / أَنَّ, أَوْ / أَمْ… 11 groups) each have their own gloss ("did not", "will never", "back when") and a note on when it is used with a short Quran example, shown on the word card; when a second one comes, a "Same meaning, different words" card puts them side by side, then a verse check. 25 words with clearly different meanings (ءَايَة sign / verse, دِين religion / judgment, جَنَّة garden / Paradise, لِسان tongue / language…) get a "One word, different meanings" card, one verse per meaning. Phases: first nouns → little words → more nouns → first verbs → the rest by frequency. Other forms come later in "More forms" lessons, a few forms of one word at a time |
| Grammar | 11 rules (`src/lib/grammar.ts`), taught just in time: each is introduced in the first lesson (from its earliest lesson on) that has a word or form needing it, and its rule cards come right before that word or form in the same set; passing the set marks the rule done. Order and earliest lesson: the (3), bi-/li-/ka- (5), and (6), endings (9), plurals (12), past (17), present (19), feminine (22), dual (25), commands (28), passive (34), at most one new rule per lesson. Plus 3 steps that explain without blocking anything (`soft` in curriculum.json): the iḍāfa “X of Y” (رَسُولُ ٱللَّهِ; nouns heard mostly that way are tagged `idafa`), saying no (lā, mā, lam, lan, laysa) and verb patterns II–X (عَلِمَ → عَلَّمَ; `vf` from the corpus, shown as “Verb form IV” on the word card). Each comes right before the first word it explains, from lesson 11 / 20 / 21 on |
| Prayer & duas | A prayer/dua step after every 2nd word step, as its own set: everyday phrases, then the prayer step by step, dhikr, daily duas, the adhan (59 texts). Each prayer's card has the title, when it is said and a play button over centred lines (Arabic, reading, meaning); in the feed it never outgrows the screen: the lines scroll between the title and the source, with a fade where there is more, and the line being read stays in view. In Malayalam lessons the title, the “when”, the meanings and the questions about it are Malayalam (`scripts/ml-duas.json`; whole Quran verses use the published translation). The separate Duas tab/library is removed for now; to be redesigned |
| Review | "Complete the verse" and "What does the highlighted word mean here?" highlight the missing word's meaning in the translation until every other word of the verse is known. Engine mixes due words (most overdue first), then weak words, into every set, counting a word and its forms as one family: one review per family, about 3 questions per family in a set (`FAMILY_MAX`), questions of one family kept apart, a missed word asked once more, and a word that isn't due only returns after 12 hours' rest, longest ago first; > 30 due → catch-up mode (1 new step instead of 2). Practice weak/due words from Profile |
| Levels | By words learned: 10, 25, 45, 70, 100 … 1,100, then +200 per level. Tiers Beginner (1–3), Elementary (4–6), Intermediate (7–10), Advanced (11+). XP stays for the daily goal |
| Hadith | One key line from each of the 40 Hadith of an-Nawawī (42), in `public/data/hadith.json` (`npm run hadith`): Arabic checked against fawazahmed0/hadith-api (public domain), English and each word's meaning written for the app, words linked by hand to course words (84% linked). Once a line has a word of the set and 80% of its linked words are known, it ends the set as a hadith card (words tappable; “Hadith · an-Nawawī 13 · Muslim”) every other set, otherwise as a “Complete the hadith” check. 37 lines come up during the course (the first around lesson 10) |
| Feed screens | Tap any verse word for its meaning, pieces and base word. Home, word, rule, form, question and set-complete cards fit iPhone 13 and iPhone SE in both themes (Playwright). Top bar: close, a thin progress line, headphones. The verdict is a floating rounded sheet (Continue / Got it). Set complete: khatam medallion, مَا شَاءَ ٱللَّٰه, 2×2 stats, new-word chips, level card |
| Look | **Saʿy** (سَعْي, “striving”, 53:39). Logo: the wordmark سَعْي in ivory with gold vowel marks on deep indigo, drawn from Scheherazade New Bold outlines (`src/components/Wordmark.tsx`, `public/icons/icon.svg`, `public/favicon.svg`, PNGs). Two themes from tokens in `src/index.css`: **Night** (default for new users; `--bg #0E1530`, cards #18203F, ivory text #F4EEDD, gold buttons #D9A441 with dark labels, gold accents #E2BE6A) and **Parchment** (`#F4EEDF`, cards #FFFBF2, ink #1B1F3A, indigo buttons #24306B, gold #A57A26 / gold text #8A6420); all text pairs pass WCAG AA. A calm Islamic touch: girih band on Home and Set complete, a pointed arch behind a new word, khatam medallions, a gold star above questions. Arabic in Scheherazade New. Theme saved in `settings.theme` and applied before first paint by a script in `index.html` (`src/lib/theme.ts`); progress saved before this release, and older progress without a theme, stays Parchment (light) |
| Languages | The app is in English. **Lessons** (Play, practice, placement check) can be in English or Malayalam: the EN / മല button at the top changes the learning content (questions, meanings, answers, verse translations, grammar cards, notes, letter hints) on the card in view and all others, without restarting; buttons and labels stay English. Remembered in `settings.lessonLang` (older saves with `settings.lang: 'ml'` keep Malayalam lessons; `langFor()` in `data.ts`). How: `t()` is app text, always English; `lt()` gives lesson text as a function (`Tx`) read when the card is drawn, so cards hold no finished sentences; `useLang()` redraws. Wrong answers differ in both languages (`glossKeys`). Malayalam: verse translations by Cheriyamundam Abdul Hameed & Kunhi Mohammed Parappoor (Quran.com resource 37, `public/data/verses-ml/`, loaded per chapter when shown) with an EN button; meanings for all 3,512 course words, forms and dua words, 1,478 piece meanings and 25 several-meaning words, plus 92 lesson texts (`public/data/ml.json`, loaded when a lesson opens), drafted for the app (see Known issues); grammar cards (`scripts/ml-grammar.json`) and notes (`scripts/ml-notes.json`). Dictionary lines and hadith lines stay English |
| Letters | 9 steps that open the feed for people who can't read Arabic yet (Alphabet page button or onboarding) |
| Gamification | Word levels, XP, daily goal, streaks + freezes, combos (flash every 5), "+10" pops, level-up / perfect-set cards, 17 achievements (crown/checkpoint ones are now 10 and 100 sets) |
| Audio | Alafasy word clips and verse recitation from the quran.com CDN, cached offline. 🎧 in the feed turns recitation and listening cards off; effect sounds stay on. Mute in Profile → Settings. On a listening question, "Can't listen now? Skip" leaves out that set's listening questions. Nothing plays on its own: word, letter and listening audio only from a speaker button (clips are still downloaded in the background so a tap plays at once). **Only real recordings, and only whole ones:** a prayer has a Play button only when all of it is read by one reciter (26 of 59: 7 made of whole Quran verses by Alafasy, 19 by the Ḥiṣn al-Muslim reciter, streamed from hisnmuslim.com: `scripts/dua-audio.json` has the recording number, start and end of each line; lines that follow each other play in one breath while the highlight moves; if it can't load, a message says so). The phone's voice is not used anywhere: no speaker on words without a clip, on letters or on hadith words. Tapping a prayer's word shows its meaning and plays its Quran clip if it has one. Listening questions use only real recordings |
| Dictionary | Word meanings are dictionary-style, in the shape of the Arabic shown (`scripts/glosses-en.json`, id → meaning, applied by `build-forms.mjs`; ~1,660 reviewed word by word), not copied from one verse's wording: وَلِيّ “protector, ally, friend” (was “any protector”), ٱلْحَمْدُ “the praise” (was “all praises”), مَرْجِعُكُمْ “your return” (was “you will return”); no “a/an” on nouns; a form's word piece shows the bare meaning (رَزَقَكُمْ: “provided” + “you”). Wiktionary meanings (CC BY-SA, via kaikki.org) matched to 2,480 words (`scripts/build-dict.mjs` → `scripts/dict.json`): a "Dictionary" line on word cards, "he …" past glosses for every basic verb, more feminine pairs (كَبِير → كَبِيرَة), and 7 more several-meaning words |
| Illustrations | 98 flat SVGs on 156 nouns, from a hand-checked list (`scripts/svg-more.mjs`) |
| Install | Profile → Add to Home Screen (until installed) and a one-time sheet on Home on phones: steps per browser, or the browser's Install prompt where there is one |
| Notifications | Web Push reminder for daily practice (skipped once the day's goal is met), time set in Profile → Reminders, plus a one-time "Remind me" offer after the first set. Sent by a Cloudflare Worker (`push/`) every 15 min; tapping opens Play. Server live since 2027-01-02 at https://quran-arabic-push.quran-arabic-reports.workers.dev (D1 `quran-arabic-push`), deployed by `push.yml` |
| Hosting | Cloudflare Pages project `quran-arabic` only (GitHub Pages and Vercel were removed). Every push to `main` runs `deploy.yml`: tests, build, deploy (repo secrets `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` are set). `scripts/deploy.sh` still deploys by hand. Cache headers in `public/_headers`: `sw.js` and `index.html` no-cache, hashed `assets/` immutable |
| Reports | A flag button at the top of every lesson (Play feed and practice) opens “Report a problem”: six reasons (wrong meaning, Arabic text or vowels, audio, translation, my answer was marked wrong, something else) and an optional message, in English or Malayalam. The report carries a snapshot of the card (type, Arabic, meaning, answer and options, verse/ref, word ids), where (play/practice), lesson ids, language and app build. Offline reports wait in localStorage and are sent later. Stored by the `reports/` Worker (D1 `quran-arabic-reports`, 20 reports an hour per device). Admin page at `/admin/` of that Worker (password = Worker secret `ADMIN_TOKEN`): counts by status and open reasons, filter by status/reason, search, set status (open, in progress, fixed, dismissed), keep a note, delete, and a switch that hides the Report button in the app for everyone. **Alerts:** the admin page's Alerts button turns on a notification for every new report on that device (Web Push with the reminders key pair; the page installs as an app on iPhone for this). Devices the push service says are gone are dropped |
| Storage | On the device first (localStorage, export/import in Profile). **Accounts (optional):** Profile → Account → “Save progress to an account” makes an account with a unique username (3–20 of a-z 0-9 _ ., stored lowercase) and the person's name; there is no password: signing in on another device takes the same username and name (capitals and extra spaces don't matter). While signed in, every change is saved a few seconds later (`commit()` → `src/lib/sync.ts`), and the account's copy is fetched when the app opens, comes back to the front or gets back online. Reminder times stay per device. When two devices saved in between, the two copies are joined (`src/lib/merge.ts`: best of each lesson and card, later review wins, XP and stats the higher, first time an achievement was earned; this device's settings). Signing in on a device that already has progress asks whether to join it with the account's or use only the account's. Sign out keeps the progress on the device; Delete account removes it from the server. New users are asked once, right after “Get started”, to make an account, sign in or skip; people who set up the app earlier get a one-time sheet on Home (`settings.accountAsked`). The admin page shows account numbers (no names). Server: `sync/` Worker `quran-arabic-sync` + D1 `quran-arabic-sync` (only a SHA-256 of each sign-in token is stored; 10 wrong names an hour per device, 20 per username; 5 new accounts an hour per device; 512 KB per account), deployed by `sync.yml` |
| Pace | Automatic, no setting (`PACE` in `src/lib/game.ts`): Gentle / Normal / Fast / Very fast = about 2 / 4 / 6 / 8 new words a set. Everyone starts at Normal. It goes by how many **due** words are remembered on the first try (up at 90%, down below 75%; before 20 reviews, by how the new words went, up to Fast). Catch-up starts at 30 / 30 / 45 / 60 due words. "I know this" on a new word's card asks one question; right, and the word skips the rest of the set and comes back in a week. **Find my level** (`/placement`: first start, or Profile): up to 8 rounds of 5 words, 4 right to pass; words of the units before count as known and are reviewed over the next 3 weeks |
| Layout check | `scripts/ui-check.cjs`: three parts of about a minute, run separately: `UI_ONLY=walks` (first start, placement, a whole set, practice, Home and Profile), `UI_ONLY=prayers` (every prayer card) and `UI_ONLY=course` (cards at about 30 places over the whole course, small phone and iPhone with Safari's bars, 390×664: nothing under the top bar or arrow, no clipped titles). On 3 phone sizes, English dark and Malayalam light. Switches EN / മല and back on every card, before and after answering and with a tile picked or letters typed: card, place, progress and answers must stay. Reports overlaps, cut-off text, small tap targets, English answers in Malayalam, Malayalam outside lessons, and saves screenshots. Run after every visible change (CLAUDE.md) |
| Tests | 113 vitest tests in the app (Add to Home Screen way per browser; who gets the one-time account offer; account sync: sign up, sign in on a new device, join or replace, save after a change and join when another device saved first, take a newer copy; joining two copies of progress; problem reports: card snapshot, offline queue, refused reports not retried, pointing words and ٱلَّذِى count and show only themselves, progress carried from the old address, lesson language follows the route, a set made in one language reads in both, app text stays English, grammar cards and notes, dua cards show their Quran word or the one they come from, little-word types, only recordings are played, and Play only on whole prayers, Malayalam meanings and answers, verse of the day and the Night default, hadith lines and when they show, iḍāfa / negation / verb-pattern steps, same-meaning little words, verse words in pieces, "Complete the verse" hint, verb glosses, dictionary coverage, game rules, exercises, course order, basic forms first, grammar before words and forms, word families, look-alikes together, several meanings, inline rules, feminine forms, forms not counted as words, engine sets/levels, progress migration) and 8 in `sync/`, plus an account-numbers test in `reports/` (the real Worker against a local D1: taken usernames, name check, saving with revisions and conflicts, sign out, delete account, guessing and sign-up limits) |

## History

### 2027-01-02 · `534fb02` Words repeat less; Settings lined up
- Reported by the owner: some words repeat too much. Causes: sets counted each form as a separate word, so one word with its forms could fill 9–12 of about 20 cards; the weak words that fill up a set were picked in the same order every time (up to 35% the same as the set before). Now see Status → Review. In simulated learners (1, 5 and 10 sets a day, 75–90% right) the most-shown family fell from 7–12 cards a set to 5–8, and no filler word returned in the next set; the number of words learned stayed the same or a little higher.
- Settings: the reminder time, its note and the test button line up with the other labels; button text is centred when it wraps; “Daily goal” and “Make account” fit on one line on the smallest phone.
- Tests: families in a set and from set to set; no question about a new word before its card.

### 2027-01-02 · `2ffd119` Adhkar removed, big cards fit, only whole recitations
- Asked by the owner: the app is for learning Arabic only, so the morning/evening adhkar page and its two reminders are gone (the prayer lessons stay). Old links open Home; the server no longer sends them, also to devices that had them on; a device that had only those now has reminders off. The database columns stay, unused.
- **Big cards were cut off** on iPhones with Safari's bars showing (390×664): 77 of 79 word cards went up to 17px under the top bar and 54px under the arrow; the layout check had only used the full screen height. Now one part of every card gives way and scrolls inside with a fade (`src/components/Fit.tsx`; on word cards the example verse). Also fixed: clipped letters in question titles, “NEW FORM” touching the Arabic, the swipe dots over the verse's reference, “Once more” over tall cards, the matching and spelling cards on the smallest phone, the Check button of typing questions, the squashed switch in Profile → Reminders.
- **Audio:** Play only where a prayer is read whole by one reciter (26); joined word clips (27) and incomplete ones (6) have none. The phone's voice is removed everywhere, and with it the “tap the letter you hear” question.
- New part of the layout check: cards from all over the course (`UI_ONLY=course`).

### 2027-01-02 · `20b058a` Prayer cards: fit the screen, play every line, Malayalam
- Reported with two screenshots: the ṣalawāt card ran off the screen (title and play button under the top bar, arrow on the text, large gaps, Arabic and English on opposite sides), and the Opening supplication didn't play every word.
- Layout: centred, gaps removed, the card stays between the top bar and the arrow. All 63 prayer cards of the course checked on 3 phone sizes in both languages.
- Audio: 65 prayer words had no recording and were left to the phone's voice, which often stays silent on iPhone. 20 prayers are now read whole by a reciter (hisnmuslim.com). Line times were found with an Arabic speech model that also confirmed the words, and cut at pauses; spoken headings (“Dua for entering the toilet: say…”) are left out. 7 words got Quran clips the spelling match had missed (مَجِيدٌ, آلِ, وَالْإِكْرَامِ…).
- Malayalam for all 59 prayers (titles, when, answers, 141 lines, notes), drafted for the app; for part of a verse only that part is translated.

### 2027-01-02 · `5cc36b3` Lesson language switches in place; the app is in English only
- Asked: the language button must not restart the lesson, so a card can be read in both languages; only lessons are in two languages. The button now changes the text where it stands; same cards, place, answers and score. Also in the placement check. If Malayalam can't load, a message says so and the lesson stays in English.
- "Meanings in" is gone from the first screen and Profile. `ml.json` is 285 KB (was 336): only lesson text is translated.
- The praise word no longer changes when an answered card is redrawn.
- The longer UI walk found, on the smallest phones (320×568): "How it's built", grammar, verse and "Complete the verse" cards ran under the top bar or the arrow, and a long Arabic answer pushed the tiles off the edge. Fixed. Answers that are one very long Malayalam word get smaller text and may break. The small EN chip under a verse has a bigger tap area.
- The 30-day pace test judged one random learner (about a third of seeds failed by luck, before this change too): weak learners are averaged over 4 seeds.

### 2027-01-02 · `ef930f4` Pace, placement and the UI check joined with accounts, reminders and the install guide
- The two lines of work were made side by side; this merge puts both live. First start: welcome → account (or skip) → can you read → do you know some words → goal → placement check or Play.
- Accounts: joining two phones' progress keeps the pace measured over more reviews and the furthest placement (`merge.ts`). Finishing first start goes to Play or the placement check, never to Home.
- `ui-check.cjs` includes the account step. On small phones that step ran off the screen and hid Skip: first-start choices are now rows there.

### 2027-01-02 · `02b4b4a` UI check after every feature, and what it found
- Asked: check alignment and UI/UX every time a feature is added. Now a rule in `CLAUDE.md`, with `scripts/ui-check.cjs` (about 25 s).
- "I know this" covered the word card's bottom edge: it now sits beside the speaker button. The ✓/✕ badge on answers could cover the text: it sits on the tile's corner. On phones, the next screen's choice looked pre-selected after a tap (stuck hover): hover styles only with a mouse. Language buttons and the small-phone speaker button are bigger; onboarding headings and text are spaced evenly.
- Malayalam questions could offer an English wrong answer (300 of the 1,500 words wrong answers come from have no Malayalam), which gave the answer away: those words are left out.
- A single new word followed by a large family made a set of one question: the family now joins it.


### 2027-01-02 · `05654bd` Placement check
- `src/lib/placement.ts` + `src/pages/Placement.tsx`. Onboarding asks readers "Do you know some Quran words already?"; Profile has "Find my level" and shows the pace. Rounds at units 1, 2, 4, 7, 11, 16, 23, 31: five "What does this mean?" questions with "I don't know"; the first round not passed ends it. The result can be taken or left.
- Taking it gives words of earlier units box 3 (`placed`), due 3–21 days on, spread evenly. Words already being learned are never changed.
- `State.startUnit`: the stream starts there, and every third set goes to what is left before it (duas, grammar, forms), so nothing is skipped and new words don't wait for all of it.
- New text has Malayalam.

### 2027-01-02 · `1fe728d` "I know this"
- A button on every new-word card in Play (bottom corner). It puts one question right after the card ("Which word means …"). Right: the word's other questions in the set drop out (not the matching round) and it starts at box 3, marked `placed`; a later miss sends it to the start. Wrong: not counted, the word is taught as usual.
- Checked at 320×568 and iPhone 13 size, right and wrong.

### 2027-01-02 · `6b0be00` Automatic pace
- Asked: let faster learners move faster (chosen: automatic, no setting; an "I know this" button; a placement check; no skipping of duas and grammar).
- `updatePace` (game.ts) measures each session before its words are graded: `recall` = due words right on their own first question (a failed matching round marks all its words wrong, so it isn't used), `fresh` = new words right throughout their first set. One level at a time, then 2 sets' wait. A finished set below 60% also eases off. Extra practice and half-finished sets are measured but don't move it.
- `planSteps` (engine.ts) replaces `newStepsFor`/`BACKLOG`: word steps up to the pace's word count (one over at most, families whole). Home's Continue label uses it too, so it names the real number. With more than twice the catch-up number due, every other set is reviews only (otherwise the pile grew without end for people who forget a lot).
- Spaced repetition: a right answer **before** a word is due no longer moves it up (several sets in a day used to make a word "Strong"); a word never missed goes up two boxes for someone who remembers 9 in 10.
- Simulated through the real engine, 30 days × 4 sets, words known, automatic / fixed at Normal: remembers 95%: 265 / 171; 90%: 211 / 157; 80%: 146 / 128; 60%: 99 / 89 (and fewer words started). Tests keep the 95% and 60% cases.

### 2027-01-02 · `623dbc1` GitHub Actions on Node 24
- Asked: clear the Node 20 deprecation warnings. All four workflows now use `actions/checkout@v7`, `actions/setup-node@v7`, `actions/upload-artifact@v7` and `actions/download-artifact@v8` (all run on Node 24). Release notes checked: nothing that affects these workflows (GitHub-hosted runners, npm cache, artifacts by name). The app itself still builds with Node 22.

### 2027-01-02 · `8b63e55` Add to Home Screen guide
- Asked: show how to add the app to the Home Screen if it isn't there yet.
- A sheet “Add Saʿy to your Home Screen” (opens full screen, works offline, needed for reminders on iPhone) with the steps for this browser: iPhone/iPad (Share button → Add to Home Screen → Add), Android (browser menu ⋮ → Add to Home screen / Install app), desktop (install icon in the address bar); where the browser offers its own install prompt (Chrome/Edge), an Install button opens it. The phone's own menu labels stay in English in the Malayalam text, as phones show them.
- Shown once on Home on phones that don't have it installed, after the first finished set and never together with the account offer (per device: localStorage `quran-arabic-install-asked`), and always reachable from Profile → “Add to Home Screen” until the app runs from the Home Screen. `src/lib/install.ts` (standalone check, platform, `beforeinstallprompt`), `src/components/InstallGuide.tsx`, test `src/lib/install.test.ts`; a download icon; 18 Malayalam texts.
- Checked at phone size: the Home sheet with the Android steps, Got it keeps it away after a reload, and the Profile row shows the iPhone steps with an iPhone browser.
- Confirmed by the owner on their phone.

### 2027-01-02 · `461d50e` Dictionary meanings for every word; tidier Profile; admin page on phones
- Asked: dictionary-style meanings for the words outside the course, remove settings that don't belong in Profile, and make the admin page work on phones.
- Meanings: the 741 words outside the course that still had verse-shaped meanings with bracketed helper words (“(is) lawful”, “(of) swine”, “(will) taste”) now have their own meaning in the shape of the Arabic shown (“lawful, free”, “swine, pig”, “tasting”), written word by word against the form, part of speech and Wiktionary sense, in `scripts/glosses-en.json` (now 2,408 entries), no brackets. Rebuilt with `npm run forms`, `illustrate`, `curriculum` (course order unchanged) and `build-ml` (21 Malayalam piece meanings for forms built on these words). Only course words with deliberate brackets (أَهْل “people (of a place or a book)”) and 12 names keep brackets. `scripts/raw/morphology.txt` was downloaded again for the build (gitignored).
- Profile: removed Dark mode (the header's theme switch does the same) and Letters course first (chosen during setup; the Alphabet page still offers the letters course). Vibration shows only where the browser can vibrate (not on iPhone).
- Admin page on phones (≤ 640px): title on its own line with the switch, Alerts and Sign out under it; number cards in rows of 3 (accounts) and 4 (reports) with the chart and “open by reason” full width; status tabs scroll sideways; filters and report actions full width with 40px+ touch targets; 16px inputs so iPhone doesn't zoom; the Alerts panel opens full width; safe-area padding. No sideways scrolling at 375px.

### 2027-01-02 · `08d715d` One-time account offer for existing users
- Asked: show the account offer to people who set up the app before accounts existed.
- Home shows a bottom sheet once (“Keep your progress safe”: you have N XP on this phone…) to anyone with progress (XP > 0) who is not signed in and hasn't answered: Make an account / I have an account: sign in / Not now. Any answer, or tapping outside, sets `settings.accountAsked` so it never comes back; “Skip for now” on the first-use screen sets it too. The sheet reuses `AccountForm` and is drawn on `<body>` (Home's fixed Continue bar would cover it otherwise). `shouldOfferAccount()` + `AccountOffer` in `AccountSettings.tsx`, test `src/components/AccountOffer.test.ts`. 3 Malayalam texts.
- Checked locally on a phone-size screen: the sheet shows over Home, Not now keeps it away after a reload, and making an account from it signs in and closes it.

### 2027-01-02 · `46d9620` Sign-in on first use; account numbers for the admin
- Asked: account numbers in the admin page, and ask new users to log in the first time, with a Skip option.
- First use: after “Get started” a new screen “Save your progress?” offers Make an account, I have an account (“Bring back my progress”) and Skip for now (“You can do this later in Profile.”). Signing in to an account that has progress goes straight to Home with it; making an account or skipping goes on to the letters question and the daily goal (4 dots now). The form is shared with Profile (`AccountForm` in `AccountSettings.tsx`). 8 Malayalam texts.
- Admin page: an Accounts row above Reports: total (and how many have progress), new this week / in 30 days, active (saved progress) this week / today / in 30 days, and a 14-day sign-up chart. Numbers only: usernames and names are never listed, since together they sign a person in. `GET /api/admin/accounts` in the reports Worker, which reads the sync database through a second D1 binding `SYNC_DB` (both `wrangler.toml` files now carry the real database id). Test: `reports/test/accounts.test.ts`.
- Fixes: the admin Alerts panel never closed (its `display:grid` beat `hidden`); a sync server error now carries CORS, so the app says “Something went wrong” instead of “No connection”.
- Checked locally: Skip goes to the next step; signing in on first use brought back 75 XP and opened Home; the admin page shows the numbers and chart.

### 2027-01-02 · `aef14c1` Accounts: save progress with a username and name
- Asked: a login to save progress, with a unique username and the person's name as the identity (no password).
- `sync/`: new Cloudflare Worker + D1 (`users`, `sessions`, `attempts`). `POST /register`, `POST /login`, `GET/PUT /progress` (a save names the revision it started from; an older one gets 409 with the newer copy), `POST /logout`, `DELETE /account`. Tokens are random 32 bytes, kept hashed. The same 401 for an unknown username and a wrong name. Limits on wrong names and sign-ups per device (IP hash) and per username. CORS only for the site, its preview deploys and localhost. `.github/workflows/sync.yml` tests it, finds or creates the D1 database and deploys.
- App: `src/lib/sync.ts` (account in localStorage `quran-arabic-account`; saves 3 s after a change and when the app goes to the background; fetches when it opens or comes back; joins copies on conflict), `src/lib/merge.ts`, `store.ts` gained `setOnChange` / `applyRemote` (the account's copy is not sent back). Profile has a new Account group (make account / sign in form, then name, @username, “Saved 01:16”, Sign out, Delete account) and notes that anyone who knows both the username and the name can open the progress. 40 Malayalam texts.
- Checked locally with the Worker on a local D1: sign up, a change saved within seconds without reminder times, a wrong name refused, and a fresh device signing in with other capitals got the progress back.
- Confirmed by the owner: it works on the live site across devices.

### 2027-01-02 · `245a354` Report alerts
- Asked: a notification when a report comes in. Email would need an owned sending domain, so alerts use Web Push with the same key pair as reminders.
- `reports/`: table `admin_subs`; `GET/POST/DELETE /api/admin/alerts` (status, add or remove this device) and `POST /api/admin/alerts/test`, all behind the admin password; every new report sends “New report: <reason>” with the card's Arabic and meaning, the start of the message and the open count (urgency high, 24 h TTL); 404/410 devices are removed; push errors are logged (`wrangler tail`). `alertMessage`/`cleanSub` in `logic.ts`. Public key in `wrangler.toml`; `reports.yml` puts the GitHub secret `VAPID_PRIVATE_KEY` on the Worker.
- Admin page: Alerts button (green dot when on here) with turn on / send a test / turn off; `public/admin/sw.js` shows alerts and opens the page on tap; `manifest.webmanifest` + `icon.svg` so it installs on iPhone; CSP allows the worker and manifest.
- Tests: 11 in `reports/` (4 new), including `test/alerts.test.ts`: the real Worker against a local D1 (`getPlatformProxy`) with push services faked, checking aes128gcm + VAPID-signed requests to each device, removal on 410, test send, remove, and the password check. Checked the Alerts panel on a local Worker (the checking browser blocks notifications, so it shows that message).
- Confirmed by the owner: the test alert arrived on their device.

### 2027-01-02 · `79913c5` Reminders turned on
- VAPID key pair made (P-256, base64url, the format `@block65/webcrypto-web-push` reads); public key saved as repo variable `VAPID_PUBLIC_KEY`, private key kept in a mode-600 file and saved by the owner as repo secret `VAPID_PRIVATE_KEY`.
- `push.yml` run by hand: created D1 `quran-arabic-push`, applied the schema, deployed the Worker (cron every 15 min) and its secret. The first run failed with Cloudflare's [10007] race on a new Worker; the second passed.
- Checked: the Worker answers the site's origin (preflight 204), refuses others (403), reads its database (`/test` → “not subscribed”). Repo variable `VITE_PUSH_URL` set and the site redeployed: the live app carries the Worker URL and public key, and Profile → Reminders no longer says “coming soon”.
- Confirmed by the owner: the test notification arrived on their phone.

### 2027-01-02 · `350e4c5` Auto-deploy on
- The owner added repo secret `CLOUDFLARE_API_TOKEN` (custom account token: Cloudflare Pages, Workers Scripts, D1, all Edit). Checked by running both workflows by hand: `deploy.yml` deployed the site to Cloudflare Pages, `reports.yml` applied the schema and deployed the reports Worker; the admin password survived the deploy. Pushes to `main` now deploy the site (and `reports/`/`push/` changes deploy their Workers) with no hand step.

### 2027-01-02 · `bac3b50` Flaky hadith test fixed
- “shows a hadith once most of its words are known” failed now and then (often under load, e.g. during `scripts/deploy.sh` or parallel runs). Cause: the test set 160 lessons' words due with `Date.now() - DAY` per card; a slow loop spread them over several milliseconds, which changed the review order (most overdue first), so some sets held no word of an eligible hadith and none showed in 12 sets. Measured with 80 seeded runs: 2–4 failed with per-card times (every failing run had 3–4 distinct due times), 0 of 160 with one shared time.
- Fix (tests only): one fixed `YESTERDAY` for every past-due card in `engine.test.ts` (4 places) and `duas.test.ts`. Under the stress that reproduced it (six runs at once), 30 runs: 0 failures, against about 1 in 6 before.

### 2027-01-02 · `884ab4b` Build id for hand deploys
- `scripts/deploy.sh` sets `APP_BUILD` to the short commit id (plus `-dirty` with uncommitted changes) and prints it; `vite.config.ts` uses `APP_BUILD`, then `GITHUB_SHA` (CI), then `local`. Reports in the admin page now show which code they came from. Checked: the id is in the built app.

### 2027-01-02 · `2b676b1` Admin password set
- The owner set `ADMIN_TOKEN` on the reports Worker (`npx wrangler@4 secret put ADMIN_TOKEN --name quran-arabic-reports`, which works from any folder) and cloned the repo to `~/code/quran-arabic`.

### 2027-01-02 · `9cb9906` Docs brought up to date
- README: the report feature, a "Hosting and deploy" section (Cloudflare Pages, reports Worker, admin password, reminders not deployed), and the old light "Look" paragraph removed (Night is the default).
- Log: status date, how to work on the project (clone from GitHub; the HDD copy is stale), Home Screen note for the old address, and the Ideas checklist (reports done; hosting is Cloudflare only).

### 2027-01-02 · `17dbd4a` Vercel removed
- Asked: remove Vercel if it isn't needed. It wasn't (Cloudflare Pages serves the same build), so `vercel.json`, `.vercelignore` and the `vercel` part of `scripts/deploy.sh` are gone; the build id now comes from `GITHUB_SHA` only; the reports Worker accepts only quran-arabic.pages.dev (and its preview deploys, localhost).
- The Vercel project `quran-arabic` (team mashque) was deleted on the owner's OK; https://quran-arabic-lake.vercel.app/ now 404s. Mashcube's `mashque` project is untouched.

### 2027-01-02 · `d639c40` Report button in lessons and an admin page
- Asked: which address to use (chose Cloudflare: clean name, no bandwidth cap on the free plan, same account as the Workers) and a report button in each lesson with an admin app to view and control reports.
- Links: Share (`APP_URL`), `og:url`/`og:image`, `push/wrangler.toml` ORIGIN and VAPID subject and `old-site/` now point to https://quran-arabic.pages.dev/.
- `reports/`: new Worker + D1 (`schema.sql`: `reports`, `settings`). `POST /report` and `GET /config` for the app (CORS: the Pages and Vercel sites, their preview deploys, localhost); `/api/admin/*` (Bearer `ADMIN_TOKEN`, compared in constant time) to list/filter, change status and note, delete, stats and the on/off switch; `public/admin/index.html` is the admin page (no-store, no framing). 7 tests (`reports/test/logic.test.ts`). Deployed; its first deploy also registered the account's workers.dev subdomain (`quran-arabic-reports`). `.github/workflows/reports.yml` tests it and deploys when `CLOUDFLARE_API_TOKEN` is set.
- App: `src/lib/report.ts` (card snapshot, send, offline queue, on/off check), `src/components/ReportButton.tsx` (flag + sheet) in `Feed.tsx` and `Session.tsx`; 18 Malayalam texts; `__APP_BUILD__` (commit id on Vercel/GitHub builds) in `vite.config.ts`. 3 tests (`src/lib/report.test.ts`); 78 in all.
- Fix: the report test expected build id `local`; CI builds use the commit id.
- Checked locally end to end (Worker with a local D1 and a test password, app built against it): the flag shows on a word card on an iPhone-sized screen, the sheet sends, the toast thanks; the admin page lists the report with its card, saving “Fixed” + a note works, and with the switch off the app hides the flag and the Worker refuses reports.

### 2027-01-01 · `a736f97` GitHub Pages turned off
- Asked: remove the live web app from github.io. GitHub Pages is disabled for the repo (https://adhilsaeem.github.io/quran-arabic/ now 404s), and `deploy.yml` ("Deploy to Cloudflare Pages") no longer builds a Pages artifact or has a `deploy` job; `pages`/`id-token` permissions dropped.
- The site now lives on Cloudflare Pages and Vercel only.

### 2027-01-01 · `b44b600` Auto-deploy to Cloudflare and Vercel
- Vercel: the project is connected to this repo (done by `vercel link`), so every push to `main` is a Production deploy and other branches get Preview deploys; nothing in the repo for it.
- Cloudflare: `deploy.yml` (now "Deploy (GitHub Pages + Cloudflare Pages)") uploads `dist` as an artifact and a `cloudflare` job runs `wrangler pages deploy` with it. Repo secret `CLOUDFLARE_ACCOUNT_ID` is set; `CLOUDFLARE_API_TOKEN` is left for the owner (without it the job only prints a notice). The same two secrets also let `push.yml` deploy the reminders server.

### 2027-01-01 · `4d72fbc` Cloudflare Pages and Vercel
- Asked: deploy to Cloudflare and Vercel like Mashcube. Both host the same static build; GitHub Pages stays.
- Cloudflare Pages project `quran-arabic` (made as classic Pages: `npx wrangler@4 pages project create quran-arabic --production-branch main --force`) → https://quran-arabic.pages.dev/. Vercel project `quran-arabic` in the mashque team → https://quran-arabic-lake.vercel.app/ (`quran-arabic.vercel.app` belongs to someone else).
- `scripts/deploy.sh [cloudflare|vercel]` tests, builds and uploads `dist/` to Cloudflare; Vercel builds from the uploaded source (`vercel.json`, `.vercelignore` keeps `.env*`, `push/`, `old-site/` out).
- `public/sw.js`: Cloudflare answers `index.html` with a redirect to `./`, and a redirected response can't serve an offline page load, so precache stores a plain copy.

### 2027-01-01 · `e589817` Dictionary-style word meanings
- Many meanings were taken from the word-by-word translation of one verse ("any protector", "all praises", "(is) a brother", "you will return" for the noun مَرْجِعُكُمْ). All 3,012 course words and taught forms were reviewed against the Arabic form, its pos, root, Wiktionary senses and a verse: 1,663 English meanings changed (`scripts/glosses-en.json`, applied in `build-forms.mjs`; little words, several-meaning words, names and the pointing/relative families keep theirs), 962 Malayalam meanings revised in `scripts/ml-glosses.json`.
- No "a/an" in meanings (253 dropped in the build, also in senses; Malayalam ഒരു dropped from 14, keeping ഒരു പക്ഷേ). "she/it" where a feminine verb's subject is often a thing.
- `wordEn` (a form's word piece) strips subject, object and owner from each meaning: "he provided you" → "provided", "his staff" → "staff". 500 new Malayalam piece meanings.
- Same-meaning pairs among the first 1,200 words: 77 → 50 (ٱتَّخَذَ "he took for himself, adopted" vs أَخَذَ "he took"; طَيِّبَة "good, pure").
- Lesson order from unit 3 shifts a little (look-alike and same-meaning grouping uses the meanings); progress is per word, so nothing is lost.
- Tests: عَسَى and تَبَارَكَ allowed as fixed verbs; ءَايَة senses "sign", "verse". 75 pass. Feed walks EN (13, SE) and ML (SE): 0 overflowing cards.

### 2027-01-01 · `004b791` Pointing words taught one by one; ٱلَّذِى counts only itself
- Reported with a screenshot: the card for ذَا “this, that” said 1,058× and highlighted أُولَٰئِكَ “those” in its verse; the type tile was cut off in Malayalam. The corpus files every pointing word under one lemma (ذا: ذَٰلِكَ ≈430, هَٰذَا ≈230, أُولَٰئِكَ ≈200, هَٰؤُلَاءِ, تِلْكَ, هَٰذِهِ; bare ذَا only 5×), and build-forms gave pointing words no forms. ٱلَّذِى had the same mix (1,468× with ٱلَّذِينَ and ٱلَّتِى).
- `build-forms.mjs` FAMILIES: word 12 is now هَٰذَا “this” (224×: `own`) with forms ذَٰلِكَ that, هَٰذِهِ this (feminine), تِلْكَ that (feminine), هَٰؤُلَاءِ these, أُولَٰئِكَ those; word 8 ٱلَّذِى gets `own` 300 and the form ٱلَّتِى “she who, which”. New form ids are appended (202291–202296); every older id is unchanged (checked against the previous forms.json). Their verses contain that very word; spellings are matched on letters with the small alif kept (ٱلَّتِى ≠ ٱلَّـٰتِى).
- New soft grammar step `g-dem` “This and that” (near/far, masculine/feminine/plural, “that Book” vs “this is a message”), shown right before هَٰذَا (lesson c2l3); Malayalam in `ml-grammar.json` (ഇത് / അത്, ഇവർ / അവർ).
- App: `Word.own` (count of this very word; forms carry theirs), `isBaseToken` so the هَٰذَا card highlights only هَٰذَا; form cards of such words show Type and their own count instead of “Form of”; the word sheet shows the tapped pointing word (أُولَٰئِكَ → those, 204×); Words list uses `own`. Type tile text may wrap; shorter Malayalam type names (സൂചകം, സമയവാക്ക്, സ്ഥലവാക്ക്, ബന്ധകം). A word card with a Forms row gives its verse box less room (and a smaller headword on short screens).
- Tests: 75. Walked the lesson on iPhone SE and 13 in both languages: rule card, هَٰذَا (224×, only it highlighted), ذَٰلِكَ and أُولَٰئِكَ cards, quizzes; tapping أُولَٰئِكَ shows “those”. Feed walks: no overflowing cards.

### 2027-01-01 · `a73ac30` Moving to saay-app.github.io (app side)
- Asked: an address with only the app's name. Chosen: a free GitHub organization `saay-app`, repo renamed `saay-app.github.io`, so the site is served at https://saay-app.github.io/ (`base: './'` needs no change).
- Progress is saved per address, so it travels: the old address becomes `old-site/` (a forwarding page, to be published from a new `adhilsaeem/quran-arabic` repo). It reads the saved progress, gzips it into the link (`?carry=g.<base64url>`, or `j.` plain JSON without CompressionStream) and forwards, keeping the `#/route`. `old-site/sw.js` replaces the old service worker: it clears the old caches and removes itself.
- App: `src/lib/carry.ts` runs before the store loads (`main.tsx` now loads the app after it). It takes `?carry=`, removes it from the address, checks it (v 2, numeric xp) and saves it when this browser has no progress; with progress already here, only when the carried XP is higher and the person agrees. Toast “Your progress came along”.
- Links updated: preview tags, the Share button, `push/wrangler.toml` (ORIGIN, VAPID subject).
- Tests: 72 (carry encode/decode, bad payloads, never replacing progress silently). Local end to end (the forwarding page on one port, the app on another): progress and Malayalam setting arrive, deep link kept; no progress just forwards; less progress here asks, and declining keeps it; more progress here is kept without asking.
- Left for the user: create the org, transfer and rename the repo, set Pages to GitHub Actions, create the empty `adhilsaeem/quran-arabic` for the forwarding page.

### 2027-01-01 · `c1cd34c` Share with friends: link preview and Share button
- Asked: how to deploy so friends can use it. It already was (GitHub Pages, every push to `main`); what was missing for sharing was a link preview and a share button.
- `index.html`: description, Open Graph and Twitter card tags; `public/og.jpg` (1200×630, 50 KB: the icon, name, tagline, the basmala and “English · മലയാളം · Free, no sign-up”), rendered with Playwright from an HTML page.
- Profile: “Share Saʿy with friends” opens the phone's share sheet (`navigator.share`) with the link and a line of text in the current language; without one it copies the link and shows a toast. 5 new texts in `ml-ui.json`.
- Checked on iPhone SE in both languages: the share sheet gets the right URL, the fallback copies it, no overflow. 69 tests.

### 2027-01-01 · `1fac2f4` Lesson language button
- Asked: a language toggle next to mute in lessons, so lessons can be in Malayalam while the app is in English. `LessonLangToggle` (bits.tsx) in the feed and practice top bars shows EN or മല; a tap sets `settings.lessonLang` (cleared when it matches the app language, so lessons follow the app again). `App.tsx` uses `langFor(pathname, settings)`: /play and /practice use the lesson language, every other screen the app's. The usual language remount rebuilds the feed with a fresh set in the new language; answers so far are kept (the feed's leave-halfway save).
- Audio off for a lesson now resets when the lesson is left (App), not when the feed unmounts, so switching language keeps it off. Profile's language row mentions the button.
- Tests: 69. Checked on iPhone SE and 13: the toggle turns cards Malayalam, Home stays English, reopening remembers it, toggling back clears the setting; feed walks have no overflowing cards.

### 2027-01-01 · `a6c2e1d` Malayalam interface and grammar cards
- Asked: buttons and grammar cards in Malayalam too. Every visible English string in the app (about 490: buttons, labels, prompts, toasts, achievements, settings, credits, letter and vowel hints, word types) goes through `t()` (`src/lib/i18n.ts`); the English is the key, the Malayalam is in `scripts/ml-ui.json`, bundled into `ml.json` (loaded only in Malayalam, 284 KB). `scripts/ui-keys.mjs` finds the keys; `build-ml.mjs` fails on a missing one or a placeholder mismatch.
- Grammar cards were rewritten for Malayalam readers (`scripts/ml-grammar.json`, `grammarText()`), not translated word for word: ٱلْ makes a word definite (“ഒരു ഗ്രന്ഥം” / “ആ ഗ്രന്ഥം”) since Malayalam has no “the”; the sun letters are named (ശംസിയ്യ അക്ഷരങ്ങൾ); wa-/bi-/li- go at the front where Malayalam adds -ഉം, -ആൽ, -ക്ക് at the back; my/your endings versus എന്റെ / നിന്റെ in front; iḍāfa as “Y-ന്റെ X”; the passive like -പ്പെട്ടു. Example meanings are Malayalam; the Arabic stays.
- Little-word notes and several-meaning notes in Malayalam (`scripts/ml-notes.json`, `noteOf`, `senseNote`). The English note on صَلَوَات “blessings” now says “from Allah on His servants” (its verse, 2:157, is about the patient believers).
- Letter hints rewritten with Malayalam sounds (ب “ബ”…); the week dots have a key per day; Home's date and Hijri date in Malayalam; the practice page's empty state links “Start learning”.
- Tests: 68 (app text, grammar cards and notes in Malayalam and back). Feed walks in both languages on iPhone SE and 13: no overflowing cards; Home fits.

### 2027-01-01 · `0fae354` Complete word details: every dua word's Quran word, plain types for little words
- Asked to check all word details after the "0× / D" report. Audit of every course word, form and dua word (script in the session scratchpad): course words and forms all have a count, a root where they should and example verses; the gaps were dua words and little words.
- 62 of the 65 dua words not recited in this exact form now point to the Quran word they come from (`q` in duas.json, hand-checked list `QURAN_WORD` in `scripts/build-duas.mjs`): وَبِحَمْدِكَ → حَمْد 43×, اسْمُكَ → اسْم, وَأَشْهَدُ → شَهِدَ, مُحَمَّدًا → مُحَمَّد 4×… The card shows "Quran word · In Quran · Root" and that word's verses. Display only: progress stays on the dua word (unlike `wid`). Only آمِين, يَا and الْفَلَاحِ (root فلح) are "not in the Quran as a word".
- Little words tagged as nouns with no root now read "time word" (إِذَا, إِذْ, لَمَّا), "place word" (مَعَ, لَدَى), "question word" (كَمْ, أَيْنَ, مَاذَا); their Root tile says "none" instead of "—".
- In the feed a word card's example box is capped to what fits the screen; a long verse (Malayalam translations run long) scrolls inside it. Malayalam in examples is a bit smaller.
- Tests: 67.

### 2027-01-01 · `39ab127` Dua word cards show the Quran word
- Reported with screenshots: new-word cards in dua lessons (ٱلرَّحْمَٰنِ, ٱلرَّحِيمِ, ٱلْعَٰلَمِينَ) showed "Type D · In Quran 0× · Root —" and no example verse, because dua words carry pos 'D', freq 0 and no root.
- `quranInfo(d, word)` in `WordCard.tsx`: a dua word linked to a Quran word (310 of 375) shows that word's type, count, root (opens the family), dictionary line and example verses; e.g. ٱلرَّحْمَٰنِ → noun, 57×, ر ح م, Quran 55:1. The 65 unlinked words say "From: the duas · In Quran: Not in it". `posLabel` maps D to "dua word".
- Tests: 66.

### 2026-12-31 · `5cbd9c5` Phone voice on iPhone
- Reported with a screenshot: the Opening supplication didn't play every word (وَبِحَمْدِكَ, اسْمُكَ, جَدُّكَ, غَيْرُكَ have no recording).
- iPhone speech needed two fixes: the first speak() must come from a tap (a silent utterance is now said on the first tap, so later words in a playing dua are allowed), and the voice list is often empty, so speech now goes ahead with lang ar-SA and the system's own Arabic voice. A speak() right after cancel() is delayed 30 ms, since iOS can drop it.
- Dua cards say "N words have no recording, and this device has no Arabic voice" when a word can't be played at all.
- Tests: 63 (empty voice list still speaks; non-Arabic voices only means silent).

### 2026-12-31 · `2511c9e` Every word plays
- Reported: tapping some words played nothing. 65 dua words (tashahhud, ṣalawāt, adhan, daily duas) and all hadith words have no recording; they were silent, skipped in dua playback, and "What does this mean?" showed a speaker that did nothing for words without a clip.
- `sayWord(id, text)` in `src/lib/audio.ts`: the Alafasy clip when there is one, otherwise the device's Arabic voice. Speech moved from sound.ts to audio.ts and now resolves when finished, so `playSequence` takes spoken items too: a dua plays every word in order (e.g. Sayyid al-istighfār: 27 clips + 9 spoken, all 36 highlighted).
- Dua word taps, the verse word sheet for hadith lines, word cards and choice questions fall back to the voice. A dashed ring marks the phone's voice. Listening exercises still use real clips only.
- Tests: `audio.test.ts` (clip vs voice, muted, spoken sequence); 61 pass.

### 2026-12-29 · `41b2948` Malayalam meanings and verse translations
- Data: `scripts/fetch-ml.mjs` downloads the Malayalam translation (Abdul Hameed & Kunhi Mohammed, Quran.com resource 37) into `public/data/verses-ml/{c}.json` (3.4 MB, loaded only in Malayalam). Quran.com has no Malayalam word-by-word, so the word meanings were drafted for the app: each word with its English gloss and its verse in Arabic, English and that Malayalam translation, in 7 batches, then merged into `scripts/ml-glosses.json` and spot-checked (first words, all little words, look-alikes, senses). `scripts/build-ml.mjs` checks coverage, Malayalam script, and that look-alikes, same-meaning words and senses read differently, then writes `public/data/ml.json` (213 KB). `npm run ml` runs both.
- App: `settings.lang` ('en' default; old saves stay English); `setLang` / `isMl` / `partGloss` / `senseGloss` in `src/lib/data.ts`; `loadChapter` adds `v.ml`. `Trans` (bits.tsx) shows a translation in Malayalam with an EN button, used on ayah cards, examples, verse checks and the verse of the day. Gap checks get a Malayalam hint line; the word sheet leads with the Malayalam meaning. The setting is in Profile and on the first onboarding screen. Credits list the translation and say the word meanings are drafts.
- 57 tests. Feed walk in Malayalam on iPhone SE and iPhone 13: no overflowing cards (the dictionary line is hidden in Malayalam, and the EN button sits after the text). English walk unchanged.

### 2026-12-23 · `2a74ae1` Saʿy: new name, logo, Night & gold theme and Home
- Name: **Saʿy · سَعْي** (“striving”, from 53:39), store name “Saʿy · Quran Arabic”; chosen after checking app stores (Fahm, Tibyān, Kalimah, Yassarnā were taken or too close). Title, home-screen name, splash, manifest, Credits (with a line on the name), progress-file error and reminder text renamed. The localStorage key and the repo URL are unchanged, so no one loses progress.
- Logo: the wordmark in Scheherazade New Bold, glyph outlines taken from the font with fontkit (scratch script), ivory letters and gold vowel marks on #0E1530. New `icon.svg`, `favicon.svg`, icon-192/512, apple-touch and maskable PNGs; the splash shows it on night blue. Mockups compared it with Amiri and a khātam version (the user chose this one).
- Theme: Night & gold (dark, now the default for new users) and Parchment (light) as new token values; `BAR` colours and the no-flash script follow. Profile's sound toggle colour updated.
- Home rewritten around understanding: coverage ring and headline, verse of the day (`verseOfDay`), streak / XP / level row, Continue that names the next step. The rings card, “Up next” and week chart left Home (Profile has the week and streak). Back link reads “‹ Home”.
- 55 tests. Checked on iPhone SE and iPhone 13 in both themes (Home fits without scrolling, verse words open the word sheet, Profile, Play); feed walk on both: no overflowing cards.

### 2026-12-23 · `e52ba19` Hadiths: the 40 Hadith of an-Nawawī
- Data: `scripts/build-hadith.mjs` → `public/data/hadith.json`. One key line per hadith (the Prophet's words, 2–16 words), each checked against the Arabic of fawazahmed0/hadith-api (`ara-nawawi`, public domain). English written for the app (the published English edition is likely under copyright, so it was only used to check meaning). Automatic matching to Quran words was tried and dropped (1 in 6 wrong: بُنِيَ → “Children”, سُنَّة → “tooth”); each word now has a hand-written gloss and lemma, linked to 248 of 294 words. Pieces (وَ + ٱلْ + word) as on verse words.
- App: `hadithFor` / `hadithCard` in the engine (a line with a word of the set, 80% of its linked words known, rotating by set); `hadithGap` in exercises (“Complete the hadith”, the word as written or a form already met). The ayah card shows hadiths too (no play button). Credits updated. Gap questions use smaller answer tiles on short screens.
- 53 tests. Checked on iPhone SE light and iPhone 13 dark (card, word sheet, gap); feed walk on both: no overflowing cards.

### 2026-12-21 · `ac9cb23` More grammar steps: iḍāfa, saying no, verb patterns
- Data (`scripts/build-forms.mjs`): `vf` = a verb's pattern (most common `VF:n` in the corpus); `gram` tags: `vf` (208 course verbs of form II–X), `neg` (lā, mā, lam, lan, laysa), `idafa` (nouns heard as “the X of …” in at least 30% and 5 of their verses: أَهْل, أَصْحَاب, بَنِي, سَبِيل…).
- Curriculum: a `SOFT` list in `scripts/build-curriculum.mjs`; each step goes in the first lesson from its earliest on with a tagged word (iḍāfa c3l5 أَهْل, verb patterns c5l1 أَرَادَ, saying no c5l3 لَيْسَ). New invariant: each placed once.
- App: three rule sets in `src/lib/grammar.ts` (3 cards each); `wordBlock` shows them right before the word, and passing the set marks them done. Word card: “Verb form IV” tile; its Forms row is one line that scrolls sideways (4 forms used to wrap and push the card past the screen). Rule examples with two words are a little smaller.
- 51 tests (each step placed once; its cards come before its word). Checked on iPhone SE light and iPhone 13 dark; feed walk on both: no overflowing cards.

### 2026-12-21 · `c5e3ec1` Clearer little words
- Data: a curated table in `scripts/build-forms.mjs` (`LITTLE`) gives 11 groups of same-meaning little words distinct glosses (لَا "no, does not", مَا "not, was not", لَمْ "did not", لَنْ "will never", إِذْ "back when", لَمَّا "once, when", عَن "away from, about"…), a `note` (when it is used, with a Quran example) and `same` (its group).
- App: the word card shows the note; the engine adds a "Same meaning, different words" compare card (the new word with up to 2 mates already met) and a verse check. Compare rows keep the Arabic beside the text (no wrap); smaller on short screens.
- 50 tests (glosses in a group differ; a set that brings لَمْ after لَا has the card with notes). Checked on iPhone SE light and iPhone 13 dark; feed walk on both: no overflowing cards.

### 2026-12-21 · `fadd57e` Tap a word in a verse
- Any word of a verse can be tapped: on word-card verses, the ayah card, and in verse checks once answered. A sheet shows the word as written, its transliteration and meaning in this verse, a play button for that very clip, **How it's built** (و "and" + ٱلْ "the" + word + ـهُ "his"…) and the word it comes from (meaning, type, root, times in the Quran, Learned / New).
- Data: `build-forms.mjs` writes each verse word's pieces as a 5th element of the token in `public/data/verses/*.json` (41,598 words in more than one piece; the app fills in "the" and the word's own gloss). Verse files +25% gzipped.
- New `src/components/WordSheet.tsx` (`VerseText`, `WordSheet`); `playClip()` in audio.ts.

### 2026-12-21 · `d09dd72` "Can't listen now? Skip" on listening questions
- For learners in a public place: a listening question ("Tap the word you hear", and "hear a letter" in the letters course) has a **Can't listen now? Skip** button. Skipping doesn't count as wrong; the set's other listening questions (and their retries) drop out. Audio stays on, and the next set has listening again. The lesson player (Run page) does the same for the rest of that lesson.
- Feed: `noListen` (set numbers) joins the existing filter that drops listening cards when audio is off; `Choice` takes `onSkip`.

### 2026-12-21 · `20a19e6` The same hint in "What does the highlighted word mean here?"
- The look-alike and several-meaning verse check now also highlights the word's meaning in the translation, with the same rule (only while the verse has other words the learner doesn't know). Shared helper `hintSpan()` in `src/lib/exercises.ts`.
- 48 tests (the sense check gets the hint for over half of its verses, and loses it once the other words are known).

### 2026-12-21 · `45c5db5` "Complete the verse": the missing word's meaning highlighted in the translation
- **Why:** beginners couldn't tell which part of the English belonged to the blank.
- `glossSpan()` in `src/lib/exercises.ts` finds the word's own word-by-word gloss in the verse translation by its content words (pronouns, "surely", "may"… don't count on their own); it finds a place in about 79% of course verses and highlights nothing otherwise.
- The hint shows only while the verse still has other words the learner doesn't know (box ≥ 1); once all the others are known, the verse is the clue. Known words are set per session by `setSession()`.
- 47 tests (gloss matching; hint on, then off once the other words are known).

### 2026-12-21 · `34a73f5` Open dictionary (Wiktionary), Scheherazade font, aligned lists, more meanings
- **Dictionary:** Oxford's API is paid and closed, so the open one is Wiktionary (CC BY-SA 4.0) through the kaikki.org extract. `scripts/dict-filter.mjs` keeps the 11,003 entries that match course words; `scripts/build-dict.mjs` picks each word's entry and senses by how well they fit quran.com's per-verse glosses (قَوْم → "people", not the verbal noun "rising"; ثُمَّ → "then"), and writes `scripts/dict.json` (2,480 words, 973 of the first 1,198). Credited on the Credits page.
- **Inconsistencies fixed with it:** every basic verb now reads "he did" (عَمِلَ "does" → "he did", ءَاتَى "gives" → "he gave", "has taken" → "he took"; a small checked table for the rest); feminine words the corpus didn't tag are paired from the dictionary when glossed alike (كَبِيرَة → كَبِير; حَسَنَة, سَيِّئَة kept apart); 7 more several-meaning words found by the dictionary (جَنَّة, يَمِين, أَخَذَ, بَعَثَ, لِسان, جِنَّة, ذَكَرَ; 25 in all). Word cards show a quiet "Dictionary" line with up to 3 meanings.
- **Alignment:** Arabic font Amiri → Scheherazade New (Amiri set vowel marks in a high row above the letters); Words list has a fixed Arabic column so meanings line up, and a word's forms line up under it; Profile's Daily goal no longer truncates; pronouns show "pronoun" (not "noun"); Allah reads "allāhi", "wallāhu" (not "al-lahi").
- **Fit:** word cards on iPhone 13 trimmed a little (hero padding, verse padding) for the new line; feed walk on iPhone 13 and SE: no overflowing cards, no errors. Scheherazade's license is in `public/fonts/OFL-Scheherazade.txt`.
- **Limits:** look-alike compare cards show each word in a few words of a verse; sense checks use verses of ≤ 11 words with a translation of ≤ 120 characters (no overflow on iPhone SE); عَيْن has its eye picture back; catch-up sets always have at least 8 reviews.

### 2026-12-21 · `b552c09` Word families: each word with its forms, look-alikes and meanings together; grammar just in time
- **Why:** learners found the path hard to follow: words and their forms came apart, grammar steps came on their own, and look-alikes (مَا what / مَا not) and words with several meanings were met separately, so they got mixed up. The marhaba! app's idea of grammar shown on the word itself (tap a word for labelled pieces) fits this.
- **Families:** each word lesson carries `fam` (word → up to 2 forms); the feed teaches the word, then its forms, each form card showing **How it's built**: colour-coded pieces (`parts` in forms.json, from the corpus segments) with what each piece means, and what changed in the word (plural, past…). Remaining forms come in "More forms" lessons, a few forms of one word at a time. A form's check asks its meaning among its own family.
- **Look-alikes together:** `alike` in words.json links course words written with the same letters (60 groups); they go in the same lesson and the same step, with a compare card and a check on a real verse: "What does the highlighted word mean here?"
- **Several meanings:** `senses` (hand-picked list in build-forms.mjs, 18 words) with one verse per meaning, found by the per-verse gloss; compare card and the same verse check. The word's main meaning is its first sense.
- **Grammar just in time:** no separate grammar steps any more; `intro` on the lesson that first needs a rule, whose cards come inline right before that word or form. Earliest lessons spaced out (the 3 … passive 34); a due rule pulls forward the next word that shows it.
- Engine: word steps group look-alikes and families (`wordSteps`), one step per set when it has 4+ cards. 43 tests; feed walk on iPhone 13 and SE: no overflowing cards, no errors.

### 2026-12-18 · `015a351` Feminine grammar step
- **New step g-fem "She, her: feminine forms"** after the past step (word lesson 22): ـَة for a woman (مُؤْمِن → مُؤْمِنَة), -āt for women, and ـَتْ "she did" (قَالَ → قَالَتْ), with a note that Arabic says "she" for things too. The past step's examples no longer use "she said".
- **Data:** `build-forms.mjs` tags verbs with a feminine person (3FS, 2FS, 3FP…) as `fem`, and pairs 71 feminine describing words with their masculine word (`femOf` in words.json); their occurrences become that word's feminine forms (77 feminine forms). Present glosses get their -s ("she/it guides"). Paired feminine words of course words are no longer taught as separate words and are hidden from the Words list (they show as forms); saved progress on them is kept.
- **Example verses:** a word keeps the short verses build-data chose first (the word card shows the first); up to 2 short verses with its very form are added after them for gap exercises, so cards still fit the screen.
- **App:** form label "feminine"; a test checks مُؤْمِنَة comes as a form of مُؤْمِن after g-fem and "she said" is a form of قَالَ. 41 tests.

### 2026-12-18 · `22bb851` Basic forms first, short grammar steps, design D
- **Basic forms first.** New `scripts/build-forms.mjs` reads the Quranic Arabic Corpus morphology and tags every recited token with the grammar it shows (al-, wa-/fa-, bi-/li-/ka-, plural, dual, attached pronoun, past person, present, command, passive). Each word's base form is now its simplest recited form: a singular noun without affixes, a verb as "he did" (قَالَ he said), with its own clip and verses that have that very form. 943 base forms changed. A word never recited plainly gets `need` (the grammar it needs first); one only recited with wa-/bi- in front is shown without it (no clip then).
- **Forms inventory.** `public/data/forms.json`: up to 4 common other forms of each of the top 1,600 words (2,297 in all), e.g. يَوْم → ٱلْيَوْم, أَيَّام, يَوْمَيْن; قَالَ → قَالُوا, يَقُولُونَ, قُلْ. Glosses are tidied (no "(the)", the person said for verbs: "they believed").
- **Course.** `build-curriculum.mjs` places 10 grammar steps at fixed points, keeps words that need grammar until it is taught, and adds lessons of 6 forms (forms of words already learned that only need grammar already taught, most frequent first; right after a grammar step, its own forms). New invariants: no word or form before its grammar, no form before its word.
- **App.** Lesson kinds `grammar` and `forms`; `src/lib/grammar.ts` (rule cards + checks), a rule card, a "New form" card ("Form of يَوْم · Shows plural"), a Forms line on word cards, forms under a word on Words and root pages. Distractors for a form come from forms showing the same grammar; "complete the verse" only uses a verse with that very form. Forms don't count toward words learned or levels.
- **Design D in the app** (from the design board): new tokens, `src/components/Ornament.tsx` (girih, arch, khatam, star, divider), iOS-style header, Summary Home with three rings, new feed bar, floating verdict sheet, Set complete with medallion, arched word card with info tiles, white option cards with right/wrong badges, Profile with khatam level and awards, week dots, word strength bar and grouped settings with switches, Words with a search field and segmented filter. Fraunces removed (files, preload, precache, Credits).
- Flag/report a word: postponed until there is a server (see Ideas).
- Checked: 40 tests, build, Playwright on iPhone 13 and SE in light and dark (Home fits without scrolling, word/rule/form/question/verdict cards, a walk of 2 sets).

### 2026-12-16 · `e366151` Calm redesign: Ivory & emerald, light by default, dark switch
- New palette and tokens in `src/index.css` for light and dark; the theme no longer follows the phone. Header moon/sun button switches it; no flash on load.
- Restyled every screen: softer cards and buttons with hairline borders and warm shadows, a hero card with a faint star pattern, a thinner level ring with a gold bead, calmer right/wrong bars, an emerald medallion on "Set complete", gold "New" tag and verse hairline, quieter confetti.
- Fraunces (OFL, self-hosted, precached) for headings; credited in Credits.
- Logo, favicon, PNG icons (maskable one inside the safe zone), splash and manifest colours moved to emerald and gold.
- Checked with Playwright on iPhone 13 and SE in both themes: Home fits without scrolling, feed walk of 2 sets with no overflow or errors, switch persists after reload.

### 2026-12-11 · `a2bb43c` Reminders server: fix clean install in CI
- `push/` pins `@types/node@22` so `npm ci` works on the CI's npm (wrangler and vitest wanted different versions).

### 2026-12-11 · `6f46ecc` Notifications: practice and adhkar reminders (Web Push)
- **Reminders server** `push/`: Cloudflare Worker + D1. `POST /subscribe`, `/unsubscribe`, `/done` (goal met today), `/test`; only the site's origin (and localhost) may call it. A cron every 15 minutes sends what is due in each device's own time zone, once per day per kind, skips practice when the goal was met, and drops dead subscriptions (404/410 or 5 failures). Web Push via `@block65/webcrypto-web-push` (VAPID + aes128gcm). Scheduling is pure and tested (`push/test/schedule.test.ts`, 8 tests).
- **App:** `src/lib/push.ts` (status, subscribe, update, unsubscribe, test, goal reporting), Profile → Reminders (`RemindersSettings.tsx`) with three times and "Send a test notification", the one-time offer on the set-complete card, push and tap handlers in `public/sw.js` (an open app is moved to the page by a message, `src/main.tsx`).
- **Adhkar page** for the adhkar reminders, using texts already in the app; repeat counts from Ḥiṣn al-Muslim.
- Checked: the Worker locally (`wrangler dev`): CORS, input checks, storing, cron picking a due row, unsubscribe. A real Chromium subscription to Google's push service, stored by the Worker; `/test` accepted by the push service. A push delivered to the service worker shows the notification with the right text, icon and link; the tap message opens the page. iPhone (not installed) shows the Home Screen note.
- Fixed: the "Sound is off" tip pointed at the removed header speaker button; it now says Profile → Settings.

### 2026-12-10 · `823d457` New home, no tab bar, search + profile in the header
- **Tab bar removed.** The header has the logo (home), a search icon that opens Words with the search box focused, and a profile avatar. Other pages show a back arrow. The header mute button is gone (mute stays in Profile → Settings).
- **Home redesigned:** greeting with a streak chip, a large level ring (level number, tier, words to the next level), two tiles (XP today with the goal ring, % of the Quran), an "Up next" card with the next words and their meanings (or the dua title) plus a "N to review" chip, and the Play button fixed at the bottom. Fits iPhone 13 and SE.

### 2026-12-10 · `a233a07` Play button at the bottom; no automatic audio
- **Play moved to the thumb zone.** Research on one-handed phone use (Hoober's grip studies, the "thumb zone") puts the easiest reach at the bottom centre, so Play is now a full-width button docked just above the tab bar, with "Next:" above it. Level card and stats sit at the top. The button pulses with a soft glow instead of growing and shrinking.
- **No sound in advance.** New-word cards, letter cards, listening questions, answers (choice, spell, type) and match tiles no longer play audio by themselves. Sound plays only when you tap a speaker button. Right/wrong chimes are unchanged.

### 2026-12-10 · `ff539eb` Play button + swipe feed instead of the lesson path
- **No more path.** Home is a level card, one big Play button ("Next:" shows the coming words) and a line of stats. Units, nodes, crowns-as-navigation, test-outs and unlock rules are gone (`/lesson/*`, `/test/*` redirect to `/play`).
- **Engine** (`src/lib/engine.ts`, simplified from Inkwell's `packages/engine` select): walks `curriculum.json` as one stream, skipping learned words and finished duas. Each set = 1–2 new steps (teach card, then a check, re-asked later) + due words + weak words, one match, a "verse you can read" card, never the same word twice in a row. A dua step gets a set of its own. More than 30 due → catch-up mode.
- **Feed** (`src/components/Feed.tsx`): vertical scroll-snap, one card per screen. You can't swipe past an unanswered question. Right answers auto-advance. Wrong ones show the answer and a Next button and come back (at most 4 retries a set). Each set is scored when its end card is reached (or when you leave). Then the next set is added below, so the feed never ends.
- **Levels by words learned** with named tiers. Profile shows the tier and words to the next level.
- Home fits iPhone SE (compact layout under 700px height). Old progress carries over (cards kept; lesson crowns no longer used).

### 2026-12-10 · `8820d8b` Simpler, no repeats; root sheet inside lessons; Duas tab removed
- **Duas tab removed** (pages `Duas.tsx`, `DuaPage.tsx` deleted; `/duas` and `/dua/:id` go to Learn). Prayer and dua lessons stay in the course. The library and tasbih counter are in git history if the section comes back in a new form.
- **Root in a lesson opens a sheet** with the word family (form, meaning, strength, audio) over the lesson. It no longer navigates to the old root page, so Back no longer drops you out of the lesson.
- **Verses don't run together:** 12px gap between slides in the verse carousel (scroll position math includes the gap).
- **Less repetition:** header shows streak, daily goal and sound only (level is on Profile); the Learn page has just the Continue button and the unit (stats box, "x/y done · unit n of 40" line and the bottom prev/next buttons removed; the arrows on the banner remain); footer removed (links live in Profile). Profile shows 3 stats (streak with freezes, words, % of the Quran) without explainer paragraphs. End screen shows XP, accuracy, time; shorter coverage/refresh lines. Dua cards in lessons: title, when, a play icon, the text, source. The per-question "can't listen" link was removed (the headphones button and first-screen offer remain). Shorter onboarding text.

### 2026-12-10 · `7fe9e31` Own logo, launch splash, icons instead of emoji, calmer word card
- **Learn page layout reverted** to the winding path (the fit-to-screen request was about lesson screens).
- **Logo and splash.** New logo (gold eight-point star around an open book on teal) for favicon, header and home-screen icons (PNGs re-rendered). Opening the app shows a teal launch screen with the logo and "Quran Arabic" until the course has loaded (at least ~1 s when opened from the home screen); manifest background is teal to match.
- **No more emoji.** A small set of custom line icons (`src/components/Icon.tsx`) replaces emoji in the header, lesson bar, path nodes, crowns, achievements (now gold medallions), toasts, end screen (a medal badge), dua sections, onboarding and Profile. Labels were shortened ("Review", "Once more", "Can't listen now?").
- **Word card.** Picture centered on top only when the word has a real picture; "New" is a corner tag; chips are icon + number ("475×", root). The verse carousel has no "swipe" text: dots sit inside the verse box, appear briefly at first and while swiping, then fade out.

### 2026-12-10 · `fca4995` Everything fits on one screen; swipe through verses
- **Learn page fits the screen.** The unit map is a compact snake grid (4 per row, node size set by screen height), the stats sit on one line, the Continue button is one line, and the footer is hidden on this page. The alphabet chart link moved to Profile.
- **New-word card fits the screen.** A picture (if the word has one) sits beside the word instead of above it; the calligraphy tile that only repeated the word is gone from this card. The tags are on one short line, and the verse text is smaller on short screens.
- **Swipe for verses.** "Show another verse" is replaced by a swipe carousel (CSS scroll-snap) with dots and arrow keys; verses load only when near.
- Checked with Playwright on iPhone 13 (390×664) and iPhone SE (375×568): home, word cards and 16 lesson screens have no page scroll; swiping moves the dot.

### 2026-12-10 · `78f9ecb` One course, review inside lessons, one unit at a time
- **One course.** Quran words and prayer/dua lessons are now one path (`scripts/build-curriculum.mjs` reads `duas.json`). A dua word that is also a Quran word is one word: its progress is kept on the Quran word (`d.canon()`), so it is reviewed once and counts everywhere.
- **Simple to hard.** Unit 1 is the most frequent plain nouns (pictured ones count 4× so they come first, one word per meaning), then little words, more nouns, first verbs, then the rest by frequency with root families.
- **Review is built in.** Each lesson mixes in up to 4 due words (3 in prayer lessons and checkpoints), most overdue first, after the first teaching cards, tagged "🍂 Review". The Review tab and the "words fading" card are gone; the word-strength chart moved to Profile. The end screen says how many fading words were refreshed.
- **Learn page** shows the current unit only, with ‹ › to browse and "Back to my lesson". Prayer lessons have gold nodes.
- **Audio off for this lesson:** 🎧 in the lesson bar and a "Can't listen right now?" prompt on the first screen. It stops recitation, hides speaker buttons and drops listening exercises for that lesson; the right/wrong sounds stay on. The old 1-hour pause and the "main course" setting are gone.
- **Layout fixes:** Match the pairs is one grid, so each row of tiles lines up (Arabic tiles were taller than the English ones). The blank in "Complete the verse" sits on the line instead of below it. The Quran's small meem mark (ۢ ۭ) is dropped from single words, where it drew as a stray letter.
- **Illustrations:** the automatic root→emoji pictures were often wrong ("others" = mosquito, "great" = bone, "go" = gold coin, "madness" = garden). They are replaced by a hand-checked lemma→SVG list and 47 new drawings (book, people, family, body, places, time, nature, food, objects). `npm run illustrate` applies it.
- **Old progress** is matched once (`syncCourse`): dua-word cards move onto their Quran word, and new word lessons whose words are all learned count as done. Prayer lesson ids (d1–d31) are unchanged, so their crowns carry over.
- Onboarding no longer asks which course to start with. A prayer lesson opened from the duas library is never locked.

### 2026-12-10 · `4a1a460` Duas track, mute, audio fix
- **Audio bug fixed:** about 40% of word clips were a different word, because the API counted pause marks (ۖ ۗ ۚ) as words. `scripts/fix-audio.mjs` re-points every word to a clip of exactly that word (0 mismatches left). The old re-encoded sprite files were removed, and clips now stream from the CDN.
- Mute switch and a "Can't listen now" button.
- New prayers & dhikr track. Its words are linked to the same Quran words, so learning a dua word also counts toward Quran progress (310 of 375 words).
- Duas library (`/duas`, `/dua/:id`) with recitation and highlighting, tap-a-word meanings, a transliteration toggle and a tasbih counter (+5 XP per dua per day).
- New exercises: put the phrase in order, and "when do you say this?".
- Onboarding asks which course to start with (`settings.focus`).

### 2026-12-10 · `0a7f454` MVP → full course
- Gamification core, full course path with checkpoints and test-outs, more exercise types, letters course, service worker with offline support and an update toast.

### 2026-12-10 · `61edb3f` Initial commit
- MVP pushed to GitHub, then made public and deployed to GitHub Pages.

## Working on it

- **Where to work:** the owner's clone is `~/code/quran-arabic` (from https://github.com/adhilsaeem/quran-arabic; `git pull` first, `npm ci` once). The old copy on the HDD (`/run/media/adhil/HDD/Quran/quran-arabic-source`) is far behind. The HDD is FAT32, so npm can't create symlinks or executables there; if you must start from it, build in a copy:
  ```bash
  rsync -a --delete --exclude node_modules --exclude .git --exclude dist ./ /tmp/qa/ && cd /tmp/qa && npm ci && npm test && npm run build
  ```
- **Data scripts:**
  - `npm run duas` rebuilds `public/data/duas.json` from `scripts/duas-source.mjs`. Add new duas there (and add new lessons to `DUA_ORDER` in `build-curriculum.mjs`).
  - `npm run curriculum` rebuilds the one course from `words.json` + `duas.json`. Run it after `npm run duas`.
  - `npm run illustrate` sets word pictures from `PICTURES` in `scripts/svg-more.mjs` (keyed by lemma; add a gloss test for words with several meanings, like عَيْن eye (the picture follows its main meaning)).
  - `npm run forms` (`scripts/build-forms.mjs`) sets each word's base form, clip, verses and `need`, and writes `forms.json`. It needs `scripts/raw/morphology.txt` (gitignored; download `quran-morphology.txt` from github.com/mustafa0x/quran-morphology) and `public/data/verses/`. It rewrites `words.json` in place, so run it on a fresh `words.json` from `build-data.mjs` (or the committed one: it is idempotent enough, but check the counts it prints). Then `npm run illustrate && npm run curriculum`.
  - `npm run ml` downloads the Malayalam verse translation (`scripts/fetch-ml.mjs`, raw files in `scripts/raw/ml/`, gitignored) and builds `public/data/ml.json` from `scripts/ml-glosses.json` (`scripts/build-ml.mjs`, which fails on missing or clashing meanings). Run `node scripts/build-ml.mjs` after `forms`/`curriculum` if word ids change, and add meanings for new words to `ml-glosses.json`.
  - Text: app text goes in `t('…')` (English only, placeholders `{n}`); learning content in lessons goes in `lt('…')` (a function, read when drawn; constants marked `lk('…')`) and needs Malayalam. `node scripts/ui-keys.mjs` lists keys with no Malayalam in `scripts/ml-ui.json`; `build-ml.mjs` fails on any missing key or placeholder mismatch. Grammar cards: `scripts/ml-grammar.json` (same rules and examples, in order, as `GRAMMAR`); notes: `scripts/ml-notes.json`.
  - `npm run hadith` (`scripts/build-hadith.mjs`) writes `public/data/hadith.json` from its hand-checked table (key line, English, a lemma and gloss for each word). It needs `scripts/raw/hadith/ara-nawawi.json` (gitignored; the curl line is at the top of the script) and checks each line is in it. Run it after `forms`/`curriculum` if word ids change.
  - `npm run dict` (`scripts/build-dict.mjs`) rebuilds `scripts/dict.json` from `scripts/raw/wiktionary-ar.jsonl` (gitignored). To refresh that file: `curl -sL https://kaikki.org/dictionary/Arabic/kaikki.org-dictionary-Arabic.jsonl | node scripts/dict-filter.mjs public/data/words.json > scripts/raw/wiktionary-ar.jsonl` (~1 GB streamed, 8 MB kept). Run `dict` before `forms`, which reads it. Basic verb glosses that rules can't make are `VERB_EN` in build-forms.mjs.
  - `scripts/fix-audio.mjs` is superseded by `build-forms.mjs`; don't run it after `forms`.
  - Grammar rule content lives in `src/lib/grammar.ts`; their ids, categories, order and earliest lesson are in `GRAMMAR` at the top of `build-curriculum.mjs` (keep the two in step). The hand-picked several-meaning words are `SENSES` in `build-forms.mjs`.
- **Reminders server (`push/`):** its own package (`cd push && npm ci && npm test`). Run locally with `npx wrangler d1 execute quran-arabic-push --local --file schema.sql`, a `push/.dev.vars` file with `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` (throwaway keys; ignored by git), then `npx wrangler dev --test-scheduled` (trigger the cron at `/__scheduled`). Build the app against it with `VITE_PUSH_URL=http://127.0.0.1:8787 VITE_PUSH_PUBLIC_KEY=… npx vite build`.
  - Deploy: `.github/workflows/push.yml` runs on changes under `push/`. It finds or creates the D1 database, applies `schema.sql` and deploys. Needs repo **secrets** `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `VAPID_PRIVATE_KEY` and repo **variable** `VAPID_PUBLIC_KEY`; without the Cloudflare ones it only tests.
  - The site build reads repo variables `VITE_PUSH_URL` (the Worker's workers.dev URL, set after the first deploy) and `VAPID_PUBLIC_KEY`.
  - Never change the VAPID keys casually: every existing subscription is tied to the public key. The pair was made on 2027-01-02; the owner keeps it in `~/.config/quran-arabic-vapid/` (private key file mode 600; back it up somewhere safe). Repo variable `VAPID_PUBLIC_KEY`, repo secret `VAPID_PRIVATE_KEY`, repo variable `VITE_PUSH_URL` = the Worker's URL.
  - A brand-new Worker's first deploy can fail right after upload with “workers.dev subdomain … script does not exist [10007]” (Cloudflare catching up); running the workflow again fixes it.
- **Deploy:** Cloudflare Pages only. `.github/workflows/deploy.yml` runs the tests and the build on every push to `main`, then its `cloudflare` job uploads `dist` (it needs secret `CLOUDFLARE_API_TOKEN`: a Cloudflare API token with Account → Cloudflare Pages → Edit; `CLOUDFLARE_ACCOUNT_ID` is set). By hand: `scripts/deploy.sh` after `npx wrangler@4 login` once. For reminders, pass `VITE_PUSH_URL`/`VITE_PUSH_PUBLIC_KEY` in the environment (or as repo variables for CI).
- **Reports server (`reports/`):** its own package (`cd reports && npm ci && npm test`; `test/alerts.test.ts` runs the Worker on a local D1 through wrangler's platform proxy). Locally: `npx wrangler d1 execute quran-arabic-reports --local --file schema.sql`, a `reports/.dev.vars` with `ADMIN_TOKEN=<any test password>` (ignored by git), `npx wrangler dev`, then build the app with `VITE_REPORT_URL=http://127.0.0.1:8787`. Deploy by hand: `cd reports && npx wrangler deploy` (apply `schema.sql` with `--remote` after schema changes). Set or change the admin password: `cd reports && npx wrangler secret put ADMIN_TOKEN`. Without it the admin page says the password isn't set. The app uses the deployed Worker's URL unless `VITE_REPORT_URL` is set.
- **State:** all writes go through `commit()` in `src/lib/store.ts`. The localStorage key is `quran-arabic-state-v2`. New fields need a default in `fresh()` and handling in `migrate()` in `src/lib/game.ts`. `state.course` records the course layout progress was matched to; bump it and extend `syncCourse()` if lesson ids change again.
- **Screenshots:** Playwright scripts that walk a lesson on an iPhone-sized page were used to check every exercise screen (not committed).
- oxlint crashes on the dev machine ("Illegal instruction"), so lint isn't run locally.

## Known issues
- Meanings of the 741 words outside the course were written in one pass (not reviewed one by one against several verses like the course words); a few may read narrower than the word. Words outside the course without brackets were not reviewed.
- Anyone who added the app to their Home Screen from the old GitHub Pages address must add it again from https://quran-arabic.pages.dev/ (the old address is gone, and there is no forwarding page). Their recitation cache downloads again.

- Malayalam word meanings are a first draft written for the app, not from a published word-by-word; a native speaker's check is wanted (start with the words in the first lessons and the little words). Where the English gloss was wrong for the word, the draft went by the Arabic and its verse. Malayalam has no word for “the”, so 106 forms read like their word (رِزْق / ٱلرِّزْق both ഉപജീവനം); answer choices never offer two with the same meaning.
- In Malayalam, hadith lines, lesson titles and the dictionary line are still English. The lesson text, grammar cards and notes were written for the app (not by a native reviewer): worth a check, especially letter hints. On the smallest phones the dots under a long example verse can sit on its last visible line until it is scrolled.
- The “NEW FORM” label touches the hamza of tall words like ٱلْأَرْض (in both languages); more space pushes one card over on iPhone 13.
- The Hijri date on Home is the Umm al-Qurā calendar from the browser; it can differ by a day from local moon sighting, and is left out where the browser has no Islamic calendar.
- Saʿy is the app's name, but the repo and the URL are still `quran-arabic`.
- Reminders: on iPhone/iPad they only work once the app is added to the Home Screen (iOS 16.4+). They can arrive up to 15 minutes after the chosen time. If the time zone of the phone changes, it is picked up the next time reminders are saved.
- The engine uses simple Leitner boxes, not Inkwell's IRT/Elo model; difficulty is picked by box (stronger word → harder exercise).
- Leaving the feed mid-set keeps the answers given, but a dua set left halfway is not marked done and comes up again in full.
- hisnmuslim.com allows playback from other sites but states no licence for its recordings: permission should be asked. Without it, delete `scripts/dua-audio.json` and run `npm run duas`: those prayers then have no Play button. The line cuts were checked by a speech model, not yet by ear.
- No sound (no recording): 33 prayers as a whole, 58 single dua words, all hadith words and the letters. Letter lessons have no listening questions, so beginners don't hear the letters.
- The Malayalam of the prayers (`scripts/ml-duas.json`) is a draft: a native speaker, ideally a teacher, should check it.
- Word clips were checked by script, not all by ear.
- The "% of the Quran" figure counts only Quran words; dua-only words count as words learned but add no coverage.
- `scripts/build-data.mjs` still sets emoji pictures and an old curriculum; run `illustrate` and `curriculum` after it (noted at its top).
- 2,114 of 4,778 words are never recited in their basic form; 108 of them are in the course and wait for their grammar step (e.g. ٱلنَّاس after plurals). Words only recited with wa-/bi- in front are shown without it and have no clip of their own.
- Glosses come from quran.com's word-by-word English, tidied by rules (no "(the)", subject for verb forms, basic verbs in the past). Present-tense glosses of forms are the verse's own and can still be contextual.
- The "Complete the verse" hint finds no place for about 1 in 5 verses (the gloss and the translation word differently, e.g. "slaves" / "servants"); those show no highlight.
- Dictionary meanings are matched automatically; a few may be off (rare senses first, or a word with no Quran-like sense gets none). The meanings are Wiktionary's, shortened, and can be terse ("to affect; to put; to make"). The Dictionary line is one line (cut with …) and hidden on very short screens (iPhone SE) so the word card fits.
- Feminine pairing is by rule (feminine lemma = masculine + ـَة, both describing words, same root), plus dictionary pairs when glossed alike, and a few lexicalised ones are kept apart by hand (`KEEP_APART` in build-forms.mjs: مُصِيبَة, ٱلْوَاقِعَة, صَالِحَات). Feminine present glosses read "she/it …" since Arabic uses "she" for things too.
- Only ~520 of the 2,297 forms come up in the course (6 per forms lesson); the rest show on word cards and the Words page once their grammar is done.
- On iPhone SE, an exercise card with a long prompt can run about 10px past the screen and needs a small scroll. A word card with forms and a two-line verse can reach into its bottom padding (under the swipe arrow) by about 17px.
- Hadiths: words are linked to course words by hand from a lemma; 46 of 294 have no link (no Quran word in that sense). There are no recordings so hadiths have no listening. 5 lines (3, 6, 14, 19, 27) use words outside the course and never come up. A gap question with a 3-line hadith reaches about 20px into the card's bottom padding on iPhone SE.
- The carry-over toast text still names saay-app.github.io, but it only shows after a carry link, which nothing sends now (`old-site/` was never published). 
- Accounts have no password on purpose: anyone who knows (or guesses) a username and its name can open and change that progress. Wrong names are limited (10 an hour per device, 20 per username), but names are not secret. Good enough for learning progress; an optional PIN is in Ideas. Joining two copies takes the higher XP rather than adding, so XP earned on two devices while both were offline can come out lower than the sum (lessons, cards and days are all kept).
- Reports: the admin password is one shared secret (no accounts, no 2FA); anyone with it can change or delete reports. A report the server refuses as malformed (400) is dropped with a “thanks” toast. The rate limit is per IP per day, so people behind one network share it.
- Progress saved on the old GitHub Pages address can't be reached any more (the site is off); the `old-site/` forwarding page was never published.

- Pace: the numbers come from simulated learners, not real ones. Someone who forgets about 4 in 10 words still gathers reviews slowly (about 125 due after 30 days at 4 sets a day).
- Placement: the words between two rounds are taken as known without being asked; the ones that aren't come back within 3 weeks and start over when missed.

## Ideas / next
- [ ] Grammar one idea at a time (plan with the owner first): rules, forms and comparison cards now often arrive together in one set
- [x] Dictionary-style meanings for course words and forms
- [x] Dictionary-style meanings for the ~700 words outside the course
- [ ] Real recordings for the dua words outside the Quran and for hadith words (a reciter, or a licensed set)
- [ ] Real recordings for the 28 letters (and their vowel signs), for the letter lessons
- [x] Login and cloud sync (username + name, `sync/` Worker)
- [x] Accounts: numbers in the admin page
- [x] Ask new users to make an account or sign in (with Skip)
- [x] One-time account offer on Home for people who set up the app earlier
- [ ] Accounts: an optional PIN; a custom domain
- [ ] Recordings for the non-Quranic dua words
- [x] One mixed course, review built into lessons, one unit at a time on Home
- [x] Play button + engine-built swipe feed instead of the lesson path
- [ ] Everyday conversational words as a later phase of the stream (needs a word list and a curriculum phase)
- [ ] Bring back a dua library (read/recite any dua) in a form that fits the feed
- [x] Automatic pace: faster for those who remember, gentler for those who forget
- [x] "I know this" on new words; placement check
- [ ] Tune the pace with real use (`PACE` and `updatePace` in game.ts: words per set, thresholds)
- [x] Achievement for finishing the prayer lessons ("Prayer by heart")
- [ ] Achievement for dhikr streaks
- [x] Clearer glosses for same-meaning little words (e.g. "when (idhā)" vs "when (lammā)")
- [x] Reminders (daily practice) via Web Push
- [x] Deploy the reminders server (Cloudflare secrets) and set `VITE_PUSH_URL`
- [x] Calm "Ivory & emerald" look, light by default with a dark switch
- [ ] Optional "match my phone" theme setting (follow the system light/dark)
- [ ] Malayalam: hadith translations and lesson titles; a native review of `scripts/ml-glosses.json`; maybe a choice of the other Malayalam translations (Quran.com 80, 224)
- [x] Move hosting to Cloudflare Pages (GitHub Pages and Vercel removed)
- [x] Pick one main address (quran-arabic.pages.dev) and point Share/preview links and the push ORIGIN at it
- [x] Report button in lessons + admin page for reports
- [x] Set the admin password (`wrangler secret put ADMIN_TOKEN`)
- [x] Reports: push alert to the admin on a new report
- [ ] Reports: a custom domain for the admin page; reports from the Words/root pages too; email alerts (need a domain for sending)
- [x] Auto-deploy to Cloudflare on push (workflow ready)
- [x] Add repo secret `CLOUDFLARE_API_TOKEN` (turns on the Cloudflare job)
- [ ] Maybe a custom domain or a Pages project named after Saʿy (progress is saved per address, so it needs a carry-over like `old-site/`)
- [ ] Ship a display serif (e.g. Fraunces) for headings, as in the mockup, if it stays light enough offline
- [x] Basic forms first; short grammar steps; other forms after their grammar
- [x] Design D (Summary home, Islamic ornament) in the app
- [x] Skip a listening question ("Can't listen now?"), with no more listening in that set
- [x] Flag / report a card while learning (reports Worker + admin page)
- [x] Feminine forms: grammar step g-fem, مُؤْمِنَة as a form of مُؤْمِن, "she did" verb forms
- [x] Tap any word in a verse to see its pieces and grammar labels (like marhaba!), using the same `parts`
- [ ] Classical grammar terms on each rule (ٱلْجَمْع, ٱلْمُثَنَّى…, from the tradition Sībawayh began); planned, put off for now
- [x] Example verses on the look-alike compare card (one per word)
- [x] Highlight the word's meaning in the translation in "Complete the verse" and the meaning-in-a-verse check while the verse has unknown words
- [x] Open dictionary (Wiktionary) for meanings, verb glosses and feminine pairs
- [x] Hadiths in the feed: one key line from each of the 40 Hadith of an-Nawawī
- [ ] More hadiths: short everyday hadiths, then Riyāḍ aṣ-Ṣāliḥīn; a page to read them all
- [ ] Review the dictionary meanings of the first 300 words by hand; show plurals from the dictionary on noun cards
- [x] More grammar steps: the idāfa (رَسُولُ ٱللَّه), verb patterns (forms II–X), negation
