# CBC Bulletin maker

**Open it here: https://d3narius.github.io/cbc-bulletin/**

A single web page that makes the monthly bulletin for Community Bible Chapel.
It prints as half-letter, two copies side by side on a letter sheet.

## Privacy

- The page runs entirely in your browser. There is no server and no database.
- What you type (speakers, events, elders and deacons) stays in the open tab.
  It is never sent anywhere and never stored. Closing the tab erases it.
- The page's Content Security Policy blocks every connection to other sites,
  so nothing typed can leave the page, even by mistake.
- No cookies, no browser storage, no analytics, no outside fonts or scripts.
- **Export** downloads a plain text file to your own computer. **Import**
  reads that file back in the browser. The file is never uploaded.
- Everything in this repository is public. It holds only the fixed church
  information in `js/church.js`, which already appears on the printed bulletin.

## Making a bulletin each month

1. Open the page, pick the month and the design (A Classic Ivory,
   B Sage Modern or D Chapel Frame). The month's Sundays are listed automatically.
2. Click **Import** to load a file you exported earlier, if you have one.
3. Fill in speakers, this month's events, upcoming events, elders and deacons.
4. Check the preview. The bar above it says whether both sides fit. Text grows
   (up to 120%) to fill empty space, and shrinks when a page is crowded.
5. Click **Save PDF**, then choose **Save as PDF** in the print dialog.
6. Print double-sided, **flip on short edge**, and cut each sheet down the middle.
7. Optionally click **Export** to keep this month's entries for next time.

Paper: HP Premium 24 lb letter works well, since it is heavy enough that the
back doesn't show through. No design fills the whole page with color:
A prints on white, so use cream or ivory paper for that look; B has green bands
at the top of the front and the bottom of the back; D is white with a frame.
Most office printers leave a small white edge (about 1/6 inch), so B's bands
stop just short of the paper edge. That is expected.

## The exported text file

It opens in Notepad, TextEdit or any phone text editor, and can be edited
there before importing. Lines starting with `#` are hints and are ignored.
Parts of an entry are separated by `|`.

```
CBC Bulletin entries
Month: 2027-01
Design: B
Print: 2 copies

== Speakers ==
Jan 3 | Resurrection | Speaker name | No meeting
Jan 10 | 1 John 1:1–4 | Speaker name | Genesis 15 | Speaker name

== January events ==
Jan 16 | Chapel Workday

== Coming up ==
Feb 7 | Potluck / Men's Business Meeting

== Elders ==
Elder name

== Deacons ==
Deacon name | Technology

== Verse ==

== Note ==
```

The file holds the names you typed, so keep it private. Older `.json`
files saved by the first version still import.

Choose **Single copy** under Print layout to make a two-page half-letter PDF
for emailing or posting online.

## Changing things

| To change | Edit |
|---|---|
| Schedule, weekly gatherings, address, Zoom ID, notes, verse | `js/church.js` |
| Colors and fonts | `css/bulletin.css` (B, and the shared layout), `css/theme-ivory.css` (A), `css/theme-frame.css` (D) |
| What appears where on the bulletin | `js/template.js` |
| The form | `index.html` and `js/app.js` |
| Print sizes and cut marks | `css/print.css` |

## Files

- `index.html`: the page (form and preview)
- `js/church.js`: fixed church information
- `js/template.js`: builds the front and back pages
- `js/app.js`: form, live preview, fit check, printing
- `js/entries.js`: the plain text Export and Import format
- `css/`: bulletin design, app screen, print layout, fonts
- `fonts/`: self-hosted Google Fonts (SIL Open Font License), see `fonts/LICENSE.md`
- `vendor/qrcode.js`: QR code generator by Kazuhiko Arase (MIT license)
- `img/`: CBC logo and page icon

No build step is needed. To try it locally, run `python3 -m http.server` in
this folder and open http://localhost:8000.
