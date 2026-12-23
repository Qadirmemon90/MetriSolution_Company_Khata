# Verification

Date: 2026-12-24.

## Checked

- `npm run check` and `npm test` (41 tests): exact money conversion, transfers, reversals, invoices, payroll, all six currencies, documents and every screen.
- `npm run test:rules` (11 tests on the Firestore Emulator): outsiders denied, viewer read-only, accountant limits, immutable ledger, currency fields, cross-currency amounts, and older records without a currency.
- Browser preview on the Auth and Firestore emulators with sample data: every page on desktop (1440 px) and phone (375 px) without sideways scrolling, light and dark, a USD to AED transfer, and downloaded PDF, HTML and CSV files.

## Not checked

- The live Firebase project. Nothing was deployed and no live data was opened.
- Physical phones, and browsers other than Chromium.
- Printing on paper.
