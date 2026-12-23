import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { smoothPath } from '../dist/chart.js';

const memory = new Map();
globalThis.localStorage = { getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, String(v)), removeItem: k => memory.delete(k) };
const { DemoStore, monthlyInvoicesDue } = await import('../dist/data.js');
const { DEFAULT_BANK_INFO, bankForInvoice, companyBanks, validIban, validateBankAccount, addDays, amountInWords, fullMoney, invoiceBank, nextSlipNumber, summary, termDays, today, totalsByCurrency, validateClient } = await import('../dist/domain.js');
const { documentPage, escapeHtml, fileName, invoiceMarkup } = await import('../dist/documents.js');

async function emptyStore() {
  memory.clear();
  const store = new DemoStore();
  await store.reset(true);
  return store;
}
const invoice = extra => ({ client: 'Client', title: 'Work', email: '', amountPaisa: 100000, issued: today(), due: addDays(today(), 15), ...extra });
const retainer = extra => ({ name: 'Retainer', type: 'monthly', status: 'active', autoInvoice: true, monthlyRatePaisa: 100000, serviceName: 'Care plan', ...extra });

test('payment terms set the due date', () => {
  assert.equal(termDays('Net 30'), 30);
  assert.equal(termDays('net 7'), 7);
  assert.equal(termDays('Due on receipt'), 15);
  assert.equal(termDays(undefined), 15);
});

test('totals never mix currencies, and records without a currency are PKR', () => {
  const rows = [{ n: 5 }, { n: 7, currency: 'USD' }, { n: 1, currency: 'PKR' }, { n: 2, currency: 'USD' }];
  assert.deepEqual(totalsByCurrency(rows, r => r.n), [['PKR', 6], ['USD', 9]]);
});

test('amounts keep their paisa or cents in figures and in words', () => {
  assert.equal(fullMoney(123450, 'USD'), 'USD 1,234.50');
  assert.equal(fullMoney(120000), 'PKR 1,200');
  assert.match(amountInWords(1050, 'USD'), /^Ten US Dollars and Fifty Cents Only$/);
});

test('salary slip numbers continue after the highest one of the month', () => {
  const slips = [{ slipNumber: 'MS-PAY-202612-001' }, { slipNumber: 'MS-PAY-202612-004' }, { slipNumber: 'MS-PAY-202611-009' }];
  assert.equal(nextSlipNumber(slips, '2026-12'), 'MS-PAY-202612-005');
  assert.equal(nextSlipNumber([], '2027-01'), 'MS-PAY-202701-001');
});

test('bank details on an invoice are used as one complete set', () => {
  const own = { bankName: 'Other Bank', accountTitle: '', accountNumber: '1', iban: '' };
  assert.equal(invoiceBank({ bankInfo: own }, { bankInfo: DEFAULT_BANK_INFO }), own);
  assert.equal(invoiceBank({}, { bankInfo: own }), own);
  assert.equal(invoiceBank({}, {}), DEFAULT_BANK_INFO);
});

test('two invoices cannot share a number', async () => {
  const store = await emptyStore();
  await store.addInvoice(invoice({ number: '0400' }));
  await assert.rejects(store.addInvoice(invoice({ number: '0400' })));
  assert.equal(store.state.invoices.length, 1);
});

test('currency exchange moves cash without counting as income or expense', async () => {
  const store = await emptyStore();
  await store.addAccount({ name: 'Bank', type: 'Bank', openingPaisa: 0 });
  await store.addAccount({ name: 'Wallet', type: 'Wallet', openingPaisa: 50000, currency: 'USD' });
  const [pkr, usd] = store.state.accounts.map(a => a.id);
  await store.addTransaction({ kind: 'transfer', amountPaisa: 10000, toAmountPaisa: 2780000, date: today(), description: 'Exchange', category: 'Account transfer', party: '', accountId: usd, toAccountId: pkr, employeeId: '', invoiceId: '' });
  const inPkr = summary(store.state, 'all'), inUsd = summary(store.state, 'all', today(), 'USD');
  assert.deepEqual([inPkr.exchangeIn, inPkr.exchangeOut, inPkr.income, inPkr.balance], [2780000, 0, 0, 2780000]);
  assert.deepEqual([inUsd.exchangeIn, inUsd.exchangeOut, inUsd.expenses, inUsd.balance], [0, 10000, 0, 40000]);
});

test('a deleted monthly invoice is not created again automatically, only on request', async () => {
  const store = await emptyStore(), month = today().slice(0, 7);
  await store.addClient(retainer({ currency: 'USD' }));
  assert.equal((await store.runMonthlyInvoicing(null, { automatic: true })).length, 1);
  assert.equal(store.state.invoices[0].currency, 'USD');
  await store.deleteInvoice(store.state.invoices[0].id);
  assert.equal(monthlyInvoicesDue(store.state, month, true).length, 0);
  assert.equal(monthlyInvoicesDue(store.state, month, false).length, 1);
});

test('a monthly invoice created late in the month is not overdue at once', async () => {
  const store = await emptyStore();
  await store.addClient(retainer({ paymentTerms: 'Net 7' }));
  const [made] = await store.runMonthlyInvoicing();
  assert.equal(made.issued, `${today().slice(0, 7)}-01`);
  assert.equal(made.due, addDays(today(), 7));
});

test('a retainer without a fee is never billed, and a discount must stay below the fee', async () => {
  const store = await emptyStore();
  store.state.clients = [{ id: 'c', ...retainer({ monthlyRatePaisa: 0 }) }];
  assert.equal(monthlyInvoicesDue(store.state, today().slice(0, 7)).length, 0);
  assert.throws(() => validateClient(retainer({ monthlyDiscountPaisa: 100000 })));
});

test('documents escape customer text and always name the currency', () => {
  assert.equal(escapeHtml('<b>"A" & B</b>'), '&lt;b&gt;&quot;A&quot; &amp; B&lt;/b&gt;');
  const html = documentPage('Invoice', invoiceMarkup(invoice({ number: '0500', client: '<script>x</script>', currency: 'EUR', paidPaisa: 40000, items: [] }), { name: 'MetriSolution' }));
  assert.ok(!html.includes('<script>x'));
  assert.ok(html.includes('EUR 1,000') && html.includes('EUR 600'));
  assert.ok(!html.includes('PKR'));
  assert.equal(/[\\/:*?"<>|&]/.test(fileName('Invoice', '0500', 'A & B / C')), false);
});

test('motion respects reduced motion, and index.html loads only files that exist', () => {
  assert.match(readFileSync('dist/motion.js', 'utf8'), /prefers-reduced-motion: reduce/);
  assert.match(readFileSync('dist/styles.css', 'utf8'), /@media \(prefers-reduced-motion: reduce\)/);
  for (const [, path] of readFileSync('dist/index.html', 'utf8').matchAll(/(?:src|href)="\.\/([^"]+)"/g)) assert.ok(readFileSync(`dist/${path}`).length, path);
});

test('the smooth cash flow line passes through every total and never dips below or above them', () => {
  const pts = [[0, 200], [10, 200], [20, 120], [30, 120], [40, 20], [50, 10]];
  const drawn = [...smoothPath(pts).matchAll(/[ML]([\d.-]+),([\d.-]+)/g)].map(m => [+m[1], +m[2]]);
  for (const [x, y] of pts) assert.ok(drawn.some(p => p[0] === x && p[1] === y), `${x},${y}`);
  drawn.slice(1).forEach((p, i) => assert.ok(p[1] <= drawn[i][1] && p[0] >= drawn[i][0]));
  assert.match(smoothPath([[5, 5]]), /^M5\.0,5\.0/);
});

// Published example IBANs, not real accounts.
const pkBank = { bankName: 'Bank One', accountTitle: 'Acme', accountNumber: '111', iban: 'PK36SCBL0000001123456702' };
const gbBank = { bankName: 'Bank Two', accountTitle: 'Acme', accountNumber: '', iban: 'GB82 WEST 1234 5698 7654 32', currency: 'GBP' };

test('IBANs with a missing or wrong character are refused', () => {
  assert.ok(validIban(pkBank.iban) && validIban(gbBank.iban));
  assert.ok(!validIban('PK36SCBL000000112345670') && !validIban('PK36SCBL0000001123456703') && !validIban('hello'));
  assert.equal(validateBankAccount(gbBank).iban, 'GB82WEST12345698765432');
  assert.throws(() => validateBankAccount({ ...pkBank, iban: 'PK36SCBL000000112345670' }), /IBAN/);
  assert.throws(() => validateBankAccount({ ...pkBank, iban: '', accountNumber: '' }), /account number or an IBAN/);
  assert.throws(() => validateBankAccount(pkBank, [pkBank]), /already in the list/);
});

test('several bank accounts: the first is the default and an invoice uses the one in its currency', async () => {
  const store = await emptyStore();
  await store.updateCompany('Acme', { ...DEFAULT_BANK_INFO, note: 'Pay early', terms: 'Net 15' });
  assert.equal(companyBanks(store.state.company).length, 1);
  await store.saveBankAccounts([validateBankAccount(pkBank), validateBankAccount(gbBank)], 'added');
  const company = store.state.company;
  assert.equal(invoiceBank({}, company).bankName, 'Bank One');
  assert.deepEqual(bankForInvoice(company, 'GBP'), { bankName: 'Bank Two', accountTitle: 'Acme', accountNumber: '', iban: 'GB82WEST12345698765432', note: 'Pay early', terms: 'Net 15' });
  assert.equal(bankForInvoice(company, 'USD').bankName, 'Bank One');
  store.state.clients = [{ id: 'c', ...retainer({ currency: 'GBP' }) }];
  assert.equal(monthlyInvoicesDue(store.state, today().slice(0, 7))[0].bankInfo.bankName, 'Bank Two');
  await assert.rejects(store.saveBankAccounts([], 'none'), /at least one/);
  await assert.rejects(store.saveBankAccounts(Array(7).fill(pkBank), 'many'), /up to 6/);
});
