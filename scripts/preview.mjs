// Local preview on the Firebase Emulator with sample data. Nothing here can reach the live project:
//   npm run dev
// It fills an empty emulator through the app's own store (so the real Firestore rules apply) and serves
// dist/ with a "demo-" Firebase configuration in place of dist/firebase-config.js.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { initializeApp } from 'firebase/app';
import * as auth from 'firebase/auth';
import * as firestore from 'firebase/firestore';
import { FirebaseStore } from '../dist/firebase-service.js';
import { addDays, today, termDays } from '../dist/domain.js';

Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true }); // Node has no onLine flag
const PORT = Number(process.env.PORT || 5173), WORKSPACE = 'metrisolution';
const LOGIN = { email: 'owner@example.test', password: 'preview-only-123' }; // exists only inside the emulator
const config = { apiKey: 'demo-key', authDomain: 'demo-metri.firebaseapp.com', projectId: 'demo-metri', appId: 'demo-app' };

const f = { ...firestore, ...auth };
const app = initializeApp(config), session = f.getAuth(app), db = f.getFirestore(app);
f.connectAuthEmulator(session, 'http://127.0.0.1:9099', { disableWarnings: true });
f.connectFirestoreEmulator(db, '127.0.0.1', 8080);

async function openStore() {
  try {
    const { user } = await f.createUserWithEmailAndPassword(session, LOGIN.email, LOGIN.password);
    const company = f.doc(db, 'companies', WORKSPACE), batch = f.writeBatch(db);
    batch.set(company, { name: 'MetriSolution', currency: 'PKR', timezone: 'Asia/Karachi', ownerUid: user.uid, createdAt: f.serverTimestamp() });
    batch.set(f.doc(company, 'members', user.uid), { role: 'owner', email: user.email, createdAt: f.serverTimestamp() });
    await batch.commit();
  } catch (err) {
    if (err.code !== 'auth/email-already-in-use') throw err;
    await f.signInWithEmailAndPassword(session, LOGIN.email, LOGIN.password);
  }
  const store = new FirebaseStore(f, db, session, WORKSPACE, 'owner', session.currentUser);
  await store.start();
  return store;
}

const paisa = amount => Math.round(amount * 100);
const ago = days => addDays(today(), -days);

async function seed(store) {
  const account = (name, type, opening, currency) => store.addAccount({ name, type, openingPaisa: paisa(opening), ...(currency ? { currency } : {}) });
  const ubl = await account('United Bank Limited', 'Bank', 160000);
  const cash = await account('Petty cash', 'Cash', 12500);
  const usd = await account('Payoneer USD', 'Wallet', 1200, 'USD');
  const aed = await account('Emirates NBD', 'Bank', 3500, 'AED');
  const gbp = await account('Wise GBP', 'Wallet', 0, 'GBP');

  const person = (name, role, salary, currency) => store.addEmployee({ name, role, salaryPaisa: paisa(salary), email: '', joined: ago(200), ...(currency ? { currency } : {}) });
  const areeb = await person('Areeb Khan', 'Full stack developer', 45000);
  const hira = await person('Hira Ahmed', 'UI/UX designer', 35000);
  await person('Daniyal Ali', 'Marketing associate', 25000);
  const sam = await person('Sam Carter', 'Remote consultant', 600, 'USD');

  const entry = (kind, amount, days, description, category, party, accountId, extra = {}) => store.addTransaction({
    kind, amountPaisa: paisa(amount), date: ago(days), description, category, party, accountId, toAccountId: '', employeeId: '', invoiceId: '', ...extra
  });
  await entry('funding', 50000, 150, 'Working capital contribution', 'Owner contribution', 'Owner', ubl);
  for (const [i, income] of [62000, 88000, 74000, 121000, 96000].entries()) {
    const day = 142 - i * 30;
    await entry('income', income, day, 'Website milestone', 'Web development', ['Atlas Services', 'Pixel Foundry'][i % 2], ubl);
    await entry('expense', 30000, day - 2, 'Office rent', 'Office & rent', 'Office landlord', ubl);
    await entry('expense', 6000 + i * 1500, day - 4, 'Campaign creative', 'Marketing', 'Creative partner', ubl);
  }
  await entry('income', 90000, 12, 'Business website delivery', 'Web development', 'Atlas Services', ubl);
  await entry('expense', 30000, 10, 'Office rent', 'Office & rent', 'Office landlord', ubl);
  await entry('expense', 7000, 9, 'Design and development tools', 'Software & subscriptions', 'Software providers', ubl);
  await entry('transfer', 8000, 8, 'Replenish petty cash', 'Account transfer', 'Internal', ubl, { toAccountId: cash });
  await entry('expense', 4500, 6, 'Internet and utilities', 'Utilities', 'Utility providers', cash);
  await entry('expense', 129.5, 5, 'Cloud hosting', 'Software & subscriptions', 'Hosting provider', usd);
  await entry('transfer', 400, 4, 'Payoneer withdrawal', 'Account transfer', 'Internal', usd, { toAccountId: ubl, toAmountPaisa: paisa(111200) });
  await entry('income', 1250, 3, 'Product shoot', 'AI product media', 'Desert Bloom', aed);
  await entry('drawing', 10000, 2, 'Owner withdrawal', 'Owner withdrawal', 'Owner', ubl);
  await entry('salary', 35000, 2, 'Salary', 'Salary payment', 'Hira Ahmed', ubl, { employeeId: hira });

  const client = (name, type, rate, serviceName, extra = {}) => store.addClient({ name, contactPerson: '', email: '', phone: '', city: '', type, serviceName, monthlyRatePaisa: paisa(rate), monthlyDiscountPaisa: 0, billingDay: 1, paymentTerms: 'Net 15', autoInvoice: type === 'monthly', notes: '', status: 'active', ...extra });
  const yelo = await client('Yelo Beta', 'monthly', 25000, 'Digital marketing package', { phone: '0300 0000000', city: 'Karachi' });
  const north = await client('Northwind Labs', 'monthly', 450, 'Website care plan', { currency: 'USD', city: 'Austin' });
  const luma = await client('Luma Commerce', 'one-time', 0, 'E-commerce website', { city: 'Lahore' });

  const invoice = (number, clientId, name, title, amount, days, extra = {}, deposit = '') => store.addInvoice({
    number, clientId, client: name, email: '', phone: '', title, subtotalPaisa: paisa(amount), discountPaisa: 0, amountPaisa: paisa(amount), paidPaisa: 0,
    issued: ago(days), due: addDays(ago(days), termDays('Net 15')), paymentTerms: 'Net 15',
    items: [{ description: title, quantity: 1, ratePaisa: paisa(amount), amountPaisa: paisa(amount) }], ...extra
  }, deposit);
  const pay = (id, amount, days, accountId, extra = {}) => store.payInvoice(id, { amountPaisa: paisa(amount), date: ago(days), accountId, ...extra });
  const settled = () => new Promise(resolve => setTimeout(resolve, 150));
  await invoice('0230', yelo, 'Yelo Beta', 'Digital marketing package', 25000, 35, { paidPaisa: paisa(12500) }, ubl);
  await invoice('0231', luma, 'Luma Commerce', 'Storefront development', 100000, 9, { paidPaisa: paisa(65000) }, ubl);
  const usdInvoice = await invoice('0232', north, 'Northwind Labs', 'Website care plan', 450, 7, { currency: 'USD' });
  const gbpInvoice = await invoice('0233', '', 'Harbour & Co', 'Brand website', 1800, 6, { currency: 'GBP' });
  await settled();
  await pay(usdInvoice, 450, 1, usd);
  await pay(gbpInvoice, 355000, 1, ubl, { invoicePaisa: paisa(1000) }); // GBP invoice paid into a PKR account
  await settled();
  await pay(gbpInvoice, 300, 0, gbp);

  const slip = (employeeId, employeeName, role, basic, days, accountId, accountName, extra = {}) => store.addSalarySlip({
    slipNumber: `MS-PAY-${ago(days).slice(0, 7).replace('-', '')}-${extra.currency ? '002' : '001'}`, employeeId, employeeName, role, month: ago(days).slice(0, 7), periodLabel: '',
    issueDate: ago(days), paymentDate: ago(days), paymentMode: 'Bank Transfer', accountId, accountName, deductFromAccount: true, transactionId: '',
    basicPaisa: paisa(basic), medicalPaisa: 0, conveyancePaisa: 0, bonusPaisa: 0, otherAllowancePaisa: 0, grossPaisa: paisa(basic),
    taxPaisa: 0, advancePaisa: 0, leavesPaisa: 0, otherDeductionPaisa: 0, totalDeductionsPaisa: 0, netSalaryPaisa: paisa(basic), notes: '', ...extra
  });
  await slip(areeb, 'Areeb Khan', 'Full stack developer', 45000, 3, ubl, 'United Bank Limited');
  await settled();
  await slip(sam, 'Sam Carter', 'Remote consultant', 600, 3, usd, 'Payoneer USD', { currency: 'USD' });
}

const store = await openStore();
if (!store.state.accounts.length) await seed(store);
store.destroy();

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
// The same security headers as the live site.
const { hosting } = JSON.parse(await readFile('firebase.json', 'utf8'));
const HEADERS = Object.fromEntries(hosting.headers[0].headers.map(h => [h.key, h.value]));
createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://localhost').pathname)).replaceAll('\\', '/');
  const send = (type, body) => res.writeHead(200, { ...HEADERS, 'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store' }).end(body);
  if (path === '/firebase-config.js') return send('text/javascript', `export const firebaseConfig = ${JSON.stringify(config)};`);
  try {
    send(TYPES[extname(path)] || (path === '/' ? 'text/html' : 'application/octet-stream'), await readFile(join('dist', path === '/' ? 'index.html' : path)));
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Preview: http://localhost:${PORT}\nSign in with ${LOGIN.email} / ${LOGIN.password}\nCtrl+C stops it.`));
