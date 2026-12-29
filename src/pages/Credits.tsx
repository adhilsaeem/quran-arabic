export default function Credits() {
  return (
    <>
      <h1>About &amp; credits</h1>
      <p>Saʿy helps beginners understand what they recite: the words of salah, daily duas and dhikr, and the Quran's most frequent words, with pictures, roots, example verses and recitation.</p>
      <p><strong>The name.</strong> <span className="ar" lang="ar" dir="rtl">سَعْي</span> (saʿy) means striving, from <span className="ar" lang="ar" dir="rtl">وَأَن لَّيْسَ لِلْإِنسَانِ إِلَّا مَا سَعَىٰ</span>, “and that a person has only what they strive for” (an-Najm 53:39). A few minutes of striving a day, word by word.</p>
      <h2>Sources</h2>
      <ul>
        <li><strong>Word roots, base forms and grammar tags</strong>: the <a href="https://corpus.quran.com">Quranic Arabic Corpus</a> (Kais Dukes, University of Leeds), via the <a href="https://github.com/mustafa0x/quran-morphology">quran-morphology</a> dataset, distributed under the GNU General Public License.</li>
        <li><strong>Word-by-word meanings, transliteration and pronunciation clips</strong>, and the Uthmani text: <a href="https://quran.com">Quran.com</a> (API v4).</li>
        <li><strong>Recitation</strong>: Mishary Rashid Alafasy, word-by-word clips and full verses, via the Quran.com audio CDN.</li>
        <li><strong>Prayers, dhikr and duas</strong>: the commonly used wordings as reported in the hadith collections named on each dua (Bukhari, Muslim, Abu Dawud, Tirmidhi and others). The translations are this project's own short renderings.</li>
        <li><strong>Hadith</strong>: one line from each of the 40 Hadith of an-Nawawī. Arabic text from <a href="https://github.com/fawazahmed0/hadith-api">fawazahmed0/hadith-api</a> (public domain); the English and the word meanings of these lines are this project's own short renderings.</li>
        <li><strong>Dictionary meanings</strong> (the “Dictionary” line on word cards, some verb meanings and feminine pairs): <a href="https://en.wiktionary.org">Wiktionary</a>, via the <a href="https://kaikki.org">kaikki.org</a> extract, under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>; shortened for study.</li>
        <li><strong>Verse translation</strong>: Saheeh International, as served by Quran.com.</li>
        <li><strong>Malayalam verse translation</strong> (when meanings are set to മലയാളം): Cheriyamundam Abdul Hameed and Kunhi Mohammed Parappoor, as served by Quran.com.</li>
        <li><strong>Malayalam word meanings</strong>: drafted for this app from the English meanings and each word's verse in the translation above. They are a first draft and are being checked; please report any that read wrong.</li>
        <li><strong>Illustrations</strong>: original flat SVG drawings made for this project, plus system emoji.</li>
        <li><strong>Fonts</strong>: Scheherazade New by SIL Global for Arabic (SIL Open Font License), chosen because it sets every vowel mark right on its letter; the Saʿy logo is drawn from its outlines. The system font for everything else.</li>
      </ul>
      <h2>Please note</h2>
      <p>Meanings are word-level glosses for study. They are not a substitute for a translation of the Quran or for a qualified teacher. Spotted a mistake? Please report it so it can be fixed.</p>
    </>
  )
}
