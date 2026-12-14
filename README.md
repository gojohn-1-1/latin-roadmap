# Latin Roadmap

A static study page for Ecclesiastical Latin from December 2026 through September 2028. The first aim is to follow the Traditional Latin Mass (1962 Missal) in Latin without a missal supplement. The later aim is to read the Clementine Vulgate, and then individual articles of the *Summa Theologiae*, with a dictionary. The page is one document with six sections — Overview, Plan, Mass & Prayers, Resources, TLM Without a Supplement, and Vulgate & Summa — opened from a menu. The address hash is the section (`#plan`, `#prayers`, and the same for the others). A link to a heading, such as `#aim`, opens the section that contains it. The last section is remembered in this browser. Ticks, study notes, and the saved Duolingo unit are stored separately from the audio rate under the key `joyce-latin-roadmap-v1`. There are 30 milestones: 25 language items (`p0a` to `p4e`) and 5 Mass items (`tlm1` to `tlm5`).

## Local view

```bash
python3 -m http.server 4173
```

Open `http://127.0.0.1:4173/`.

## Pages

Published at [https://gojohn-1-1.github.io/latin-roadmap/](https://gojohn-1-1.github.io/latin-roadmap/). `.github/workflows/pages.yml` deploys on pushes to `main`. The Pages source is GitHub Actions.

## Brand

Headlines, card titles, and the Roman numerals use Cinzel. Latin prayers, Mass responses, and the reading specimens use EB Garamond, including the drop initials. Body, labels, tabs, buttons, and the footer use Montserrat. Uncial Antiqua Lining is used only for the words “The takeaway.” Joyce Symbols supplies the list tuft. The header brand row uses the white primary logo. The menu bar uses the white crest with a wheat bar beside the section name. Licenses are in `assets/fonts/`. `font-specimens.html` is a local type review and is not linked from the page.

The palette keeps the Joyce roles and is tuned for this page: liturgical crimson `#6E1A2A` (the header and the `theme-color`), oxblood `#410F18`, burnished gold `#E4C56A`, antique gold `#8C6A28` for engraved lines on parchment, powder neon `#7FDDFF` (the takeaway label and the today pin only), parchment `#F6EFE3`, warm cream `#F8F2E6`, and vellum `#F4EAD8` on the prayer and specimen cards. Muted text is `#6A5C52`. The Roman ornaments are a laurel wreath around the current-phase ring, sculpted laurel branches on the dividers, Roman numerals on the phase strip, and the double hairline rules. The crossed keys of St. Peter (one gold, one silver, tied with a cord) sit at the center of each laurel divider and above each prayer and reading title. They are not the arms of the Holy See.

## Audio

The clips in `assets/audio/` are an Italian neural voice (Microsoft Edge text-to-speech, it-IT-DiegoNeural) reading Latin spelled out in Italian letters to approximate Ecclesiastical pronunciation, pitched down one semitone. It is not a Latin speaker and does not chant. Use it as a rough guide. The words of consecration are not recorded.

## Duolingo units

Unit names are taken from the unofficial public list [Latin from English, 22 units](https://duolingodata.com/dat/lafen22v2.html), dated July 8, 2025 and edited July 9, 2025. It gives Section 1 (9 units) and Section 2 (13 units), with a name for each unit, and counts 322 lessons. A November 2026 secondary summary describes four sections and about 20 units and gives no unit names. Every citation on the page is therefore marked approximate. Duolingo’s path changes over time.

Duolingo teaches Classical pronunciation and everyday Roman sentences. Ecclesiastical pronunciation, the 1962 Missal text, Collins or Scanlon, and the tutor take precedence over it. It is a short warm-up, not a track. Streaks, XP, points, and badges are ignored. The Plan tab keeps one saved label, the current Duolingo unit, in the same browser record and in the JSON export.

## Sources

Mass responses were checked on December 12, 2026 against Latin Wikisource, [Ordinarium missae (1962)](https://la.wikisource.org/wiki/Ordinarium_miss%C3%A6_(1962)), latinmasspropers.com, and the traditional Missal wording. John 1:1–5 is the Clementine Vulgate at [DRBO](https://www.drbo.org/lvb/chapter/50001.htm), with the Douay-Rheims English. The Summa specimen is Corpus Thomisticum, [Summa I, q. 2](https://www.corpusthomisticum.org/sth1002.html), with the English Dominican translation at [New Advent](https://www.newadvent.org/summa/1002.htm). Book and tool links are listed on the Resources section, each checked the same day except Divinum Officium, which did not answer an automated request and is marked unverified.
