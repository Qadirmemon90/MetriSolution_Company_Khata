export const KINDS = ['income', 'expense', 'funding', 'drawing', 'transfer', 'salary'];
export const CATEGORIES = {
  income: ['Web development', 'Shopify development', 'Digital marketing', 'Maintenance', 'AI & Media', 'Other income'],
  expense: ['Software & subscriptions', 'Office & rent', 'Marketing', 'Travel', 'Utilities', 'Equipment', 'Other expense'],
  funding: ['Owner contribution'], drawing: ['Owner withdrawal'], transfer: ['Account transfer'], salary: ['Salary payment']
};
export const today = () => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Karachi',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const addDays = (dateStr, days = 15) => {
  const d = new Date(dateStr + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
export const uid = () => crypto.randomUUID();

export const BASE_CURRENCY = 'PKR';
export const CURRENCIES = ['PKR', 'USD', 'GBP', 'EUR', 'AED', 'SAR'];
const CURRENCY_WORDS = { PKR: 'Pakistani Rupees', USD: 'US Dollars', GBP: 'British Pounds', EUR: 'Euros', AED: 'UAE Dirhams', SAR: 'Saudi Riyals' };
// Records created before multi-currency have no currency field and are PKR.
export const currencyOf = record => record?.currency || BASE_CURRENCY;
// PKR is left implicit so that PKR records keep the original stored shape.
export const currencyField = code => code && code !== BASE_CURRENCY ? { currency: code } : {};
export const accountCurrency = (state, id) => currencyOf(state.accounts.find(a => a.id === id));
export function currenciesInUse(state) {
  const used = new Set([BASE_CURRENCY]);
  for (const list of [state.accounts, state.invoices, state.clients, state.employees, state.salarySlips]) {
    for (const record of list || []) used.add(currencyOf(record));
  }
  return CURRENCIES.filter(c => used.has(c));
}
export function validateCurrency(record) {
  if (!CURRENCIES.includes(currencyOf(record))) throw new Error('Choose a supported currency: ' + CURRENCIES.join(', ') + '.');
}
// Totals per currency. Amounts in different currencies are never added together.
export function totalsByCurrency(records, value, code = currencyOf) {
  const totals = {};
  for (const r of records) totals[code(r)] = (totals[code(r)] || 0) + value(r);
  return CURRENCIES.filter(c => c in totals).map(c => [c, totals[c]]);
}
// Amount an invoice receipt settles, in the invoice's own currency.
export const settledPaisa = t => t.invoicePaisa ?? t.amountPaisa;
// Amount a transfer adds to the destination account, in that account's currency.
export const receivedPaisa = t => t.toAmountPaisa ?? t.amountPaisa;
export function nextInvoiceNumber(invoices) {
  const highest = (invoices || []).reduce((max, i) => /^\d{1,9}$/.test(i.number) ? Math.max(max, Number(i.number)) : max, 230);
  return '0' + (highest + 1);
}
export function nextSlipNumber(slips, month) {
  const prefix = `MS-PAY-${month.replace('-', '')}-`;
  const highest = (slips || []).reduce((max, s) => {
    const n = s.slipNumber?.startsWith(prefix) ? Number(s.slipNumber.slice(prefix.length)) : 0;
    return Number.isSafeInteger(n) ? Math.max(max, n) : max;
  }, 0);
  return prefix + String(highest + 1).padStart(3, '0');
}
// "Net 30" means due in 30 days. Terms without a number of days use the standard 15.
export function termDays(terms) {
  const days = Number(/\bnet\s*(\d{1,3})\b/i.exec(terms || '')?.[1]);
  return days > 0 && days <= 365 ? days : 15;
}

export const DEFAULT_BANK_INFO = {
  bankName: 'United Bank Limited',
  accountTitle: 'AbdulQadir',
  accountNumber: '0891302212516',
  iban: 'PK98UNIL010900030221251',
  note: 'Please share a screenshot of the transaction or mention the Invoice Number (#0230) in the payment reference for quick verification.',
  terms: 'Payment is due by the date shown above. A late fee of 1.5% per month will be applied to all overdue balances.'
};

// Bank details printed on an invoice: its own, else the company's, else the built-in profile.
// Details are used as one set, so an account number is never paired with another bank's name.
export function invoiceBank(invoice, company) {
  const filled = b => b && ['bankName', 'accountTitle', 'accountNumber', 'iban'].some(k => b[k]?.trim());
  return filled(invoice?.bankInfo) ? invoice.bankInfo : filled(company?.bankInfo) ? company.bankInfo : DEFAULT_BANK_INFO;
}

/* ---------- Bank accounts shown to clients ---------- */
export const MAX_BANK_ACCOUNTS = 6; // firestore.rules allows the same number
export const BANK_FIELDS = ['bankName', 'accountTitle', 'accountNumber', 'iban'];
const bankFields = b => Object.fromEntries(BANK_FIELDS.map(k => [k, b?.[k] || '']));
// The first account is the default. Companies saved before several accounts were possible have only bankInfo.
export function companyBanks(company) {
  return company?.bankAccounts?.length ? company.bankAccounts : [bankFields(invoiceBank(null, company))];
}
// Details for a new invoice: the default account, unless only another one is in the invoice's currency.
export function bankForInvoice(company, currency = BASE_CURRENCY) {
  const banks = companyBanks(company), saved = company?.bankInfo || DEFAULT_BANK_INFO;
  const bank = banks.find(b => currencyOf(b) === currency) || banks[0];
  return { ...bankFields(bank), note: saved.note ?? DEFAULT_BANK_INFO.note, terms: saved.terms ?? DEFAULT_BANK_INFO.terms };
}
// Checks the two check digits every IBAN carries, which catches a missing or mistyped character.
export function validIban(iban) {
  const s = iban.replace(/\s/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s) || s.startsWith('PK') && s.length !== 24) return false;
  let rest = 0;
  for (const c of s.slice(4) + s.slice(0, 4)) for (const d of /\d/.test(c) ? c : String(c.charCodeAt(0) - 55)) rest = (rest * 10 + Number(d)) % 97;
  return rest === 1;
}
export function validateBankAccount(bank, others = []) {
  const b = Object.fromEntries(BANK_FIELDS.map(k => [k, String(bank[k] || '').trim()]));
  b.iban = b.iban.replace(/\s/g, '').toUpperCase();
  if (!b.bankName || b.bankName.length > 100) throw new Error('Enter the bank name.');
  if (!b.accountTitle || b.accountTitle.length > 100) throw new Error('Enter the account title.');
  if (!b.accountNumber && !b.iban) throw new Error('Enter an account number or an IBAN.');
  if (b.accountNumber.length > 50) throw new Error('The account number is too long.');
  if (b.iban && !validIban(b.iban)) throw new Error('This IBAN is not valid. Check it for a missing or wrong character.');
  if (others.some(o => b.iban && o.iban === b.iban || b.accountNumber && o.accountNumber === b.accountNumber && o.bankName.toLowerCase() === b.bankName.toLowerCase())) throw new Error('This bank account is already in the list.');
  validateCurrency(bank);
  return { ...b, ...currencyField(bank.currency) };
}
// Both saved forms: the list, and its first account as the default used by every invoice without its own details.
export function bankAccountsPatch(company, list) {
  if (!Array.isArray(list) || !list.length) throw new Error('Keep at least one bank account.');
  if (list.length > MAX_BANK_ACCOUNTS) throw new Error(`You can save up to ${MAX_BANK_ACCOUNTS} bank accounts.`);
  const { note, terms } = bankForInvoice(company);
  return { bankAccounts: list, bankInfo: { ...bankFields(list[0]), note, terms } };
}

export function formatInvoiceNote(noteTemplate, invoiceNumber) {
  const numStr = invoiceNumber ? `#${invoiceNumber}` : '#0230';
  if (!noteTemplate) return `Please share a screenshot of the transaction or mention the Invoice Number (${numStr}) in the payment reference for quick verification.`;
  if (/#([A-Za-z0-9_-]+)/.test(noteTemplate)) {
    return noteTemplate.replace(/#([A-Za-z0-9_-]+)/g, numStr);
  }
  if (noteTemplate.includes('Invoice Number')) {
    return noteTemplate.replace('Invoice Number', `Invoice Number (${numStr})`);
  }
  return `${noteTemplate} (${numStr})`;
}

export function toPaisa(value) {
  const s=String(value).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(s)) throw new Error('Enter a positive amount with at most two decimal places.');
  const [whole, fraction=''] = s.split('.');
  const n=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  if (!Number.isSafeInteger(n) || n<=0 || n>100000000000) throw new Error('Amount must be between 0.01 and 1 billion.');
  return n;
}
export const money = (paisa, compact=false) => new Intl.NumberFormat('en-PK',{maximumFractionDigits:compact?1:2,minimumFractionDigits:!compact&&(paisa||0)%100?2:0,...(compact?{notation:'compact'}:{})}).format((paisa||0)/100);
export const fullMoney = (paisa, currency=BASE_CURRENCY) => `${currency} ${money(paisa)}`;
export const activeTransactions = state => state.transactions.filter(t=>!state.reversals.some(r=>r.transactionId===t.id));
export function balances(state) {
  const map=Object.fromEntries(state.accounts.map(a=>[a.id,a.openingPaisa]));
  for(const t of activeTransactions(state)) {
    const sign=['expense','drawing','salary','transfer'].includes(t.kind)?-1:1;
    map[t.accountId]=(map[t.accountId]||0)+sign*t.amountPaisa;
    if(t.kind==='transfer') map[t.toAccountId]=(map[t.toAccountId]||0)+receivedPaisa(t);
  }
  return map;
}
export function inPeriod(t,period,reference=today()) {
  if(t.date>reference) return false;
  if(period==='all') return true;
  if(period==='month') return t.date.slice(0,7)===reference.slice(0,7);
  if(period==='year') return t.date.slice(0,4)===reference.slice(0,4);
  const end=new Date(reference+'T12:00:00Z'), start=new Date(end); start.setUTCDate(start.getUTCDate()-29);
  return t.date>=start.toISOString().slice(0,10);
}
export function summary(state,period='month',reference=today(),currency=BASE_CURRENCY) {
  const tx=activeTransactions(state).filter(t=>accountCurrency(state,t.accountId)===currency&&inPeriod(t,period,reference));
  const byAccount=balances(state);
  const sum=kinds=>tx.filter(t=>kinds.includes(t.kind)).reduce((a,t)=>a+t.amountPaisa,0);
  // Transfers to or from another currency change this currency's cash without being income or expense.
  const exchanged=activeTransactions(state).filter(t=>t.kind==='transfer'&&inPeriod(t,period,reference)&&accountCurrency(state,t.accountId)!==accountCurrency(state,t.toAccountId));
  const exchangeOut=exchanged.filter(t=>accountCurrency(state,t.accountId)===currency).reduce((a,t)=>a+t.amountPaisa,0);
  const exchangeIn=exchanged.filter(t=>accountCurrency(state,t.toAccountId)===currency).reduce((a,t)=>a+receivedPaisa(t),0);
  const income=sum(['income']),expenses=sum(['expense','salary']);
  return {income,expenses,exchangeIn,exchangeOut,surplus:income-expenses,funding:sum(['funding']),drawings:sum(['drawing']),balance:state.accounts.filter(a=>currencyOf(a)===currency).reduce((sum,a)=>sum+(byAccount[a.id]||0),0),receivables:state.invoices.filter(i=>currencyOf(i)===currency).reduce((a,i)=>a+i.amountPaisa-i.paidPaisa,0),transactions:tx.length};
}
export function validateDate(date) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date+'T12:00:00Z')) || new Date(date+'T12:00:00Z').toISOString().slice(0,10)!==date) throw new Error('Choose a valid date.');
}
export function validateAccount(a) {
  if(!a.name?.trim()||a.name.length>80) throw new Error('Enter an account name (1–80 characters).');
  if(!['Bank','Cash','Wallet'].includes(a.type)) throw new Error('Choose an account type.');
  if(!Number.isSafeInteger(a.openingPaisa)||a.openingPaisa<0||a.openingPaisa>100000000000) throw new Error('Enter a valid opening balance.');
  validateCurrency(a);
}
export function validateEmployee(p) {
  if(!p.name?.trim()||p.name.length>120||!p.role?.trim()||p.role.length>120) throw new Error('Enter a name and role (1–120 characters each).');
  if(!Number.isSafeInteger(p.salaryPaisa)||p.salaryPaisa<=0||p.salaryPaisa>100000000000) throw new Error('Enter a valid monthly salary.');
  validateCurrency(p);
}
export function validateTransaction(t,state) {
  if(!KINDS.includes(t.kind)) throw new Error('Choose a transaction type.');
  if(!Number.isSafeInteger(t.amountPaisa)||t.amountPaisa<=0||t.amountPaisa>100000000000) throw new Error('Enter a valid amount.');
  validateDate(t.date);
  if(t.date>today()) throw new Error('Transactions cannot be future-dated. Use an invoice for money due later.');
  if(!state.accounts.some(a=>a.id===t.accountId)) throw new Error('Choose an account.');
  if(t.kind==='transfer' && (!state.accounts.some(a=>a.id===t.toAccountId)||t.toAccountId===t.accountId)) throw new Error('Choose a different destination account.');
  if(!t.description?.trim()||t.description.length>180) throw new Error('Add a description of 1–180 characters.');
  if(!t.category?.trim()||t.category.length>80) throw new Error('Choose a category.');
  if((t.party||'').length>120) throw new Error('Name must be 120 characters or fewer.');
  if(t.kind==='salary'&&!state.employees.some(e=>e.id===t.employeeId)) throw new Error('Choose a team member for this salary.');
  if(t.kind==='salary') {
    const wanted=currencyOf(state.employees.find(e=>e.id===t.employeeId));
    if(accountCurrency(state,t.accountId)!==wanted) throw new Error(`This salary is in ${wanted}. Choose a ${wanted} account.`);
  }
  if(t.kind==='transfer'&&accountCurrency(state,t.accountId)!==accountCurrency(state,t.toAccountId)) {
    if(!Number.isSafeInteger(t.toAmountPaisa)||t.toAmountPaisa<=0||t.toAmountPaisa>100000000000) throw new Error(`Enter the amount received in ${accountCurrency(state,t.toAccountId)}.`);
  }
  else if(t.toAmountPaisa!==undefined) throw new Error('A received amount applies only to transfers between currencies.');
  if(t.invoiceId && (!state.invoices.some(i=>i.id===t.invoiceId)||t.kind!=='income')) throw new Error('Invalid invoice receipt.');
  return t;
}
export function formatWhatsAppNumber(phone) {
  if (!phone) return '';
  let cleaned = String(phone).replace(/[^0-9]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('00')) cleaned = cleaned.slice(2);
  if (cleaned.startsWith('03') && cleaned.length === 11) {
    cleaned = '92' + cleaned.slice(1);
  } else if (cleaned.startsWith('3') && cleaned.length === 10) {
    cleaned = '92' + cleaned;
  }
  return cleaned;
}

export function validateInvoice(i) {
  if(!i.client?.trim()||i.client.length>120||!i.title?.trim()||i.title.length>180) throw new Error('Add a client and invoice description.');
  if(!Number.isSafeInteger(i.amountPaisa)||i.amountPaisa<=0||i.amountPaisa>100000000000) throw new Error('Enter a valid invoice total.');
  if(i.discountPaisa !== undefined && (!Number.isSafeInteger(i.discountPaisa) || i.discountPaisa < 0)) throw new Error('Enter a valid discount amount.');
  validateCurrency(i);
  validateDate(i.issued); validateDate(i.due);
  if(i.due<i.issued) throw new Error('Due date cannot be before issue date.');
  return i;
}
export function validateClient(c) {
  if(!c.name?.trim()||c.name.length>120) throw new Error('Enter a client name (1–120 characters).');
  if(!['monthly','one-time'].includes(c.type)) throw new Error('Choose engagement type: Monthly Retainer or One-Time Project.');
  if(c.type==='monthly'){
    if(!Number.isSafeInteger(c.monthlyRatePaisa)||c.monthlyRatePaisa<=0||c.monthlyRatePaisa>100000000000) throw new Error('Enter a valid monthly fee.');
    if((c.monthlyDiscountPaisa||0)>=c.monthlyRatePaisa) throw new Error('The monthly discount must be less than the monthly fee.');
  }
  validateCurrency(c);
  return c;
}
export function invoiceStatus(i,reference=today()) { return i.paidPaisa===i.amountPaisa?'Paid':i.due<reference?'Overdue':i.paidPaisa>0?'Partial':'Unpaid'; }
export function cashflow(state,period='month',reference=today(),currency=BASE_CURRENCY) {
  const tx=activeTransactions(state).filter(t=>accountCurrency(state,t.accountId)===currency&&inPeriod(t,period,reference));
  const monthly=period==='year'||period==='all';
  const keys=monthly ? [...new Set([reference.slice(0,7),...tx.map(t=>t.date.slice(0,7))])].sort().slice(-12) : [];
  if(!monthly){const end=new Date(reference+'T12:00:00Z');let count=period==='month'?Number(reference.slice(8)):30;for(let n=count-1;n>=0;n--){const d=new Date(end);d.setUTCDate(d.getUTCDate()-n);keys.push(d.toISOString().slice(0,10));}}
  return keys.map(key=>({key,label:monthly?new Intl.DateTimeFormat('en',{month:'short'}).format(new Date(key+'-15T12:00:00Z')):key.slice(8),income:tx.filter(t=>t.kind==='income'&&t.date.startsWith(key)).reduce((a,t)=>a+t.amountPaisa,0),expense:tx.filter(t=>['expense','salary'].includes(t.kind)&&t.date.startsWith(key)).reduce((a,t)=>a+t.amountPaisa,0)}));
}
export function csv(rows) {
  return rows.map(row=>row.map(value=>{let s=String(value??'');if(/^[\s]*[=+\-@]/.test(s)&&! /^-?\d+(\.\d+)?$/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}).join(',')).join('\r\n');
}
export function expenseGroups(state,period,currency=BASE_CURRENCY) {
  const out={};for(const t of activeTransactions(state).filter(t=>['expense','salary'].includes(t.kind)&&accountCurrency(state,t.accountId)===currency&&inPeriod(t,period)))out[t.category]=(out[t.category]||0)+t.amountPaisa;
  return Object.entries(out).sort((a,b)=>b[1]-a[1]);
}

export function toPaisaOrZero(value) {
  if (value === undefined || value === null || value === '' || Number(value) === 0) return 0;
  return toPaisa(value);
}

export function formatMonthYear(monthStr) {
  if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) return monthStr || '';
  const [y, m] = monthStr.split('-');
  const d = new Date(Date.UTC(Number(y), Number(m) - 1, 1, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(d);
}

const SUBUNITS = { PKR: 'Paisa', USD: 'Cents', GBP: 'Pence', EUR: 'Cents', AED: 'Fils', SAR: 'Halalas' };
export function amountInWords(paisa, currency = BASE_CURRENCY) {
  const amount = Math.floor((paisa || 0) / 100), fraction = (paisa || 0) % 100;
  const unit = CURRENCY_WORDS[currency] || currency;
  if (amount === 0 && !fraction) return currency === BASE_CURRENCY ? 'Zero Rupees Only' : `Zero ${unit} Only`;
  if (amount < 0) return 'Negative Amount';

  const units = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertSection(num) {
    let str = '';
    if (num >= 100) {
      str += units[Math.floor(num / 100)] + ' Hundred ';
      num %= 100;
    }
    if (num >= 20) {
      str += tens[Math.floor(num / 10)] + (num % 10 !== 0 ? '-' + units[num % 10] : '') + ' ';
    } else if (num > 0) {
      str += units[num] + ' ';
    }
    return str.trim();
  }

  let remaining = amount;
  const parts = [];

  const billions = Math.floor(remaining / 1000000000);
  if (billions > 0) {
    parts.push(convertSection(billions) + ' Billion');
    remaining %= 1000000000;
  }

  const millions = Math.floor(remaining / 1000000);
  if (millions > 0) {
    parts.push(convertSection(millions) + ' Million');
    remaining %= 1000000;
  }

  const thousands = Math.floor(remaining / 1000);
  if (thousands > 0) {
    parts.push(convertSection(thousands) + ' Thousand');
    remaining %= 1000;
  }

  if (remaining > 0) {
    parts.push(convertSection(remaining));
  }

  const words = `${parts.join(' ').trim() || 'Zero'} ${unit}`;
  return fraction ? `${words} and ${convertSection(fraction)} ${SUBUNITS[currency] || 'Hundredths'} Only` : `${words} Only`;
}

export function validateSalarySlip(slip, state) {
  if (!slip.employeeId || !state.employees.some(e => e.id === slip.employeeId)) {
    throw new Error('Choose an existing team member.');
  }
  if (!slip.month || !/^\d{4}-\d{2}$/.test(slip.month)) {
    throw new Error('Select a valid pay period (YYYY-MM).');
  }
  if (slip.issueDate) validateDate(slip.issueDate);
  if (!Number.isSafeInteger(slip.basicPaisa) || slip.basicPaisa < 0) {
    throw new Error('Basic salary must be a non-negative amount.');
  }
  if (slip.netSalaryPaisa !== undefined && (!Number.isSafeInteger(slip.netSalaryPaisa) || slip.netSalaryPaisa <= 0)) {
    throw new Error('Net payable salary must be greater than 0.');
  }
  validateCurrency(slip);
  const salaryCurrency = currencyOf(state.employees.find(e => e.id === slip.employeeId));
  if (currencyOf(slip) !== salaryCurrency) throw new Error(`This team member is paid in ${salaryCurrency}.`);
  if (slip.deductFromAccount) {
    if (!slip.accountId || !state.accounts.some(a => a.id === slip.accountId)) {
      throw new Error('Choose an account to deduct this salary from.');
    }
    if (accountCurrency(state, slip.accountId) !== currencyOf(slip)) {
      throw new Error(`This salary slip is in ${currencyOf(slip)}. Choose a ${currencyOf(slip)} account.`);
    }
    if (!slip.netSalaryPaisa || slip.netSalaryPaisa <= 0) {
      throw new Error('Net payable salary must be greater than 0 to deduct from account.');
    }
    if (slip.issueDate && slip.issueDate > today()) {
      throw new Error('Transactions cannot be future-dated.');
    }
  }
  return slip;
}
