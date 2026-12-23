# Latin Roadmap

A static study page for Ecclesiastical Latin from December 2026 through September 2028. The first aim is to follow the Traditional Latin Mass (1962 Missal) in Latin without a missal supplement. The later aim is to read the Clementine Vulgate, and then individual articles of the *Summa Theologiae*, with a dictionary. The page is one document with six sections — Overview, Plan, Mass & Prayers, Resources, TLM Without a Supplement, and Vulgate & Summa — opened from a menu. The address hash is the section (`#plan`, `#prayers`, and the same for the others). A link to a heading, such as `#aim`, opens the section that contains it. The last section is remembered in this browser. Ticks, study notes, and the saved Duolingo unit are stored separately from the audio rate under the key `joyce-latin-roadmap-v1`. There are 30 milestones: 25 language items (`p0a` to `p4e`) and 5 Mass items (`tlm1` to `tlm5`).

## Local view

```bash
python3 -m http.server 4173
```

Open `http://127.0.0.1:4173/`.

## Pages

Published at [https://gojohn-1-1.github.io/latin-roadmap/](https://gojohn-1-1.github.io/latin-roadmap/). `.github/workflows/pages.yml` deploys on pushes to `main`. The Pages source is GitHub Actions. The live Cloudflare Worker is the assets-only `latin-roadmap` Worker; `wrangler.jsonc` serves the same static files from the repository root.

Home Screen and PWA icons are opaque PNGs of the existing white crest on liturgical crimson `#6E1A2A`: `apple-touch-icon.png` (180×180), `icon-192.png`, and `icon-512.png`, with copies under `assets/icons/`. `manifest.webmanifest` lists the 192 and 512 icons as both `any` and `maskable`.

## Brand

The page follows the Joyce sister-sites design, with `irish-roadmap` as the reference build. The design layer is `css/design.css`, loaded after `css/styles.css`.

Header: the menu button, the crossed keys of Saint Peter in gold, a thin rule and the current section on the left; on the right the white Joyce logo and “Latin Roadmap” in Cinzel Bold at 0.86 of the logo height, so its small capitals and stems match the “Joyce” lettering. Below 760px wide the site name is hidden and the logo stays. The menu opens from the left; on a touch screen a sideways swipe to the right from anywhere opens it and a swipe to the left closes it.

Type: Cinzel (Roman inscriptional capitals) for the site name, the menu title and “The takeaway”. Playfair Display Lining for headings, figures and Latin text. Montserrat for body text and labels. Joyce Symbols supplies the list tuft. Licenses are in `assets/fonts/`.

Ornaments, in `assets/ornaments/` and `assets/marks/keys.svg`, drawn for this site rather than traced: a Roman key-pattern band along the foot of the header and the top of the menu; a Chi-Rho in a ring at every section break; Alpha and Omega flanking the Chi-Rho at the last break; a small cross pattée inside each card at the top centre; the laurel wreath around the current-phase ring.

Palette: liturgical crimson `#6E1A2A` (header, menu, `theme-color`), oxblood `#410F18`, burnished gold `#E4C56A` as the accent, antique gold `#8C6A28` as the ornament tone, parchment `#F6EFE3` page, cream `#FFFCF6` and missal ivory `#FBF4E4` cards, rule `#D9CBB2`, ink `#2A181C`, muted `#6A5C52`. Ornaments are antique gold on light grounds and burnished gold on crimson. Burnished gold on a light ground marks progress only (the phase ring and the playing line). Powder neon `#7FDDFF` marks today only.

Cards: one style for every set-apart card (current phase, phase plans, takeaways, level notes, prayers, reading specimens): a 1px rule, square corners, no shadow, and the cross pattée inside at the top centre. Crimson cards take the same frame in gold.

## Audio

The clips in `assets/audio/` are an Italian neural voice (Microsoft Edge text-to-speech, it-IT-DiegoNeural) reading Latin spelled out in Italian letters to approximate Ecclesiastical pronunciation, pitched down one semitone. It is not a Latin speaker and does not chant. Use it as a rough guide. The words of consecration are not recorded.

## Duolingo units

Unit names are taken from the unofficial public list [Latin from English, 22 units](https://duolingodata.com/dat/lafen22v2.html), dated July 8, 2025 and edited July 9, 2025. It gives Section 1 (9 units) and Section 2 (13 units), with a name for each unit, and counts 322 lessons. A November 2026 secondary summary describes four sections and about 20 units and gives no unit names. Every citation on the page is therefore marked approximate. Duolingo’s path changes over time.

Duolingo teaches Classical pronunciation and everyday Roman sentences. Ecclesiastical pronunciation, the 1962 Missal text, Collins or Scanlon, and the tutor take precedence over it. It is a short warm-up, not a track. Streaks, XP, points, and badges are ignored. The Plan tab keeps one saved label, the current Duolingo unit, in the same browser record and in the JSON export.

## Sources

Mass responses were checked on December 12, 2026 against Latin Wikisource, [Ordinarium missae (1962)](https://la.wikisource.org/wiki/Ordinarium_miss%C3%A6_(1962)), latinmasspropers.com, and the traditional Missal wording. John 1:1–5 is the Clementine Vulgate at [DRBO](https://www.drbo.org/lvb/chapter/50001.htm), with the Douay-Rheims English. The Summa specimen is Corpus Thomisticum, [Summa I, q. 2](https://www.corpusthomisticum.org/sth1002.html), with the English Dominican translation at [New Advent](https://www.newadvent.org/summa/1002.htm). Book and tool links are listed on the Resources section, each checked the same day except Divinum Officium, which did not answer an automated request and is marked unverified.

## Standing Rules

- **Cloudflare Workers First:** Delegate tasks to Cloudflare Workers whenever possible. AI bots and agents should take on only the tasks that Cloudflare Workers cannot handle.
- **Always Work From Latest:** Before editing, committing, pushing, or merging, fetch/pull and verify you are working off the latest commit on the target branch (re-checking remote HEAD right before pushing or merging). Never force-push or overwrite newer remote commits.
