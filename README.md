# The Word — Bible Reader

A self-contained, client-side Bible reading and study PWA created from the supplied 66 HTML files.

## Included content
- 66 books
- 1189 chapters
- 31,104 numbered verses extracted from the supplied HTML files

The Scripture wording is taken from the uploaded HTML files. Book/chapter/verse navigation uses the numbered list order in those files.

## Features
- Old and New Testament book navigation
- Chapter selector and previous/next chapter navigation
- Full-text search across the Bible
- Verse selection, copy, bookmarks, and color highlights
- Personal notes attached to references or general notes
- Local browser storage for notes, bookmarks, highlights, and last reading position
- Light/dark mode and adjustable reading size
- Service-worker caching for offline use after first successful load
- JSON export/import for notes, notebooks, bookmarks, highlights, and reading progress
- Named study notebooks for organizing notes
- Personal study library with topic/category labels and Scripture reference lists
- Scripture collections for grouping related passages
- Study outlines for sermon notes, lesson plans, or personal studies
- Print-friendly study and collection sheets
- 365-day chronological reading plan with local completion tracking
- Side-by-side passage comparison for verse or chapter references
- No remote database, account, or runtime JavaScript library required

## Run locally
Service workers require HTTPS or localhost. From this folder, run one of:

### Python
```bash
python -m http.server 8000
```
Then visit http://localhost:8000

### Node
```bash
npx serve .
```

Open the app once while online/local server is running. The service worker caches the Bible data and app shell for offline use. You can then install it from a supported browser's Install App option.

## Important notes
- Printable sheets use the browser's print dialog. Reference passages are included when a recognized book/chapter(/verse) reference is supplied.
- Topic categories are user-defined labels; the app does not automatically classify Scripture or generate theological commentary.
- Cross-reference links are not included because the supplied HTML files contain Scripture text and chapter/verse structure, but no cross-reference dataset. This version does not invent cross-reference relationships.
- Google Fonts are referenced for typography when internet is available; system serif/sans-serif fallbacks are included. The app itself and Bible content do not depend on Google Fonts.
- Notes and study data are stored in the current browser profile on the current device. Clearing browser site data will remove them.
- Use the browser's built-in site-data backup or export features if you need to preserve local data. Back up regularly using the Backup & Restore section.
- Opening `index.html` directly with `file://` may display the app, but browser security prevents service-worker installation and therefore full PWA offline caching.


## Version 4 additions
- Scripture references typed into personal notes, study content, and outlines are automatically detected and made clickable.
- Clicking a detected reference opens the matching passage in the Bible reader.
- Reference navigation supports chapter references (for example, `Genesis 1`), single verses (`John 3:16`), and verse ranges (`John 3:16-18`).
- Compare Passages now displays verse ranges and includes a direct link back to the reader.

Existing study data remains in this browser's local storage. Export a backup before clearing browser data or moving to another device.


## Version 5 additions
- Click a verse to select it; Shift-click selects a continuous range; Ctrl-click (Windows/Linux) or Command-click (Mac) adds or removes individual verses from the selection.
- The selection toolbar includes a Highlight menu with yellow, green, blue, and pink options, plus Remove highlight. The chosen action applies to every selected verse.
- Verses with saved notes display a note indicator. Click it to expand the note inline in the chapter, with Edit note and Close actions.
- Existing notes and highlights continue using the same local browser storage keys as earlier versions.


## Version 6 additions
- Verse notes now open in a small popover attached to the note indicator, instead of expanding inline with the Scripture text. The popover includes Edit note and Close actions.
- Consecutive verses with the same highlight color are rendered as a connected highlight run, with rounded ends rather than separate rounded blocks.


### Version 7 updates
- Verse notes now open in a centered modal with a dimmed, lightly blurred backdrop. Click outside the modal or use Close to dismiss it.
- Notes can be deleted directly from the note modal.
- Clicking an already-selected verse deselects it; this also works when removing one verse from a multi-verse selection.


### Version 8 updates
- Selected-verse actions now appear in a fixed toolbar at the bottom of the window, outside the Scripture text, so the reading layout does not reflow when selecting verses.
- The toolbar adapts to smaller screens and keeps the highlight color menu attached to the toolbar.
