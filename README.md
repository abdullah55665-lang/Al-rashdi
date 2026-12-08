# منصة الحلال: إدارة المزرعة

An Arabic platform for managing a livestock farm: camels, sheep, goats and cattle, plus feed, inventory and finances. It is designed for the phone first, and works on a computer too.

## What it does

- **Herd (الحلال):** every head has a tag number, name, breed, sex, date of birth and weight. Animals are grouped with the local terms: فحل، ناقة، قعود، بكرة، حوار، كبش، نعجة، طلي، رخلة، تيس، عنز، جدي، ثور، بقرة، عجل. Each one also has a breeding state: عشار، حايل، ملقحة، مرضع.
- **Feed (الأعلاف):** a ration per category and per head. The platform calculates monthly, weekly or custom need in kilograms, in units (sacks and bales) and in cost. Pregnant (عشار) and nursing (مرضع) animals get a boost percentage, and a waste percentage is added on top.
- **Inventory (المخزون):** purchase invoices, issuing, rations, stock counts and waste. Stock balance comes from the latest count plus movements. It shows how many days each item will last, and gives a purchase list based on the need.
- **Health (الصحة):** a vaccination and deworming programme with due dates, treatments, vet visits, and the cost of each.
- **Breeding (التكاثر):** mating, pregnancy checks, expected delivery dates per species, births, weaning, and upgrading a young animal to its next category.
- **Finance (المالية):** income and expenses by month, with sales, purchases and feed invoices linked in automatically.
- **Reports and export:** CSV files for the herd, inventory, movements, finance, health and needs, plus a full backup and restore.

## Files

| File | Contents |
|---|---|
| `index.html` | Page structure and icons |
| `assets/core.js` | Constants, terms, calculations (stock, need, due dates) and demo data |
| `assets/app.js` | Screens, forms and saving |
| `assets/app.css` | Design (light and dark, phone and computer) |
| `tools/make-seed.js` | Builds the demo data files for loading into the database |

## Running

- **As a Claude artifact:** data is saved to a shared database and synced across devices.
- **Opening `index.html` directly in a browser:** runs in local mode on the device (localStorage) with demo data.

Prices and rations in the demo data are approximate samples. Change them from the «الإعدادات» (Settings) page and the rations editor.
