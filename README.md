# MetriSolution · Company Khata

Company cashbook in **HTML, CSS and vanilla JavaScript** with **Firebase Authentication + Cloud Firestore**. Koi build step nahi hai: `dist/` hi deploy hota hai.

## Is mein kya hai

- **Overview**: balance, income, expenses, unpaid invoices, cash flow chart, expense breakdown.
- **Transactions**: income, expense, owner funding/withdrawal, salary, transfer; search, filters, CSV export.
- **Accounts**: bank, cash aur digital wallet, har account ki apni currency.
- **Invoices**: items, discount, partial/full payments, PDF, print, HTML, WhatsApp text, monthly retainers.
- **Clients, Services, Team & payroll, Salary slips, Reports, Settings** (up to 6 bank accounts for invoices, light/dark theme, JSON backup, activity log).
- Ledger entries delete nahi hotin: ghalat entry reason ke saath reverse hoti hai.

## Currencies

PKR (base), USD, GBP, EUR, AED, SAR.

- Mukhtalif currencies kabhi aapas mein jama nahi hotin; har currency ka total alag dikhta hai.
- Do currencies ke darmiyan transfer ya payment par app **asal received amount** poochti hai. App koi exchange rate khud nahi lagati.
- Purane records jin mein `currency` field nahi hai, PKR hain aur waise hi chalte hain.

## Run locally

```bash
npm install
npm run dev
```

Phir `http://localhost:5173` kholein. Yeh **Firebase Emulator aur sample data** par chalta hai, live company data ko touch nahi karta. Login terminal mein likha aata hai. Emulator ke liye Java 21+ chahiye (JetBrains IDE wala Java khud mil jata hai).

| Command | Kaam |
| --- | --- |
| `npm run dev` | Local app, emulator aur sample data ke saath |
| `npm run check` | Syntax check, aur `public/` = `dist/` check |
| `npm test` | Accounting, currency, documents aur screens ke tests |
| `npm run test:rules` | `firestore.rules` ke tests emulator par (`npm run dev` band kar ke chalayein) |
| `npm run sync` | `dist/` ko `public/` mein copy karta hai; `dist/` badalne ke baad chalayein |

## Deploy

```bash
firebase deploy --only firestore:rules,firestore:indexes,hosting
```

Naye currency fields live tab hi save honge jab nayi `firestore.rules` deploy hon, is liye rules aur hosting saath deploy karein. Authentication ke Authorized Domains mein apna domain check karein.

Firebase setup, schema aur rules ki tafseel: [docs/SYSTEM_GUIDE.md](docs/SYSTEM_GUIDE.md).

## Access roles

| Role | Read/export | Financial entries | Company profile | Membership changes |
| --- | --- | --- | --- | --- |
| Owner | Yes | Yes | Yes | Trusted Firebase admin only |
| Accountant | Yes | Yes | No | No |
| Viewer | Yes | No | No | No |

Naya user: Firebase Authentication mein user banayein, UID copy karein, phir `companies/{workspaceId}/members/{uid}` mein `role`, `email` aur `createdAt` set karein. Team roster mein naam add karne se login access nahi milta.

## Folder map

```text
dist/
  index.html             App entry
  styles.css             Light/dark theme, responsive and print styles
  app.js                 Screens, forms, filters and exports
  chart.js               Cash flow chart: smooth lines and details under the pointer
  motion.js              Animations (off when the device asks for reduced motion)
  documents.js           Invoice and salary slip layout (screen, print, PDF, HTML)
  domain.js              Money, currencies, calculations and validation
  data.js                In-memory store used by tests, default services and bank details
  firebase-service.js    Auth, live listeners and atomic writes
  firebase-config.js     Firebase web configuration
public/                  Exact copy of dist/ (npm run sync)
firestore.rules          Deny-by-default access and validation rules
scripts/                 dev, preview and sync scripts
tests/                   Automated tests; tests/rules/ needs the emulator
```

## Scope

Yeh management cashbook hai, statutory accounting nahi. Double-entry journal, tax filing, bank feeds, automatic exchange rates, receipt uploads aur in-app user invitations shamil nahi hain.
