import test from 'node:test';
import assert from 'node:assert/strict';
import {summary,balances,validateTransaction,validateSalarySlip,amountInWords,currenciesInUse,nextInvoiceNumber,today} from '../dist/domain.js';
import {DemoStore,emptyState} from '../dist/data.js';
const memory=new Map();globalThis.localStorage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};

async function setup(){
  memory.clear();
  const store=new DemoStore();await store.reset(true);
  await store.addAccount({name:'PKR bank',type:'Bank',openingPaisa:100000});
  await store.addAccount({name:'USD wallet',type:'Wallet',openingPaisa:5000,currency:'USD'});
  const [pkr,usd]=store.state.accounts.map(a=>a.id);
  return {store,pkr,usd};
}
const invoice={client:'Client',title:'Work',amountPaisa:100000,issued:today(),due:today(),currency:'USD'};

test('totals are kept separately for each currency',async()=>{
  const {store}=await setup();
  await store.addInvoice(invoice);
  assert.deepEqual(currenciesInUse(store.state),['PKR','USD']);
  assert.equal(summary(store.state,'all').balance,100000);
  assert.equal(summary(store.state,'all').receivables,0);
  assert.equal(summary(store.state,'all',today(),'USD').balance,5000);
  assert.equal(summary(store.state,'all',today(),'USD').receivables,100000);
});
test('a USD invoice paid into a USD account, then into a PKR account, and reversed',async()=>{
  const {store,pkr,usd}=await setup();
  const id=await store.addInvoice(invoice);
  await store.payInvoice(id,{amountPaisa:40000,accountId:usd,date:today()});
  await assert.rejects(()=>store.payInvoice(id,{amountPaisa:2800000,accountId:pkr,date:today()}),/settles/);
  await store.payInvoice(id,{amountPaisa:2800000,invoicePaisa:10000,accountId:pkr,date:today()});
  assert.equal(store.state.invoices[0].paidPaisa,50000);
  assert.equal(balances(store.state)[pkr],2900000);
  assert.equal(balances(store.state)[usd],45000);
  await assert.rejects(()=>store.payInvoice(id,{amountPaisa:100,invoicePaisa:60000,accountId:pkr,date:today()}),/exceeds/);
  await store.reverseTransaction(store.state.transactions[1].id,'mistake');
  assert.equal(store.state.invoices[0].paidPaisa,40000);
  assert.equal(balances(store.state)[pkr],100000);
});
test('a transfer between currencies needs the received amount',async()=>{
  const {store,pkr,usd}=await setup();
  const t={kind:'transfer',amountPaisa:1000,date:today(),description:'Exchange',category:'Account transfer',accountId:usd,toAccountId:pkr,employeeId:'',invoiceId:''};
  assert.throws(()=>validateTransaction(t,store.state),/received in PKR/);
  await store.addTransaction({...t,toAmountPaisa:280000});
  assert.equal(balances(store.state)[usd],4000);
  assert.equal(balances(store.state)[pkr],380000);
});
test('salaries are paid only from an account in the salary currency',async()=>{
  const {store,pkr,usd}=await setup();
  store.state.employees=[{id:'e1',salaryPaisa:1000,currency:'USD'}];
  const t={kind:'salary',amountPaisa:1000,date:today(),description:'Salary',category:'Salary payment',accountId:pkr,employeeId:'e1'};
  assert.throws(()=>validateTransaction(t,store.state),/USD account/);
  assert.doesNotThrow(()=>validateTransaction({...t,accountId:usd},store.state));
  const slip={employeeId:'e1',month:'2026-12',basicPaisa:1000,netSalaryPaisa:1000,deductFromAccount:true,accountId:pkr,currency:'USD'};
  assert.throws(()=>validateSalarySlip(slip,store.state),/USD account/);
});
test('words, invoice numbers and retainer currency',async()=>{
  assert.equal(amountInWords(150000,'USD'),'One Thousand Five Hundred US Dollars Only');
  assert.equal(nextInvoiceNumber([{number:'0240'},{number:'MS-ABC'}]),'0241');
  const {store}=await setup();
  await store.addClient({name:'US Client',type:'monthly',monthlyRatePaisa:50000,currency:'USD',autoInvoice:true,status:'active'});
  const [generated]=await store.runMonthlyInvoicing('2026-12');
  assert.equal(generated.currency,'USD');
});
