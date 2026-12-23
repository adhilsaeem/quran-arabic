// Builds public/data/hadith.json: a key line from each of the 40 Hadith of an-Nawawī (42 hadiths), split into words
// matched to the course words, so the feed can show a hadith once most of its words are known.
//
// Arabic text: fawazahmed0/hadith-api, edition ara-nawawi (Unlicense, public domain), downloaded to scripts/raw/hadith/
// (curl -o scripts/raw/hadith/ara-nawawi.json https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-nawawi.json).
// The key lines below are checked against it. Their English is written for this app (the eng-nawawi edition was only
// used to check meaning). No word-by-word data exists for hadiths: words are matched to Quran words by rule.
import fs from 'node:fs'

const RAW = 'scripts/raw/hadith/ara-nawawi.json'
if (!fs.existsSync(RAW)) throw new Error(`missing ${RAW}: download it first (see the top of this file)`)
const src = JSON.parse(fs.readFileSync(RAW, 'utf8')).hadiths

const BM = 'Bukhārī & Muslim', B = 'Bukhārī', M = 'Muslim', T = 'Tirmidhī'
// [number, key line, English, source]
const KEY = [
  [1, 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى', 'Actions are only by intentions, and each person will have only what they intended.', BM],
  [2, 'أَنْ تَعْبُدَ اللَّهَ كَأَنَّكَ تَرَاهُ، فَإِنْ لَمْ تَكُنْ تَرَاهُ فَإِنَّهُ يَرَاكَ', 'That you worship Allah as if you see Him; and if you do not see Him, He surely sees you.', M],
  [3, 'بُنِيَ الْإِسْلَامُ عَلَى خَمْسٍ', 'Islam is built on five.', BM],
  [4, 'إِنَّ أَحَدَكُمْ يُجْمَعُ خَلْقُهُ فِي بَطْنِ أُمِّهِ', 'The creation of each of you is brought together in his mother’s womb.', BM],
  [5, 'مَنْ أَحْدَثَ فِي أَمْرِنَا هَذَا مَا لَيْسَ مِنْهُ فَهُوَ رَدٌّ', 'Whoever brings into this matter of ours what is not of it, it is rejected.', BM],
  [6, 'إِنَّ الْحَلَالَ بَيِّنٌ، وَإِنَّ الْحَرَامَ بَيِّنٌ', 'The lawful is clear, and the forbidden is clear.', BM],
  [7, 'الدِّينُ النَّصِيحَةُ', 'The religion is sincere good will.', M],
  [8, 'وَيُقِيمُوا الصَّلَاةَ، وَيُؤْتُوا الزَّكَاةَ', '… and establish the prayer, and give the zakāh.', BM],
  [9, 'مَا نَهَيْتُكُمْ عَنْهُ فَاجْتَنِبُوهُ، وَمَا أَمَرْتُكُمْ بِهِ فَأْتُوا مِنْهُ مَا اسْتَطَعْتُمْ', 'What I have forbidden you, keep away from; and what I have commanded you, do as much of it as you can.', BM],
  [10, 'إِنَّ اللَّهَ طَيِّبٌ لَا يَقْبَلُ إِلَّا طَيِّبًا', 'Allah is good and accepts only what is good.', M],
  [11, 'دَعْ مَا يَرِيبُكَ إِلَى مَا لَا يَرِيبُكَ', 'Leave what makes you doubt for what does not make you doubt.', 'Tirmidhī & Nasāʾī'],
  [12, 'مِنْ حُسْنِ إِسْلَامِ الْمَرْءِ تَرْكُهُ مَا لَا يَعْنِيهِ', 'Part of a person’s good Islam is leaving what does not concern him.', T],
  [13, 'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ', 'None of you believes until he loves for his brother what he loves for himself.', BM],
  [14, 'لَا يَحِلُّ دَمُ امْرِئٍ مُسْلِمٍ', 'It is not lawful to shed the blood of a Muslim …', BM],
  [15, 'مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الْآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ', 'Whoever believes in Allah and the Last Day, let him say what is good or keep silent.', BM],
  [16, 'لَا تَغْضَبْ', 'Do not get angry.', B],
  [17, 'إِنَّ اللَّهَ كَتَبَ الْإِحْسَانَ عَلَى كُلِّ شَيْءٍ', 'Allah has prescribed doing well in everything.', M],
  [18, 'اتَّقِ اللَّهَ حَيْثُمَا كُنْتَ، وَأَتْبِعْ السَّيِّئَةَ الْحَسَنَةَ تَمْحُهَا', 'Be mindful of Allah wherever you are, and follow a bad deed with a good one: it will wipe it out.', T],
  [19, 'إِذَا سَأَلْتَ فَاسْأَلْ اللَّهَ، وَإِذَا اسْتَعَنْتَ فَاسْتَعِنْ بِاللَّهِ', 'When you ask, ask Allah; and when you seek help, seek help from Allah.', T],
  [20, 'إِذَا لَمْ تَسْتَحِ فَاصْنَعْ مَا شِئْتَ', 'If you have no shame, then do as you wish.', B],
  [21, 'قُلْ آمَنْتُ بِاللَّهِ ثُمَّ اسْتَقِمْ', 'Say: “I believe in Allah,” then be upright.', M],
  [22, 'وَأَحْلَلْتُ الْحَلَالَ، وَحَرَّمْتُ الْحَرَامَ', 'and I took the lawful as lawful, and the forbidden as forbidden', M],
  [23, 'الطُّهُورُ شَطْرُ الْإِيمَانِ، وَالْحَمْدُ لِلَّهِ تَمْلَأُ الْمِيزَانَ', 'Purity is half of faith, and al-ḥamdu lillāh fills the scale.', M],
  [24, 'يَا عِبَادِي إِنِّي حَرَّمْتُ الظُّلْمَ عَلَى نَفْسِي', 'O My servants, I have forbidden injustice for Myself.', M],
  [25, 'إِنَّ بِكُلِّ تَسْبِيحَةٍ صَدَقَةً، وَكُلِّ تَكْبِيرَةٍ صَدَقَةً', 'Every subḥān Allāh is a charity, and every Allāhu akbar is a charity.', M],
  [26, 'وَالْكَلِمَةُ الطَّيِّبَةُ صَدَقَةٌ', 'And a good word is a charity.', BM],
  [27, 'الْبِرُّ حُسْنُ الْخُلُقِ', 'Righteousness is good character.', M],
  [28, 'فَعَلَيْكُمْ بِسُنَّتِي وَسُنَّةِ الْخُلَفَاءِ الرَّاشِدِينَ الْمَهْدِيِّينَ', 'Hold to my way and the way of the rightly guided caliphs.', 'Abū Dāwūd & Tirmidhī'],
  [29, 'تَعْبُدُ اللَّهَ لَا تُشْرِكُ بِهِ شَيْئًا، وَتُقِيمُ الصَّلَاةَ، وَتُؤْتِي الزَّكَاةَ', 'Worship Allah without setting up any partner with Him, establish the prayer, and give the zakāh.', T],
  [30, 'إِنَّ اللَّهَ تَعَالَى فَرَضَ فَرَائِضَ فَلَا تُضَيِّعُوهَا', 'Allah the Most High has laid down duties, so do not neglect them.', 'ad-Dāraquṭnī'],
  [31, 'ازْهَدْ فِي الدُّنْيَا يُحِبَّك اللَّهُ', 'Do without the world, and Allah will love you.', 'Ibn Mājah'],
  [32, 'لَا ضَرَرَ وَلَا ضِرَارَ', 'No harm, and no harming back.', 'Ibn Mājah'],
  [33, 'الْبَيِّنَةُ عَلَى الْمُدَّعِي، وَالْيَمِينُ عَلَى مَنْ أَنْكَرَ', 'The proof is on the one who claims, and the oath on the one who denies.', 'al-Bayhaqī'],
  [34, 'مَنْ رَأَى مِنْكُمْ مُنْكَرًا فَلْيُغَيِّرْهُ بِيَدِهِ', 'Whoever of you sees a wrong, let him change it with his hand.', M],
  [35, 'وَكُونُوا عِبَادَ اللَّهِ إخْوَانًا، الْمُسْلِمُ أَخُو الْمُسْلِمِ', 'Be servants of Allah, brothers. A Muslim is the brother of a Muslim.', M],
  [36, 'وَاللَّهُ فِي عَوْنِ الْعَبْدِ مَا كَانَ الْعَبْدُ فِي عَوْنِ أَخِيهِ', 'Allah helps a servant as long as the servant helps his brother.', M],
  [37, 'إِنَّ اللَّهَ كَتَبَ الْحَسَنَاتِ وَالسَّيِّئَاتِ', 'Allah has written down the good deeds and the bad deeds.', BM],
  [38, 'وَمَا تَقَرَّبَ إِلَيَّ عَبْدِي بِشَيْءٍ أَحَبَّ إِلَيَّ مِمَّا افْتَرَضْتُهُ عَلَيْهِ', 'My servant draws near to Me with nothing more beloved to Me than what I have made his duty.', B],
  [39, 'إِنَّ اللَّهَ تَجَاوَزَ لِي عَنْ أُمَّتِي الْخَطَأَ وَالنِّسْيَانَ', 'Allah has pardoned my community, for my sake, their mistakes and forgetting.', 'Ibn Mājah'],
  [40, 'كُنْ فِي الدُّنْيَا كَأَنَّكَ غَرِيبٌ أَوْ عَابِرُ سَبِيلٍ', 'Be in the world as if you were a stranger, or one passing by on the road.', B],
  [41, 'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يَكُونَ هَوَاهُ تَبَعًا لِمَا جِئْتُ بِهِ', 'None of you believes until his desire follows what I have brought.', 'Kitāb al-Ḥujja'],
  [42, 'يَا ابْنَ آدَمَ! إِنَّكَ مَا دَعَوْتَنِي وَرَجَوْتَنِي غَفَرْتُ لَكَ عَلَى مَا كَانَ مِنْكَ وَلَا أُبَالِي', 'O son of Adam, as long as you call on Me and hope in Me, I will forgive you what you have done, and I do not mind.', T],
]

// ---- spelling: compare without vowels, with one alif, hamza seat and ending
const MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g
const bareOf = s => s.normalize('NFC').replace(/\u0670/g, 'ا').replace(MARKS, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤئ]/g, 'ء')
// vowelled, Quran script evened out (dagger alif → alif, ٱ → ا, no small marks or tatweel), for an exact match first
const vocOf = s => s.normalize('NFC').replace(/\u0670/g, 'ا').replace(/[\u06D6-\u06ED\u0640]/g, '').replace(/ٱ/g, 'ا').replace(/ا([\u064E\u064F\u0650\u0652])/g, 'ا').replace(/[\u064B-\u064D]$/, '').replace(/[\u064E\u064F\u0650\u0652]$/, '').replace(/ى/g, 'ي')
const textBare = s => bareOf(s).replace(/[^\u0621-\u064A ]/g, ' ').replace(/\s+/g, ' ').trim()

// ---- each word of each key line, checked by hand: "lemma|gloss here". The lemma links it to a course word
// (words.json lemma, matched without vowels; "#id" when the letters are shared); no lemma = no link (a word the Quran
// doesn't use in this sense, so its Quran gloss would mislead). Glosses are written for these lines.
const W = {
  1: ['إِنّ|only', 'عَمَل|the deeds', '|by the intentions', 'إِنّ|and only', 'كُلّ|for every', '#1420|person', '#10|what', '|he intended'],
  2: ['أَن|that', 'عَبَدَ|you worship', 'اللَّه|Allah', '#364|as if you', 'رَأَى|see Him', 'إِن|and if', '#31|not', 'كانَ|you are', 'رَأَى|seeing Him', 'إِنّ|then He surely', 'رَأَى|sees you'],
  3: ['بَنَى|was built', 'إِسْلام|Islam', 'عَلَى|on', '#1769|five'],
  4: ['إِنّ|indeed', 'أَحَد|each of you', 'جَمَعَ|is gathered', 'خَلْق|his creation', 'فِي|in', 'بَطْن|the belly of', 'أُمّ|his mother'],
  5: ['مَن|whoever', '|brings in new', 'فِي|into', 'أَمْر|our matter', 'ذا|this', '#10|what', 'لَيْسَ|is not', 'مِن|of it', '#1|then it', '|is rejected'],
  6: ['إِنّ|indeed', 'حَلال|the lawful', 'بَيِّن|is clear', 'إِنّ|and indeed', '|the forbidden', 'بَيِّن|is clear'],
  7: ['دِين|the religion', '|is sincere good will'],
  8: ['أَقامَ|and establish', 'صَلاة|the prayer', 'آتَى|and give', 'زَكاة|the zakāh'],
  9: ['#10|what', 'نَهَى|I forbade you', 'عَن|from it', 'اجْتَنَبَ|so keep away from it', '#10|and what', 'أَمَرَ|I commanded you', '|with it', 'أَتَى|then do', 'مِن|of it', '#10|what', 'اسْتَطاعَ|you are able'],
  10: ['إِنّ|indeed', 'اللَّه|Allah', 'طَيِّب|is good', 'لا|does not', '#863|accept', 'إِلّا|except', 'طَيِّب|what is good'],
  11: ['|leave', '#10|what', '|makes you doubt', 'إِلَى|for', '#10|what', 'لا|does not', '|make you doubt'],
  12: ['مِن|part of', 'حُسْن|the goodness of', 'إِسْلام|the Islam of', 'مَرْء|a person', 'تَرَكَ|is his leaving', '#10|what', 'لا|does not', '|concern him'],
  13: ['لا|does not', 'آمَنَ|believe', 'أَحَد|any of you', 'حَتَّى|until', '#178|he loves', 'أَخ|for his brother', '#10|what', '#178|he loves', 'نَفْس|for himself'],
  14: ['لا|not', '#1297|is lawful', 'دَم|the blood of', '#1420|a person', 'مُسْلِم|Muslim'],
  15: ['مَن|whoever', 'كانَ|is (one who)', 'آمَنَ|believes', 'اللَّه|in Allah', 'يَوْم|and the Day', 'آخِر|Last', 'قالَ|let him say', 'خَيْر|good', 'أَو|or', '|keep silent'],
  16: ['لا|do not', 'غَضِبَ|get angry'],
  17: ['إِنّ|indeed', 'اللَّه|Allah', 'كَتَبَ|has prescribed', 'إِحْسان|doing well', 'عَلَى|in', 'كُلّ|every', 'شَيْء|thing'],
  18: ['اتَّقَى|be mindful of', 'اللَّه|Allah', 'حَيْثُ|wherever', 'كانَ|you are', 'أَتْبَعَ|and follow up', 'سَيِّئَة|the bad deed', 'حَسَنَة|with a good deed', '|it wipes it out'],
  19: ['إِذا|when', 'سَأَلَ|you ask', 'سَأَلَ|then ask', 'اللَّه|Allah', 'إِذا|and when', '#1429|you seek help', '#1429|then seek help', 'اللَّه|from Allah'],
  20: ['إِذا|if', '#31|not', '|you feel shame', '#622|then do', '#10|what', 'شاءَ|you wish'],
  21: ['قالَ|say', 'آمَنَ|I believe', 'اللَّه|in Allah', '#33|then', 'اسْتَقامَ|be upright'],
  22: ['أَحَلَّ|and I took as lawful', 'حَلال|the lawful', 'حَرَّمَ|and I took as forbidden', '|the forbidden'],
  23: ['|purity', '|is half of', 'إِيمان|faith', 'حَمْد|and praise', 'اللَّه|to Allah', '|fills', 'مِيزان|the scale'],
  24: ['|O', 'عَبْد|My servants', 'إِنّ|indeed I', 'حَرَّمَ|have forbidden', 'ظُلْم|injustice', 'عَلَى|for', 'نَفْس|Myself'],
  25: ['إِنّ|indeed', 'كُلّ|in every', '|saying subḥān Allāh', 'صَدَقَة|is a charity', 'كُلّ|and every', '|saying Allāhu akbar', 'صَدَقَة|is a charity'],
  26: ['كَلِمَة|and the word', 'طَيِّب|good', 'صَدَقَة|is a charity'],
  27: ['بِرّ|righteousness', 'حُسْن|is good', 'خُلُق|character'],
  28: ['عَلَى|so hold to', 'سُنَّة|my way', 'سُنَّة|and the way of', 'خَلِيفَة|the successors', '|rightly guided', '|guided'],
  29: ['عَبَدَ|you worship', 'اللَّه|Allah', 'لا|not', 'أَشْرَكَ|associating', '|with Him', 'شَيْء|anything', 'أَقامَ|and establish', 'صَلاة|the prayer', 'آتَى|and give', 'زَكاة|the zakāh'],
  30: ['إِنّ|indeed', 'اللَّه|Allah', 'تَعالَى|the Most High', 'فَرَضَ|has laid down', 'فَرِيضَة|duties', 'لا|so do not', '|neglect them'],
  31: ['|do without', 'فِي|in', 'دُنْيا|the world', '#178|will love you', 'اللَّه|Allah'],
  32: ['لا|no', '|harm', 'لا|and no', '|harming back'],
  33: ['بَيِّنَة|the proof', 'عَلَى|is on', '|the one who claims', 'يَمِين|and the oath', 'عَلَى|on', 'مَن|the one who', '|denies'],
  34: ['مَن|whoever', 'رَأَى|sees', 'مِن|of you', '#537|a wrong', '|let him change it', 'يَد|with his hand'],
  35: ['كانَ|and be', 'عَبْد|servants of', 'اللَّه|Allah', 'أَخ|brothers', 'مُسْلِم|the Muslim', 'أَخ|is the brother of', 'مُسْلِم|the Muslim'],
  36: ['اللَّه|and Allah', 'فِي|is in', '|the help of', 'عَبْد|the servant', '#10|as long as', 'كانَ|is', 'عَبْد|the servant', 'فِي|in', '|the help of', 'أَخ|his brother'],
  37: ['إِنّ|indeed', 'اللَّه|Allah', 'كَتَبَ|has written', 'حَسَنَة|the good deeds', 'سَيِّئَة|and the bad deeds'],
  38: ['#15|and not', '|draws near', 'إِلَى|to Me', 'عَبْد|My servant', 'شَيْء|with anything', 'أَحَبّ|more beloved', 'إِلَى|to Me', 'مِن|than what', '|I made his duty', 'عَلَى|on him'],
  39: ['إِنّ|indeed', 'اللَّه|Allah', '|has pardoned', '|for me', 'عَن|for', 'أُمَّة|my community', 'خَطَأ|mistakes', '|and forgetting'],
  40: ['كانَ|be', 'فِي|in', 'دُنْيا|the world', '#364|as if you were', '|a stranger', 'أَو|or', '|one passing along', 'سَبِيل|a road'],
  41: ['لا|does not', 'آمَنَ|believe', 'أَحَد|any of you', 'حَتَّى|until', 'كانَ|is', '|his desire', 'تَبَع|following', '#10|what', 'جاءَ|I have brought', '|(with it)'],
  42: ['|O', 'ابْن|son of', 'آدَم|Adam', 'إِنّ|indeed you', '#10|as long as', 'دَعا|you call on Me', '|and hope in Me', 'غَفَرَ|I forgive', '|you', 'عَلَى|for', '#10|what', 'كانَ|was', 'مِن|from you', 'لا|and not', '|I mind'],
}

const words = JSON.parse(fs.readFileSync('public/data/words.json', 'utf8'))
const byId = new Map(words.map(w => [w.id, w]))
const cur = JSON.parse(fs.readFileSync('public/data/curriculum.json', 'utf8'))
const inCourse = new Set(cur.flatMap(u => u.lessons).filter(l => l.kind === 'lesson').flatMap(l => l.words))
const lemKey = s => bareOf(s).replace(/ء/g, 'ا')
const byLem = new Map()
for (const w of words) if (w.lemma && w.id < 100000) (byLem.get(lemKey(w.lemma)) ?? byLem.set(lemKey(w.lemma), []).get(lemKey(w.lemma))).push(w)
const bad = []
function link(lem) {
  if (!lem) return 0
  if (lem.startsWith('#')) return byId.has(+lem.slice(1)) ? +lem.slice(1) : (bad.push(lem), 0)
  const c = byLem.get(lemKey(lem)) ?? []
  const exact = c.filter(w => w.lemma.normalize('NFC') === lem.normalize('NFC'))
  const pick = (exact.length ? exact : c).sort((a, b) => (inCourse.has(b.id) - inCourse.has(a.id)) || b.freq - a.freq)
  if (!pick.length) { bad.push(lem); return 0 }
  if (!exact.length && c.length > 1 && process.env.SHOW) console.log('several for', lem, c.map(w => `${w.id}:${w.lemma}:${w.en}`).join('  '))
  return pick[0].id
}
// and / so / with / for / like / the in front, as pieces (when the word it links to doesn't start with them)
const PRE = [['و', 'and', 'and'], ['ف', 'and', 'so'], ['ب', 'prep', 'with, by, in'], ['ل', 'prep', 'for, to'], ['ك', 'prep', 'like']]
function pieces(ar, id) {
  const lem = id ? bareOf(byId.get(id).lemma ?? '') : ''
  const out = []; let rest = ar
  const take = n => { let k = 0, seen = 0; while (k < rest.length && (seen < n || /[\u064B-\u0652]/.test(rest[k]))) { if (!/[\u064B-\u0652]/.test(rest[k])) seen++; k++ } const h = rest.slice(0, k); rest = rest.slice(k); return h }
  const verb = id ? byId.get(id).pos === 'V' : !/^(?:[وف])?(?:[بلك])?ال/.test(bareOf(ar))
  for (const [p, k, en] of PRE) {
    if (out.length > 1 || !bareOf(rest).startsWith(p) || lem.startsWith(p) || bareOf(rest).length < 4) continue
    if (k === 'prep' && verb) continue // لِيَصْمُتْ, فَلْيَقُلْ: "let him", not "for"
    if (p === 'ك' && !bareOf(rest).startsWith('كال')) continue
    if ((p === 'و' || p === 'ف') && out.length) continue
    out.push([take(1), k, en])
  }
  if (/^ال|^ل/.test(bareOf(rest)) && out.some(x => x[0].startsWith('لِ')) && bareOf(rest).startsWith('ل') && !lem.startsWith('ل')) out.push([take(1), 'the'])
  else if (bareOf(rest).startsWith('ال') && !lem.startsWith('ال') && bareOf(rest).length > 3) out.push([take(2), 'the'])
  if (!out.length) return null
  return [...out, [rest, 'word']]
}

let matched = 0, all = 0
const out = [], missing = []
for (const [n, line, en, from] of KEY) {
  const h = src.find(x => x.hadithnumber === n)
  if (!h) throw new Error(`no hadith ${n}`)
  if (!textBare(h.text).includes(textBare(line))) { missing.push(n); if (process.env.SHOW) console.log(n, h.text.slice(0, 700)); continue }
  const ws = line.split(/\s+/).map(x => x.replace(/[،؟!.:]+$/, ''))
  if (ws.length !== W[n]?.length) throw new Error(`hadith ${n}: ${ws.length} words, ${W[n]?.length} glosses`)
  const w = ws.map((ar, i) => {
    const [lem, gl] = W[n][i].split('|'), id = link(lem), p = pieces(ar, id)
    return [ar, id, gl, '', ...(p ? [p] : [])]
  })
  for (const t of w) { all++; if (t[1] > 0) matched++ }
  out.push({ n, src: from, ar: line, en, w })
}
if (missing.length) throw new Error(`key line not found in the source text: hadith ${missing.join(", ")}`)
const cov = matched / all
if (bad.length) throw new Error(`no course word for: ${bad.join(' ')}`)
console.log(`hadiths ${out.length}, words ${all}, linked to a course word ${(100 * cov).toFixed(1)}%`)
if (out.length !== 42) throw new Error('expected 42 hadiths')
if (cov < 0.7) throw new Error('too few hadith words linked')
fs.writeFileSync('public/data/hadith.json', JSON.stringify(out))
