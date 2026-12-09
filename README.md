# منصة الحلال: نظام إدارة العِزَب والثروة الحيوانية

An Arabic platform for managing livestock farms (عِزَب) in the UAE: camels, sheep, goats and cattle, plus feed, inventory and finances. Amounts are in UAE dirhams (د.إ) by default. It is designed for the phone first, and works on a computer too. It has an official look: a palm-green header band, grouped navigation, and light and dark themes.

## Serving every farm

- **Farm profile:** farm name, owner, emirate (أبوظبي، دبي، الشارقة، عجمان، أم القيوين، رأس الخيمة، الفجيرة), area and holding number. The profile appears in the header and on the monthly report.
- **Species:** each farm picks the species it raises. Disabled species disappear from the screens, forms and settings, and their saved prices and gestation periods are kept.
- **Currency:** UAE dirham first, with the other Gulf currencies available.

## What it does

- **Herd (سجل الحلال):** every head has a tag number, name, breed, sex, date of birth and weight. Animals are grouped with the local terms: فحل، ناقة، قعود، بكرة، حوار، كبش، نعجة، طلي، رخلة، رضيع، تيس، عنز، سخل، ثور، بقرة، عجل. Each one also has a breeding state: عشار، حايل، ملقحة، مرضع. Breeds include local UAE ones (مجاهيم، مغاتير، وضح، نعيمي، جبلي, and others). A composition table shows counts, males, females, young, pregnant, nursing, sick and estimated value for each species.
- **Feed (الأعلاف والاحتياج):** feed amounts (مقادير العلف) per category and per head. The platform calculates monthly, weekly or custom need in kilograms, in units (sacks and bales) and in cost. Pregnant and nursing animals get a boost percentage, and a waste percentage is added on top. «علف اليوم» records the daily feed issue in one step.
- **Inventory (المخزون):** purchase invoices, issuing, daily feed, stock counts and waste. Stock balance comes from the latest count plus movements. It shows how many days each item will last, and gives a purchase list based on the need.
- **Health (الصحة والتحصين):** a vaccination and deworming programme with due dates, treatments, vet visits and their costs. An animal that recovers leaves the isolation pen automatically.
- **Mating data (بيانات التلقيح):** the add and edit animal form has its own section for females with the mating date, the mating sire (a male from the herd, or one from outside the farm by name) and the breeding state. Corrections update the mating history instead of duplicating it. The mating sire is kept apart from the animal's own father, and a newborn takes its father from its mother's mating.
- **Breeding (التكاثر والمواليد):** group mating, pregnancy checks, expected delivery dates per species, births, weaning, and upgrading a young animal to its next category. A mating register lists every female with her mating date, sire, state and expected delivery, and exports to CSV.
- **Finance (المالية):** income and expenses by month (feed, vet, «معاشات الرعاة», electricity and water, transport, and more), with sales, purchases and feed invoices linked in automatically. Restoring a sold animal also removes its sale income.
- **Official monthly report (التقارير):** a formal document with the farm details and five sections: herd, stock issued, finance, health and vaccination, and current stock. It downloads as a standalone HTML file ready to print, or copies as text.
- **Export:** CSV files for the herd, inventory, movements, finance, health and needs, plus a full backup and restore.

## Files

| File | Contents |
|---|---|
| `index.html` | Page structure, header and icons |
| `assets/core.js` | Constants, Emirati terms, calculations (stock, need, due dates) and demo data |
| `assets/app.js` | Screens, forms, the official report and saving |
| `assets/app.css` | Official design (light and dark, phone and computer, print) |
| `tools/make-seed.js` | Builds the demo data files for loading into the database |
| `tools/serve.js` | A small local server with no dependencies (`npm start`) |
| `tests/` | Calculation tests (`npm test`) and browser tests with Playwright (`npm run test:e2e`) |
| `DEVELOPING.md` | Developer guide in Arabic: how the code works, the data model, connecting another database, common changes and deployment |

## Running

There is no build step and nothing to install to run it.

- **Opening `index.html` directly in a browser:** runs in local mode on the device (localStorage) with demo data.
- **`npm start`** (Node.js 18 or later): serves the folder at `http://localhost:8080` and prints a link for phones on the same Wi-Fi network.
- **As a Claude artifact:** data is saved to a shared database and synced across devices.
- **On any static host** (GitHub Pages, Netlify, Cloudflare Pages): upload the folder as it is. Each visitor's data then stays in their own browser.

Prices and feed amounts in the demo data are approximate samples at UAE market levels. Change them from the «الإعدادات» (Settings) page and the feed amounts editor.

## Development

```bash
npm test                          # calculations and demo data, no install needed
npm install                       # once, for the browser tests
npx playwright install chromium
npm run test:e2e                  # every screen and the daily flows at phone and computer sizes
```

See `DEVELOPING.md` for the code map, the data model and how to connect another database.
