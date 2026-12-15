import test from 'node:test';
import assert from 'node:assert/strict';
import {toPaisa,toPaisaOrZero,summary,balances,activeTransactions,invoiceStatus,validateTransaction,validateInvoice,validateClient,validateSalarySlip,formatMonthYear,amountInWords,csv,today,addDays,formatInvoiceNote,formatWhatsAppNumber,DEFAULT_BANK_INFO} from '../dist/domain.js';
import {DemoStore,emptyState,demoState} from '../dist/data.js';
const memory=new Map();globalThis.localStorage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
function fixture(){const s=emptyState();s.accounts=[{id:'bank',name:'Bank',openingPaisa:100000,type:'Bank'},{id:'cash',name:'Cash',openingPaisa:0,type:'Cash'}];return s;}
const tx=(kind,amountPaisa,extra={})=>({id:crypto.randomUUID(),kind,amountPaisa,date:today(),description:'Payment',category:'Test',party:'',accountId:'bank',toAccountId:'',invoiceId:'',employeeId:'',...extra});
test('decimal input is stored exactly as integer paisa',()=>{assert.equal(toPaisa('19.99'),1999);assert.equal(toPaisa('0.01'),1);assert.equal(toPaisa('1200.3'),120030);for(const v of ['0','-2','2.999','1e4','NaN','',Infinity])assert.throws(()=>toPaisa(v));});
test('internal transfers conserve total company money',()=>{const s=fixture();s.transactions=[tx('transfer',25000,{toAccountId:'cash'})];assert.deepEqual(balances(s),{bank:75000,cash:25000});const r=summary(s,'all');assert.equal(r.balance,100000);assert.equal(r.income,0);assert.equal(r.expenses,0);});
test('owner funding and drawings affect cash but are excluded from operating surplus',()=>{const s=fixture();s.transactions=[tx('funding',70000),tx('drawing',20000),tx('income',50000),tx('expense',10000),tx('salary',15000)];const r=summary(s,'all');assert.equal(r.balance,175000);assert.equal(r.income,50000);assert.equal(r.expenses,25000);assert.equal(r.surplus,25000);});
test('a reversal removes a transfer from both accounts without erasing its record',()=>{const s=fixture(),t=tx('transfer',30000,{toAccountId:'cash'});s.transactions=[t];s.reversals=[{transactionId:t.id,reason:'Correction'}];assert.deepEqual(balances(s),{bank:100000,cash:0});assert.equal(s.transactions.length,1);assert.equal(activeTransactions(s).length,0);});
test('recording an unpaid invoice does not count as income',()=>{const s=fixture();s.invoices=[{amountPaisa:50000,paidPaisa:0}];assert.equal(summary(s,'all').income,0);assert.equal(summary(s,'all').receivables,50000);});
test('invalid transfer, nonexistent account and future payment dates are rejected',()=>{const s=fixture();assert.throws(()=>validateTransaction(tx('transfer',1,{toAccountId:'bank'}),s));assert.throws(()=>validateTransaction(tx('expense',1,{accountId:'missing'}),s));assert.throws(()=>validateTransaction(tx('income',1,{date:'2999-01-01'}),s));assert.throws(()=>validateTransaction(tx('income',1,{date:'2026-02-30'}),s));});
test('salary payments must identify an existing employee',()=>{const s=fixture();assert.throws(()=>validateTransaction(tx('salary',5000),s));s.employees=[{id:'employee-1'}];assert.doesNotThrow(()=>validateTransaction(tx('salary',5000,{employeeId:'employee-1'}),s));});
test('invoice statuses handle overdue partial payments and settled invoices',()=>{const i={amountPaisa:10000,paidPaisa:3000,due:'2026-01-10'};assert.equal(invoiceStatus(i,'2026-01-09'),'Partial');assert.equal(invoiceStatus(i,'2026-01-11'),'Overdue');assert.equal(invoiceStatus({...i,paidPaisa:10000},'2026-01-11'),'Paid');});
test('invoices reject a due date before their issue date',()=>{assert.throws(()=>validateInvoice({client:'Client',title:'Work',amountPaisa:100,issued:'2026-10-10',due:'2026-10-09'}));});
test('CSV escapes formulas and quoted descriptions while preserving negative numbers',()=>{const out=csv([['=HYPERLINK("bad")','a,b','"quote"','-150.50',' -1+2']]);assert.ok(out.includes("'=HYPERLINK"));assert.ok(out.includes('""quote""'));assert.ok(out.includes('"-150.50"'));assert.ok(out.includes("' -1+2"));});
test('demo partial payments, overpayment guard, reversal and persistence work together',async()=>{memory.clear();const store=new DemoStore();await store.reset(true);await store.addAccount({name:'Bank',type:'Bank',openingPaisa:0});const id=store.state.accounts[0].id;await store.addInvoice({client:'Client',title:'Work',email:'',amountPaisa:100000,issued:today(),due:today()});const invoiceId=store.state.invoices[0].id;await store.payInvoice(invoiceId,{amountPaisa:35000,date:today(),accountId:id});assert.equal(store.state.invoices[0].paidPaisa,35000);assert.equal(summary(store.state,'all').income,35000);assert.equal(summary(store.state,'all').receivables,65000);await assert.rejects(()=>store.payInvoice(invoiceId,{amountPaisa:70000,date:today(),accountId:id}));const t=store.state.transactions[0];await store.reverseTransaction(t.id,'Payment entered incorrectly');assert.equal(summary(store.state,'all').income,0);assert.equal(store.state.invoices[0].paidPaisa,0);await assert.rejects(()=>store.reverseTransaction(t.id,'Again'));assert.equal(new DemoStore().state.reversals.length,1);});
test('failed browser persistence does not mutate the in-memory ledger',async()=>{const store=new DemoStore(),before=structuredClone(store.state),save=localStorage.setItem;localStorage.setItem=()=>{throw new Error('Quota');};await assert.rejects(()=>store.addAccount({name:'Wallet',type:'Wallet',openingPaisa:0}));assert.deepEqual(store.state,before);localStorage.setItem=save;});
test('every seeded invoice balance matches its linked receipts',()=>{const s=demoState();for(const i of s.invoices){assert.equal(i.paidPaisa,activeTransactions(s).filter(t=>t.invoiceId===i.id).reduce((a,t)=>a+t.amountPaisa,0));}assert.ok(summary(s,'all').balance>0);});
test('addDays calculates auto 15-day due date accurately',()=>{assert.equal(addDays('2026-10-01',15),'2026-10-16');assert.equal(addDays('2026-02-15',15),'2026-03-02');});
test('formatInvoiceNote embeds dynamic invoice number matching user screenshot',()=>{const n1=formatInvoiceNote(DEFAULT_BANK_INFO.note,'0230');assert.ok(n1.includes('Invoice Number (#0230)'));const n2=formatInvoiceNote(DEFAULT_BANK_INFO.note,'MS-999');assert.ok(n2.includes('Invoice Number (#MS-999)'));});
test('invoices support discount and validate non-negative discount',()=>{assert.doesNotThrow(()=>validateInvoice({client:'Client',title:'Work',subtotalPaisa:50000,discountPaisa:10000,amountPaisa:40000,issued:'2026-10-01',due:'2026-10-16'}));assert.throws(()=>validateInvoice({client:'Client',title:'Work',amountPaisa:1000,discountPaisa:-50,issued:'2026-10-01',due:'2026-10-16'}));});
test('monthly retainer clients and AI monthly invoicing on 1st of month operate reliably',async()=>{memory.clear();const store=new DemoStore();await store.reset(true);await store.addClient({name:'Retainer Client Corp',type:'monthly',monthlyRatePaisa:5000000,monthlyDiscountPaisa:500000,serviceName:'Social Media Marketing',autoInvoice:true,status:'active'});const client=store.state.clients[0];assert.equal(client.type,'monthly');assert.equal(client.monthlyRatePaisa,5000000);const generated=await store.runMonthlyInvoicing('2026-11');assert.equal(generated.length,1);assert.equal(generated[0].issued,'2026-11-01');assert.equal(generated[0].due,'2026-11-16');assert.equal(generated[0].amountPaisa,4500000);assert.equal(generated[0].discountPaisa,500000);assert.equal(generated[0].isMonthlyRecurring,true);const rerun=await store.runMonthlyInvoicing('2026-11');assert.equal(rerun.length,0);});
test('formatWhatsAppNumber formats Pakistani and international numbers to valid WhatsApp numbers',()=>{assert.equal(formatWhatsAppNumber('+92 300 4829102'),'923004829102');assert.equal(formatWhatsAppNumber('0300 1234567'),'923001234567');assert.equal(formatWhatsAppNumber('0300-1234567'),'923001234567');assert.equal(formatWhatsAppNumber('03219845120'),'923219845120');assert.equal(formatWhatsAppNumber('923335512498'),'923335512498');assert.equal(formatWhatsAppNumber(''),'');});

test('amountInWords converts amounts to professional Pakistani Rupee words',()=>{
  assert.equal(amountInWords(4500000), 'Forty-Five Thousand Pakistani Rupees Only');
  assert.equal(amountInWords(12550000), 'One Hundred Twenty-Five Thousand Five Hundred Pakistani Rupees Only');
  assert.equal(amountInWords(3500000), 'Thirty-Five Thousand Pakistani Rupees Only');
  assert.equal(amountInWords(0), 'Zero Rupees Only');
  assert.equal(toPaisaOrZero('0'), 0);
  assert.equal(toPaisaOrZero(''), 0);
  assert.equal(toPaisaOrZero('500'), 50000);
  assert.equal(formatMonthYear('2026-10'), 'October 2026');
  assert.equal(formatMonthYear('2026-05'), 'May 2026');
});

test('salary slips validate correctly and distinguish account-deducted vs historical slips',()=>{
  const s = fixture();
  s.employees = [{ id: 'emp-1', name: 'Zeeshan Ali', role: 'Dev', salaryPaisa: 5000000 }];
  const validSlip = {
    slipNumber: 'MS-PAY-001',
    employeeId: 'emp-1',
    month: '2026-10',
    basicPaisa: 5000000,
    grossPaisa: 5000000,
    netSalaryPaisa: 5000000,
    deductFromAccount: true,
    accountId: 'bank',
    issueDate: today()
  };
  assert.doesNotThrow(() => validateSalarySlip(validSlip, s));

  // Invalid employee
  assert.throws(() => validateSalarySlip({ ...validSlip, employeeId: 'missing' }, s));
  // Invalid month
  assert.throws(() => validateSalarySlip({ ...validSlip, month: 'invalid' }, s));
  // Missing account when deductFromAccount is true
  assert.throws(() => validateSalarySlip({ ...validSlip, accountId: 'missing' }, s));

  // Historical slip without account deduction does not require valid account
  const historicalSlip = {
    slipNumber: 'MS-PAY-OLD',
    employeeId: 'emp-1',
    month: '2026-05',
    basicPaisa: 5000000,
    grossPaisa: 5000000,
    netSalaryPaisa: 5000000,
    deductFromAccount: false,
    accountId: '',
    issueDate: '2026-05-31'
  };
  assert.doesNotThrow(() => validateSalarySlip(historicalSlip, s));
});

test('creating salary slip with account deduction creates a transaction and updates balance, while historical does not', async () => {
  memory.clear();
  const store = new DemoStore();
  await store.reset(true);
  await store.addAccount({ name: 'HBL Bank', type: 'Bank', openingPaisa: 20000000 }); // 200,000 PKR
  await store.addEmployee({ name: 'Faizan Sheikh', role: 'Full Stack', salaryPaisa: 5000000 });
  const accId = store.state.accounts[0].id;
  const empId = store.state.employees[0].id;

  const initialBalance = balances(store.state)[accId];
  assert.equal(initialBalance, 20000000);

  // 1. Generate historical slip without deducting from account
  await store.addSalarySlip({
    slipNumber: 'MS-PAY-HISTORICAL-01',
    employeeId: empId,
    employeeName: 'Faizan Sheikh',
    role: 'Full Stack',
    month: '2026-08',
    periodLabel: 'August 2026',
    issueDate: '2026-08-31',
    paymentMode: 'Bank Transfer',
    deductFromAccount: false,
    accountId: '',
    basicPaisa: 5000000,
    grossPaisa: 5000000,
    netSalaryPaisa: 5000000,
    notes: 'Old historical slip'
  });

  // Balance must remain unchanged!
  assert.equal(balances(store.state)[accId], 20000000);
  assert.equal(store.state.transactions.length, 0);
  assert.equal(store.state.salarySlips.length, 1);

  // 2. Generate current slip WITH account deduction
  await store.addSalarySlip({
    slipNumber: 'MS-PAY-CURRENT-01',
    employeeId: empId,
    employeeName: 'Faizan Sheikh',
    role: 'Full Stack',
    month: today().slice(0, 7),
    periodLabel: formatMonthYear(today().slice(0, 7)),
    issueDate: today(),
    paymentMode: 'Bank Transfer',
    deductFromAccount: true,
    accountId: accId,
    basicPaisa: 5000000,
    grossPaisa: 5000000,
    netSalaryPaisa: 5000000,
    notes: 'Current month salary payment'
  });

  // Balance must be reduced by 50,000 PKR (5,000,000 paisa)
  assert.equal(balances(store.state)[accId], 15000000);
  assert.equal(store.state.transactions.length, 1);
  assert.equal(store.state.salarySlips.length, 2);

  // 3. Deleting account-deducted slip reverses transaction
  const currentSlip = store.state.salarySlips.find(s => s.slipNumber === 'MS-PAY-CURRENT-01');
  await store.deleteSalarySlip(currentSlip.id);
  assert.equal(store.state.salarySlips.length, 1);
  assert.equal(store.state.reversals.length, 1);
  assert.equal(balances(store.state)[accId], 20000000);
});

test('updating an invoice edits details, recalculates and prevents lowering below paid amount', async () => {
  memory.clear();
  const store = new DemoStore();
  await store.reset(true);
  await store.addAccount({ name: 'Bank Account', type: 'Bank', openingPaisa: 1000000 });
  const accId = store.state.accounts[0].id;

  await store.addInvoice({
    number: 'MS-TEST-001',
    client: 'Acme Corp',
    title: 'Initial Title',
    subtotalPaisa: 5000000,
    discountPaisa: 0,
    amountPaisa: 5000000,
    paidPaisa: 2000000,
    issued: today(),
    due: addDays(today(), 15),
    items: [{ description: 'Initial Title', quantity: 1, ratePaisa: 5000000, amountPaisa: 5000000 }]
  });

  const invId = store.state.invoices[0].id;
  assert.equal(store.state.invoices[0].paidPaisa, 2000000);

  // Updating details successfully
  await store.updateInvoice(invId, {
    number: 'MS-TEST-001-REV',
    client: 'Acme Corp Updated',
    title: 'Updated Scope of Work',
    subtotalPaisa: 6000000,
    discountPaisa: 500000,
    amountPaisa: 5500000,
    issued: today(),
    due: addDays(today(), 20),
    paymentTerms: 'Net 20',
    items: [{ description: 'Updated Scope of Work', quantity: 1, ratePaisa: 6000000, amountPaisa: 6000000 }]
  });

  const updated = store.state.invoices[0];
  assert.equal(updated.number, 'MS-TEST-001-REV');
  assert.equal(updated.client, 'Acme Corp Updated');
  assert.equal(updated.title, 'Updated Scope of Work');
  assert.equal(updated.amountPaisa, 5500000);
  assert.equal(updated.paidPaisa, 2000000); // paidPaisa is preserved!
  assert.equal(updated.revision, 2);

  // Attempting to reduce invoice total below already paid amount (2,000,000 paisa) must fail!
  await assert.rejects(() => store.updateInvoice(invId, {
    client: 'Acme Corp Updated',
    title: 'Too Small Total',
    amountPaisa: 1500000,
    issued: today(),
    due: addDays(today(), 20)
  }), /Invoice total cannot be less than the amount already paid/);

  // Non-existent invoice throws
  await assert.rejects(() => store.updateInvoice('missing-id', {
    client: 'Ghost',
    title: 'Ghost',
    amountPaisa: 1000000,
    issued: today(),
    due: today()
  }), /Invoice not found/);
});

test('deleting an invoice removes it and automatically reverses any linked payment transactions', async () => {
  memory.clear();
  const store = new DemoStore();
  await store.reset(true);
  await store.addAccount({ name: 'Primary Bank', type: 'Bank', openingPaisa: 10000000 }); // 100,000 PKR
  const accId = store.state.accounts[0].id;

  // Create invoice with advance payment
  await store.addInvoice({
    number: 'MS-DEL-001',
    client: 'Omega Tech',
    title: 'Custom Integration',
    subtotalPaisa: 4000000,
    discountPaisa: 0,
    amountPaisa: 4000000,
    paidPaisa: 1500000, // 15,000 PKR paid as advance
    issued: today(),
    due: addDays(today(), 15)
  });

  const invId = store.state.invoices[0].id;
  assert.equal(balances(store.state)[accId], 11500000); // 100,000 + 15,000
  assert.equal(store.state.transactions.length, 1);
  assert.equal(store.state.transactions[0].invoiceId, invId);

  // Delete invoice
  await store.deleteInvoice(invId);

  assert.equal(store.state.invoices.length, 0);
  assert.equal(store.state.reversals.length, 1);
  assert.equal(store.state.reversals[0].transactionId, store.state.transactions[0].id);
  // Bank balance restored back to opening balance!
  assert.equal(balances(store.state)[accId], 10000000);

  // Non-existent invoice throws
  await assert.rejects(() => store.deleteInvoice('non-existent'), /Invoice not found/);
});
