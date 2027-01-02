import { Fragment, type ReactNode } from 'react'
import { t } from '../lib/i18n'

/** A translated sentence with links in it: each {name} in s becomes parts[name]. */
function fill(s: string, parts: Record<string, ReactNode>) {
  return s.split(/(\{\w+\})/).map((x, i) => { const m = /^\{(\w+)\}$/.exec(x); return m && m[1] in parts ? <Fragment key={i}>{parts[m[1]]}</Fragment> : x })
}

export default function Credits() {
  return (
    <>
      <h1>{t('About & credits')}</h1>
      <p>{t("Saʿy helps beginners understand what they recite: the words of salah, daily duas and dhikr, and the Quran's most frequent words, with pictures, roots, example verses and recitation.")}</p>
      <p><strong>{t('The name.')}</strong> {fill(t('{word} (saʿy) means striving, from {verse}, “and that a person has only what they strive for” (an-Najm 53:39).'), {
        word: <span className="ar" lang="ar" dir="rtl">سَعْي</span>,
        verse: <span className="ar" lang="ar" dir="rtl">وَأَن لَّيْسَ لِلْإِنسَانِ إِلَّا مَا سَعَىٰ</span>,
      })} {t('A few minutes of striving a day, word by word.')}</p>
      <h2>{t('Sources')}</h2>
      <ul>
        <li><strong>{t('Word roots, base forms and grammar tags')}</strong>: {fill(t('the {corpus} (Kais Dukes, University of Leeds), via the {dataset} dataset, distributed under the GNU General Public License.'), {
          corpus: <a href="https://corpus.quran.com">{t('Quranic Arabic Corpus')}</a>,
          dataset: <a href="https://github.com/mustafa0x/quran-morphology">quran-morphology</a>,
        })}</li>
        <li>{fill(t('{what}, and the Uthmani text: {site} (API v4).'), {
          what: <strong>{t('Word-by-word meanings, transliteration and pronunciation clips')}</strong>,
          site: <a href="https://quran.com">Quran.com</a>,
        })}</li>
        <li><strong>{t('Recitation')}</strong>: {t('Mishary Rashid Alafasy, word-by-word clips and full verses, via the Quran.com audio CDN.')}</li>
        <li><strong>{t('Prayers read aloud')}</strong>: {fill(t('the recordings of Ḥiṣn al-Muslim from {site}, for prayers with words that are not in the Quran.'), { site: <a href="https://www.hisnmuslim.com">hisnmuslim.com</a> })}</li>
        <li><strong>{t('Prayers, dhikr and duas')}</strong>: {t('the commonly used wordings as reported in the hadith collections named on each dua (Bukhari, Muslim, Abu Dawud, Tirmidhi and others).')} {t("The translations are this project's own short renderings.")}</li>
        <li><strong>{t('Hadith')}</strong>: {t('one line from each of the 40 Hadith of an-Nawawī.')} {fill(t("Arabic text from {repo} (public domain); the English and the word meanings of these lines are this project's own short renderings."), {
          repo: <a href="https://github.com/fawazahmed0/hadith-api">fawazahmed0/hadith-api</a>,
        })}</li>
        <li><strong>{t('Dictionary meanings')}</strong> {fill(t('(the “Dictionary” line on word cards, some verb meanings and feminine pairs): {wiktionary}, via the {kaikki} extract, under {license}; shortened for study.'), {
          wiktionary: <a href="https://en.wiktionary.org">Wiktionary</a>,
          kaikki: <a href="https://kaikki.org">kaikki.org</a>,
          license: <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>,
        })}</li>
        <li><strong>{t('Verse translation')}</strong>: {t('Saheeh International, as served by Quran.com.')}</li>
        <li><strong>{t('Malayalam verse translation')}</strong> {t('(when meanings are set to മലയാളം): Cheriyamundam Abdul Hameed and Kunhi Mohammed Parappoor, as served by Quran.com.')}</li>
        <li><strong>{t('Malayalam word meanings')}</strong>: {t("drafted for this app from the English meanings and each word's verse in the translation above.")} {t('They are a first draft and are being checked; please report any that read wrong.')}</li>
        <li><strong>{t('Illustrations')}</strong>: {t('original flat SVG drawings made for this project, plus system emoji.')}</li>
        <li><strong>{t('Fonts')}</strong>: {t('Scheherazade New by SIL Global for Arabic (SIL Open Font License), chosen because it sets every vowel mark right on its letter; the Saʿy logo is drawn from its outlines.')} {t('The system font for everything else.')}</li>
      </ul>
      <h2>{t('Please note')}</h2>
      <p>{t('Meanings are word-level glosses for study. They are not a substitute for a translation of the Quran or for a qualified teacher.')} {t('Spotted a mistake? Please report it so it can be fixed.')}</p>
    </>
  )
}
