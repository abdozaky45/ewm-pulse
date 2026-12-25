# 9. English and Arabic

- Status: accepted
- Date: 2026-12-25

## Context

Until now, the interface was English only, and translating it was out of scope: every text would have needed twice the
care while the pages were still changing. The pages are there now, and people who run a warehouse in Arabic should be
able to use them. Arabic is written from right to left, so it needs more than other words: the whole layout is mirrored,
and numbers, codes and units inside a sentence still run from left to right.

## Decision

- **The web app speaks English and Arabic.** A button in the header switches, and carries the name of the other
  language. The choice is kept in the browser. Without one, a browser set to Arabic gets Arabic, and all others English.
  It is the only thing besides the theme that belongs to a person and not to what they look at, so it is not in the
  address: a link shows the same numbers to everybody, each in their own language.
- **A script in `index.html` sets `lang` and `dir` before the first paint,** together with the theme. Otherwise the page
  would jump from one side to the other.
- **Our own small module instead of a library** (`shared/i18n`, about 120 lines besides the texts). It is a typed function, `t()`, over
  one object per language. `Intl` knows the plural forms, of which Arabic has six. A missing key, a missing value or a
  mistyped name doesn't compile.
- **`t()` is a plain function and not a hook,** so that formatting, table columns and error messages can use it without
  being components. The language is read from `<html lang>`, and a switch renders the page anew. For this it must be
  called while rendering. A constant at the top of a file would stay in the first language.
- **No text without `t()`.** ESLint rejects text in JSX, in attributes and in properties such as `title`. A test opens
  every page in Arabic, in every state, and fails when an English word is left over.
- **Directions are logical:** `ms-2` instead of `ml-2`, and `start` instead of `left`. ESLint rejects the physical ones.
  Only icons that point somewhere, such as those of "next page", are mirrored.
- **Charts keep their axes from left to right,** in both languages. Time then runs in the same
  direction in both, and two people who compare their screens see the same picture. Everything around the drawing follows the page: title,
  legend, tooltip and table.
- **Western digits (0–9) and the Gregorian calendar in both languages.** The numbers are compared with those in SAP and
  on labels in the warehouse. Codes and units stay as SAP has them.
- **The API answers in English, with a code for every problem.** The web app has a text per code in both languages, and
  falls back to the message of the API. For this, the runs of the sync now keep a code next to their message.
- **IBM Plex Sans Arabic, from our own server,** for the Arabic pages only. It is there in all the weights
  that we use, its licence allows us to serve it, and no other server learns who opens the dashboard.

## Consequences

- Every new text is written twice. Whoever adds one needs to know Arabic or ask somebody who does. The compiler finds a
  missing text, but not a bad one.
- A new code of an error needs a text in both languages. Without one, people see the English message of the API.
- Both languages are in the first download, with about 6 kB each after compression. With a third language, each should
  become a file of its own.
- The texts of problems are more general, in both languages, than the message of the API, which may name a detail. The
  request ID in the message leads to the details in the log.
- Runs of the sync from before this change have no code. They show their message in English.
- Texts in tests are written by hand, in both languages, so that a wrong key can't pass.

## Alternatives

- **i18next or FormatJS.** Both do far more than this needs, such as loading languages from a server, and add their own
  syntax. Two languages with typed keys need neither. If translators should ever work without the code, this is the
  point to look at them again.
- **The language in the address,** as `/ar/stock`: good for search engines, which don't matter for a dashboard. A shared
  link would then force its language on the reader.
- **Translated messages from the API,** chosen by `Accept-Language`: then two programs would need translations, and the
  text of a failed sync would keep the language of the day it failed.
- **Mirrored charts,** with time from right to left: consistent with the page, but whoever overlooks the axis would read
  a rise as a fall.
- **Arabic-Indic digits** (٠–٩): common in many countries, but harder to compare with the digits in SAP.
