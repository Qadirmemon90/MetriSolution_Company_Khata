// Runs only against the Firebase Emulator: npm run test:rules
import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as f from 'firebase/firestore';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { FirebaseStore } from '../../dist/firebase-service.js';
import { balances, today } from '../../dist/domain.js';

Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });

let env;
const C = 'acme', users = { owner: 'uid-owner', accountant: 'uid-accountant', viewer: 'uid-viewer', stranger: 'uid-stranger' };
const dbFor = who => env.authenticatedContext(users[who], { email: `${who}@example.test` }).firestore();
const at = (db, ...path) => f.doc(db, 'companies', C, ...path);
const stamp = who => ({ createdAt: f.serverTimestamp(), createdBy: users[who] });

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-metri-rules', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
after(() => env.cleanup());

const invoiceDoc = extra => ({
  number: '1', client: 'Client', title: 'Work', amountPaisa: 100000, paidPaisa: 0, issued: today(), due: today(),
  revision: 0, lastTxId: '', lastAction: '', createdAt: f.Timestamp.now(), createdBy: users.owner, ...extra
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore(), old = { createdAt: f.Timestamp.now(), createdBy: users.owner };
    await f.setDoc(f.doc(db, 'companies', C), { name: 'Acme', currency: 'PKR', timezone: 'Asia/Karachi', ownerUid: users.owner, createdAt: f.Timestamp.now() });
    await f.setDoc(f.doc(db, 'companies', 'other'), { name: 'Other', currency: 'PKR', timezone: 'Asia/Karachi', ownerUid: users.stranger, createdAt: f.Timestamp.now() });
    for (const role of ['owner', 'accountant', 'viewer']) await f.setDoc(at(db, 'members', users[role]), { role, email: `${role}@example.test`, createdAt: f.Timestamp.now() });
    // Old records have no currency field.
    await f.setDoc(at(db, 'accounts', 'pkr'), { id: 'pkr', name: 'PKR bank', type: 'Bank', openingPaisa: 10000000, ...old });
    await f.setDoc(at(db, 'accounts', 'pkr2'), { id: 'pkr2', name: 'Cash', type: 'Cash', openingPaisa: 0, ...old });
    await f.setDoc(at(db, 'accounts', 'usd'), { id: 'usd', name: 'USD wallet', type: 'Wallet', openingPaisa: 100000, currency: 'USD', ...old });
    await f.setDoc(at(db, 'employees', 'emp'), { id: 'emp', name: 'Areeb', role: 'Dev', salaryPaisa: 5000000, email: '', joined: today(), ...old });
    await f.setDoc(at(db, 'employees', 'emp-usd'), { id: 'emp-usd', name: 'Sam', role: 'Dev', salaryPaisa: 50000, currency: 'USD', email: '', joined: today(), ...old });
    await f.setDoc(at(db, 'invoices', 'old'), invoiceDoc({ id: 'old' }));
    await f.setDoc(at(db, 'invoices', 'usd'), invoiceDoc({ id: 'usd', number: '2', currency: 'USD' }));
  });
});

async function open(who) {
  const store = new FirebaseStore(f, dbFor(who), null, C, who, { uid: users[who], email: `${who}@example.test` });
  await store.start();
  return store;
}
const settle = () => new Promise(r => setTimeout(r, 60));
const tx = (who, id, extra) => ({ id, kind: 'expense', amountPaisa: 1000, date: today(), description: 'Entry', category: 'Other', party: '', accountId: 'pkr', toAccountId: '', employeeId: '', invoiceId: '', ...stamp(who), ...extra });

test('access: outsiders and signed-out users read and write nothing; viewers only read', async () => {
  const out = env.unauthenticatedContext().firestore();
  for (const db of [out, dbFor('stranger')]) {
    await assertFails(f.getDoc(at(db, 'accounts', 'pkr')));
    await assertFails(f.getDocs(f.collection(db, 'companies', C, 'transactions')));
    await assertFails(f.getDoc(f.doc(db, 'companies', C)));
  }
  await assertFails(f.setDoc(at(dbFor('stranger'), 'members', users.stranger), { role: 'owner', email: 'x@example.test', createdAt: f.serverTimestamp() }));
  const viewer = dbFor('viewer');
  await assertSucceeds(f.getDoc(at(viewer, 'accounts', 'pkr')));
  await assertFails(f.setDoc(at(viewer, 'transactions', 't'), tx('viewer', 't')));
  await assertFails(f.setDoc(at(viewer, 'accounts', 'a'), { id: 'a', name: 'A', type: 'Bank', openingPaisa: 0, currency: 'USD', ...stamp('viewer') }));
  await assertFails(f.getDoc(f.doc(dbFor('owner'), 'companies', 'other')));
});

test('access: accountants cannot rename the company or change members; the ledger is immutable', async () => {
  const db = dbFor('accountant');
  await assertFails(f.updateDoc(f.doc(db, 'companies', C), { name: 'New' }));
  await assertFails(f.updateDoc(at(db, 'members', users.viewer), { role: 'owner' }));
  await assertSucceeds(f.updateDoc(f.doc(dbFor('owner'), 'companies', C), { name: 'New' }));
  await assertFails(f.updateDoc(f.doc(dbFor('owner'), 'companies', C), { currency: 'USD' }));
  await assertSucceeds(f.setDoc(at(db, 'transactions', 't'), tx('accountant', 't')));
  await assertFails(f.updateDoc(at(db, 'transactions', 't'), { amountPaisa: 1 }));
  await assertFails(f.deleteDoc(at(db, 'transactions', 't')));
  await assertFails(f.deleteDoc(at(db, 'accounts', 'pkr')));
});

test('currency: only the six supported codes are accepted, and a missing code is allowed', async () => {
  const db = dbFor('accountant');
  const account = (id, extra) => f.setDoc(at(db, 'accounts', id), { id, name: id, type: 'Bank', openingPaisa: 0, ...stamp('accountant'), ...extra });
  await assertSucceeds(account('none', {}));
  for (const currency of ['PKR', 'USD', 'GBP', 'EUR', 'AED', 'SAR']) await assertSucceeds(account(currency.toLowerCase() + '-new', { currency }));
  for (const currency of ['INR', 'usd', '', null, 5]) await assertFails(account('bad', { currency }));
  await assertFails(f.setDoc(at(db, 'invoices', 'bad'), { ...invoiceDoc({ id: 'bad', currency: 'BTC' }), ...stamp('accountant') }));
  await assertFails(f.setDoc(at(db, 'clients', 'bad'), { id: 'bad', name: 'X', type: 'one-time', currency: 'BTC', ...stamp('accountant') }));
  await assertFails(f.setDoc(at(db, 'employees', 'bad'), { id: 'bad', name: 'X', role: 'Y', salaryPaisa: 1, joined: today(), currency: 'BTC', ...stamp('accountant') }));
});

test('transfers: the received amount is required between currencies and refused within one', async () => {
  const db = dbFor('accountant'), send = (id, extra) => f.setDoc(at(db, 'transactions', id), tx('accountant', id, { kind: 'transfer', ...extra }));
  await assertSucceeds(send('a', { toAccountId: 'pkr2' }));
  await assertFails(send('b', { toAccountId: 'pkr2', toAmountPaisa: 5000 }));
  await assertFails(send('c', { toAccountId: 'usd' }));
  await assertFails(send('d', { toAccountId: 'usd', toAmountPaisa: 0 }));
  await assertFails(send('e', { toAccountId: 'usd', toAmountPaisa: 1.5 }));
  await assertSucceeds(send('f', { toAccountId: 'usd', toAmountPaisa: 10 }));
  await assertFails(f.setDoc(at(db, 'transactions', 'g'), tx('accountant', 'g', { toAmountPaisa: 10 })));
});

test('payments: receipts must match the invoice, its currency and its balance', async () => {
  const db = dbFor('accountant');
  const pay = (id, invoice, paid, extra) => {
    const batch = f.writeBatch(db);
    batch.set(at(db, 'transactions', id), tx('accountant', id, { kind: 'income', invoiceId: invoice, category: 'Invoice payment', ...extra }));
    batch.update(at(db, 'invoices', invoice), { paidPaisa: paid, revision: 1, lastTxId: id, lastAction: 'payment' });
    return batch.commit();
  };
  await assertFails(f.setDoc(at(db, 'transactions', 'lone'), tx('accountant', 'lone', { kind: 'income', invoiceId: 'old' })));
  await assertFails(f.updateDoc(at(db, 'invoices', 'old'), { paidPaisa: 5, revision: 1, lastTxId: 'x', lastAction: 'payment' }));
  await assertFails(pay('p1', 'usd', 1000, { amountPaisa: 280000 }));
  await assertFails(pay('p2', 'usd', 280000, { amountPaisa: 280000, invoicePaisa: 1000 }));
  await assertFails(pay('p3', 'old', 500, { amountPaisa: 1000, invoicePaisa: 500 }));
  await assertFails(pay('p4', 'usd', 200000, { amountPaisa: 280000, invoicePaisa: 200000 }));
  await assertSucceeds(pay('p5', 'usd', 1000, { amountPaisa: 280000, invoicePaisa: 1000 }));
  await assertSucceeds(pay('p6', 'old', 1000, {}));
  // The currency is fixed once money has been received.
  const usd = (await f.getDoc(at(db, 'invoices', 'usd'))).data();
  await assertFails(f.setDoc(at(db, 'invoices', 'usd'), { ...usd, currency: 'EUR', revision: 2, lastAction: 'updated' }));
  await assertSucceeds(f.setDoc(at(db, 'invoices', 'usd'), { ...usd, title: 'Work, revised', revision: 2, lastAction: 'updated' }));
});

test('salaries: paid only from an account in the salary currency', async () => {
  const db = dbFor('accountant'), pay = (id, extra) => f.setDoc(at(db, 'transactions', id), tx('accountant', id, { kind: 'salary', ...extra }));
  await assertSucceeds(pay('a', { employeeId: 'emp' }));
  await assertFails(pay('b', { employeeId: 'emp-usd' }));
  await assertSucceeds(pay('c', { employeeId: 'emp-usd', accountId: 'usd' }));
  await assertFails(pay('d', { employeeId: 'missing' }));
});

const bankInfo = { bankName: 'United Bank Limited', accountTitle: 'Title', accountNumber: '123456789', iban: 'PK00TEST0000000000000000', note: 'Share a screenshot.', terms: 'Net 15.' };
const fullInvoice = extra => ({
  number: '77', clientId: 'client-1', client: 'Full Client', email: 'billing@client.test', phone: '+92 300 0000000', billingNote: 'Monthly Retainer', title: 'Design (+1 more)',
  subtotalPaisa: 110000, discountPaisa: 10000, amountPaisa: 100000, paidPaisa: 0, issued: today(), due: today(), paymentTerms: 'Net 15', isMonthlyRecurring: true,
  items: [{ description: 'Design', quantity: 1, ratePaisa: 60000, amountPaisa: 60000 }, { description: 'Build', quantity: 1, ratePaisa: 50000, amountPaisa: 50000 }], bankInfo, ...extra
});

// Firestore refuses a write once its rules need more than 1000 expressions, so use every field.
for (const who of ['owner', 'accountant']) test(`app store: an invoice with every field filled in can be paid, edited, reversed and deleted by the ${who}`, async () => {
  const s = await open(who), stored = id => s.state.invoices.find(i => i.id === id);
  const id = await s.addInvoice(fullInvoice({ currency: 'USD', paidPaisa: 1000 }), 'usd');
  await settle();
  for (const [accountId, extra] of [['usd', { amountPaisa: 2000 }], ['pkr', { amountPaisa: 560000, invoicePaisa: 2000 }], ['pkr', { amountPaisa: 840000, invoicePaisa: 3000 }]]) await s.payInvoice(id, { ...extra, accountId, date: today() });
  await settle();
  const { id: _, createdAt, createdBy, ...rest } = stored(id);
  await s.updateInvoice(id, { ...rest, title: 'Design, revised' });
  await settle();
  await s.reverseTransaction(s.state.transactions.find(t => t.invoicePaisa === 2000).id, 'Mistake');
  await settle();
  assert.equal(stored(id).paidPaisa, 6000);
  await s.deleteInvoice(id);
  await settle();
  assert.equal(s.state.reversals.length, 4);
  s.destroy();
});

// The app's own Firestore store, running every write against the real rules as an accountant.
test('app store: full multi-currency workflow is accepted by the rules', async () => {
  const s = await open('accountant');
  await s.addAccount({ name: 'EUR bank', type: 'Bank', openingPaisa: 0, currency: 'EUR' });
  await s.addEmployee({ name: 'New', role: 'Designer', salaryPaisa: 1000, email: '', joined: today() });
  await s.addTransaction({ kind: 'transfer', amountPaisa: 1000, toAmountPaisa: 280000, date: today(), description: 'Exchange', category: 'Account transfer', party: '', accountId: 'usd', toAccountId: 'pkr', employeeId: '', invoiceId: '' });

  const paidInvoice = await s.addInvoice({ number: '10', client: 'Deposit', title: 'Work', amountPaisa: 5000, paidPaisa: 2000, issued: today(), due: today(), currency: 'USD' }, 'usd');
  await settle();
  await assert.rejects(s.addInvoice({ number: '10', client: 'Deposit', title: 'Work', amountPaisa: 5000, issued: today(), due: today() }), /already used/);
  await s.payInvoice(paidInvoice, { amountPaisa: 280000, invoicePaisa: 1000, accountId: 'pkr', date: today() });
  await s.payInvoice(paidInvoice, { amountPaisa: 500, accountId: 'usd', date: today() });
  await settle();
  const paid = () => s.state.invoices.find(i => i.id === paidInvoice)?.paidPaisa;
  assert.equal(paid(), 3500);
  await s.reverseTransaction(s.state.transactions.find(t => t.invoicePaisa === 1000).id, 'Mistake');
  await settle();
  assert.equal(paid(), 2500);
  const { id, createdAt, createdBy, ...rest } = s.state.invoices.find(i => i.id === paidInvoice);
  await s.updateInvoice(paidInvoice, { ...rest, title: 'Work, revised' });
  await s.deleteInvoice(paidInvoice);
  await settle();
  assert.equal(paid(), undefined);

  for (const [employeeId, accountId, currency] of [['emp', 'pkr'], ['emp-usd', 'usd', 'USD']]) {
    const slip = await s.addSalarySlip({
      slipNumber: `S-${employeeId}`, employeeId, employeeName: 'Name', role: 'Dev', email: '', month: today().slice(0, 7), periodLabel: 'Now',
      issueDate: today(), paymentDate: today(), paymentMode: 'Bank Transfer', deductFromAccount: true, accountId, accountName: '',
      basicPaisa: 1000, medicalPaisa: 0, conveyancePaisa: 0, bonusPaisa: 0, otherAllowancePaisa: 0, grossPaisa: 1000, taxPaisa: 100, advancePaisa: 0,
      leavesPaisa: 0, otherDeductionPaisa: 0, totalDeductionsPaisa: 100, netSalaryPaisa: 900, notes: '', ...(currency ? { currency } : {})
    });
    await settle();
    await s.reverseTransaction(s.state.salarySlips.find(x => x.id === slip).transactionId, 'Paid twice');
    await settle();
    await s.deleteSalarySlip(slip);
  }
  await settle();
  assert.equal(s.state.salarySlips.length, 0);
  assert.deepEqual([balances(s.state).usd, balances(s.state).pkr], [99000, 10280000]);

  await s.addClient({ name: 'US client', type: 'monthly', monthlyRatePaisa: 50000, monthlyDiscountPaisa: 0, currency: 'USD', status: 'active', autoInvoice: true, email: '', paymentTerms: 'Net 30' });
  await settle();
  const [monthly] = await s.runMonthlyInvoicing(null, { automatic: true });
  await settle();
  assert.equal(monthly.currency, 'USD');
  await s.deleteInvoice(monthly.id);
  await settle();
  assert.equal((await s.runMonthlyInvoicing(null, { automatic: true })).length, 0);
  await s.updateClient(s.state.clients[0].id, { status: 'paused' });
  await s.deleteClient(s.state.clients[0].id);
  await s.addService({ name: 'Consulting', category: 'Digital Marketing', description: '', icon: 'spark', features: ['Calls'], packages: [{ name: 'Hour', description: '', pricePaisa: 5000, currency: 'USD', billing: 'One-time' }] });
  await settle();
  assert.equal(s.state.services.length, 10);
  s.destroy();
});

test('app store: two payments at once cannot overpay an invoice', async () => {
  const s = await open('accountant');
  const results = await Promise.allSettled([1, 2].map(() => s.payInvoice('old', { amountPaisa: 80000, accountId: 'pkr', date: today() })));
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  await settle();
  assert.equal(s.state.invoices.find(i => i.id === 'old').paidPaisa, 80000);
  s.destroy();
});

test('app store: company settings keep the saved invoice note and terms', async () => {
  const s = await open('owner');
  await s.updateCompany('Acme', { bankName: 'A', note: 'Pay early', terms: 'Net 15' });
  await settle();
  await s.updateCompany('Acme', { bankName: 'B' });
  await settle();
  assert.deepEqual(s.state.company.bankInfo, { bankName: 'B', note: 'Pay early', terms: 'Net 15' });
  s.destroy();
});

test('app store: the owner can save six full bank accounts, and only valid lists are accepted', async () => {
  const s = await open('owner'), company = f.doc(dbFor('owner'), 'companies', s.id);
  const bank = i => ({ bankName: `Bank ${i}`, accountTitle: 'Acme', accountNumber: String(i), iban: '', currency: 'USD' });
  const six = Array.from({ length: 6 }, (_, i) => bank(i));
  await s.updateCompany('Acme', { ...bankInfo });
  await settle();
  await s.saveBankAccounts(six, 'Six banks');
  await settle();
  assert.equal(s.state.company.bankAccounts.length, 6);
  assert.deepEqual([s.state.company.bankInfo.bankName, s.state.company.bankInfo.note], ['Bank 0', bankInfo.note]);
  for (const list of [[], [...six, bank(6)], 'x', ['x'], [{ ...bank(1), extra: 1 }], [bank(1), { ...bank(2), currency: 'XXX' }], [...six.slice(0, 5), { ...bank(5), bankName: '' }],
    [{ ...bank(1), iban: 5 }], [{ ...bank(1), accountTitle: ['x'] }], [{ ...bank(1), accountNumber: null }], [{ bankName: ['a'], accountTitle: ['a'], accountNumber: ['a'], iban: ['a'] }], [{ bankName: 'Only a name' }], [{ ...bank(1), iban: 'x'.repeat(400) }]]) {
    await assertFails(f.updateDoc(company, { bankAccounts: list }));
  }
  // An owner added as a member needs more lookups, so this is the most expensive save.
  await env.withSecurityRulesDisabled(ctx => f.updateDoc(at(ctx.firestore(), 'members', users.viewer), { role: 'owner' }));
  const member = await open('viewer');
  member.role = 'owner';
  await member.saveBankAccounts(six, 'Six again');
  member.destroy();
  for (const who of ['accountant', 'stranger']) await assertFails(f.updateDoc(f.doc(dbFor(who), 'companies', s.id), { bankAccounts: six }));
  s.destroy();
});
