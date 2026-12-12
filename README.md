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
- **Save entries** downloads a file to your own computer. **Open entries**
  reads that file back in the browser. The file is never uploaded.
- Everything in this repository is public. It holds only the fixed church
  information in `js/church.js`, which already appears on the printed bulletin.

## Making a bulletin each month

1. Open the page and pick the month. Its Sundays are listed automatically.
2. Click **Open entries** to load last month's file, if you saved one.
3. Fill in speakers, this month's events, upcoming events, elders and deacons.
4. Check the preview. The bar above it says whether both sides fit.
5. Click **Save PDF**, then choose **Save as PDF** in the print dialog.
6. Print double-sided, **flip on short edge**, and cut each sheet down the middle.
7. Optionally click **Save entries** to keep this month's file for next time.

Choose **Single copy** under Print layout to make a two-page half-letter PDF
for emailing or posting online.

## Changing things

| To change | Edit |
|---|---|
| Schedule, weekly gatherings, address, Zoom ID, notes, verse | `js/church.js` |
| Colors and fonts | the variables at the top of `css/bulletin.css` |
| What appears where on the bulletin | `js/template.js` |
| The form | `index.html` and `js/app.js` |
| Print sizes and cut marks | `css/print.css` |

## Files

- `index.html`: the page (form and preview)
- `js/church.js`: fixed church information
- `js/template.js`: builds the front and back pages
- `js/app.js`: form, live preview, fit check, printing, entries file
- `css/`: bulletin design, app screen, print layout, fonts
- `fonts/`: self-hosted Lora, Marcellus and Source Sans 3 (SIL Open Font License)
- `vendor/qrcode.js`: QR code generator by Kazuhiko Arase (MIT license)
- `img/`: CBC logo and page icon

No build step is needed. To try it locally, run `python3 -m http.server` in
this folder and open http://localhost:8000.
