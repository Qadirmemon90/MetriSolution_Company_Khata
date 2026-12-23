// Invoice and salary slip documents. The same markup and styles are used on screen, in print, in PDF and in HTML files.
import {fullMoney,money,currencyOf,amountInWords,formatInvoiceNote,formatMonthYear,invoiceBank} from './domain.js';

export const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e=escapeHtml;
export const fullDate=date=>date?new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z')):'—';

// Documents are always dark text on white paper, in both app themes.
export const DOCUMENT_CSS=`
.doc{box-sizing:border-box;background:#fff;color:#17151f;font:13px/1.55 'Plus Jakarta Sans',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;padding:32px;font-variant-numeric:tabular-nums}
.doc *{box-sizing:border-box}
.doc h1{font-size:28px;line-height:1.15;margin:0;font-weight:800;letter-spacing:-.02em;color:#17151f}
.doc p{margin:0}
.doc table{width:100%;border-collapse:collapse;font-size:13px;background:#fff}
.doc th{background:#17151f;color:#fff;font-size:11px;font-weight:600;padding:9px 12px;text-align:left;white-space:nowrap}
.doc td{padding:10px 12px;border-bottom:1px solid #e8e6ee;color:#17151f;text-align:left;vertical-align:top}
.doc .num{text-align:right;white-space:nowrap}
.doc .soft{color:#6b6878}
.doc-top{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;margin-bottom:28px}
.doc-brand img{height:60px;width:auto;display:block;margin-bottom:10px}
.doc-brand strong{display:block;font-size:16px;font-weight:700}
.doc-brand span{font-size:11px;color:#6b6878}
.doc-meta{text-align:right}
.doc-meta .doc-number{font-size:15px;color:#6b6878;font-weight:600;margin-bottom:12px}
.doc-meta dl{display:grid;grid-template-columns:auto auto;gap:3px 14px;justify-content:end;margin:0;font-size:12px}
.doc-meta dt{color:#6b6878}
.doc-meta dd{margin:0;font-weight:600}
.doc-due{display:flex;width:fit-content;gap:14px;align-items:baseline;background:#f3eefd;color:#4b1fa8;border-radius:8px;padding:9px 14px;margin:12px 0 0 auto;font-size:12px}
.doc-due strong{font-size:16px;font-weight:800;white-space:nowrap}
.doc-party{margin-bottom:22px}
.doc-party small{display:block;font-size:11px;color:#6b6878}
.doc-party strong{font-size:16px}
.doc-totals{margin:16px 0 26px auto;width:300px;max-width:100%}
.doc-totals div{display:flex;justify-content:space-between;gap:16px;padding:5px 12px}
.doc-totals .grand{border-top:1px solid #17151f;margin-top:5px;padding-top:9px;font-size:15px;font-weight:800}
.doc-box{background:#f7f7f9;border:1px solid #e8e6ee;border-radius:8px;padding:14px 16px;margin-bottom:18px;break-inside:avoid}
.doc-box h2{font-size:12px;font-weight:700;margin:0 0 8px;color:#17151f;letter-spacing:0}
.doc-box dl{display:grid;grid-template-columns:auto 1fr;gap:3px 16px;margin:0;font-size:12px}
.doc-box dt{color:#6b6878}
.doc-box dd{margin:0;font-weight:600;overflow-wrap:anywhere}
.doc-fine{font-size:11px;color:#6b6878;line-height:1.6;margin-top:8px}
.doc-fine strong{color:#17151f}
.doc-facts{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 18px;margin:0 0 20px;padding:16px;background:#f7f7f9;border:1px solid #e8e6ee;border-radius:8px}
.doc-facts dt{font-size:11px;color:#6b6878}
.doc-facts dd{margin:0;font-weight:600;overflow-wrap:anywhere}
.doc-cols{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-bottom:20px;align-items:start}
.doc-cols tfoot td{font-weight:700;border-bottom:0;border-top:1px solid #17151f}
.doc-net{display:flex;justify-content:space-between;align-items:center;gap:20px;background:#f3eefd;border-radius:10px;padding:18px 20px;color:#4b1fa8;break-inside:avoid}
.doc-net strong{font-size:24px;font-weight:800;white-space:nowrap}
.doc-net p{font-size:12px;color:#3b3548}
.doc-sign{display:flex;justify-content:space-between;gap:40px;margin:64px 0 24px;break-inside:avoid}
.doc-sign div{flex:0 1 220px;border-top:1px solid #a09cb0;padding-top:8px;font-size:12px;font-weight:600}
.doc-sign span{display:block;font-weight:400;font-size:11px;color:#6b6878}
.doc-foot{border-top:1px solid #e8e6ee;padding-top:10px;font-size:10px;color:#6b6878;text-align:center}
`;

const list=pairs=>pairs.filter(([,v])=>v).map(([k,v])=>`<dt>${k}</dt><dd>${e(v)}</dd>`).join('');

export function invoiceMarkup(i,company,logo='./assets/metrisolution-mark.png'){
  const cur=currencyOf(i), bank=invoiceBank(i,company), discount=i.discountPaisa||0, gross=i.amountPaisa+discount;
  const items=i.items?.length?i.items:[{description:i.title,quantity:1,ratePaisa:gross,amountPaisa:gross}];
  return `<article class="doc">
    <div class="doc-top">
      <div class="doc-brand">
        <img src="${e(logo)}" alt="MetriSolution">
        <strong>${e(company.name)}</strong>
        <span>Innovating Your Digital Future</span>
      </div>
      <div class="doc-meta">
        <h1>INVOICE</h1>
        <div class="doc-number">#${e(i.number)}</div>
        <dl>
          <dt>Issue date</dt><dd>${fullDate(i.issued)}</dd>
          <dt>Due date</dt><dd>${fullDate(i.due)}</dd>
          <dt>Payment terms</dt><dd>${e(i.paymentTerms||'Net 15')}</dd>
        </dl>
        <div class="doc-due"><span>Balance due</span><strong>${fullMoney(Math.max(0,i.amountPaisa-(i.paidPaisa||0)),cur)}</strong></div>
      </div>
    </div>
    <div class="doc-party">
      <small>Bill to</small>
      <strong>${e(i.client)}</strong>
      ${[i.email,i.phone].filter(Boolean).map(v=>`<div class="soft">${e(v)}</div>`).join('')}
    </div>
    <table>
      <thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead>
      <tbody>${items.map(it=>`<tr>
        <td>${e(it.description)}</td>
        <td class="num">${it.quantity||1}</td>
        <td class="num">${fullMoney(it.ratePaisa||it.amountPaisa,cur)}</td>
        <td class="num">${fullMoney(it.amountPaisa,cur)}</td>
      </tr>`).join('')}</tbody>
    </table>
    <div class="doc-totals">
      <div><span class="soft">Subtotal</span><span>${fullMoney(i.subtotalPaisa||gross,cur)}</span></div>
      ${discount?`<div><span class="soft">Discount</span><span>−${fullMoney(discount,cur)}</span></div>`:''}
      <div class="grand"><span>Total</span><span>${fullMoney(i.amountPaisa,cur)}</span></div>
      <div><span class="soft">Amount paid</span><span>${fullMoney(i.paidPaisa||0,cur)}</span></div>
    </div>
    <div class="doc-box">
      <h2>Bank transfer details</h2>
      <dl>${list([['Bank',bank.bankName],['Account title',bank.accountTitle],['Account number',bank.accountNumber],['IBAN',bank.iban]])}</dl>
    </div>
    <p class="doc-fine"><strong>Note:</strong> ${e(formatInvoiceNote(bank.note,i.number))}</p>
    ${bank.terms?`<p class="doc-fine"><strong>Terms:</strong> ${e(bank.terms)}</p>`:''}
  </article>`;
}

export function slipMarkup(slip,company,logo='./assets/metrisolution-mark.png'){
  const cur=currencyOf(slip), period=slip.periodLabel||formatMonthYear(slip.month);
  const rows=pairs=>pairs.filter(([,v])=>v).map(([k,v])=>`<tr><td>${k}</td><td class="num">${money(v)}</td></tr>`).join('');
  const column=(title,body,total,amount)=>`<table>
    <thead><tr><th>${title}</th><th class="num">Amount (${cur})</th></tr></thead>
    <tbody>${body}</tbody>
    <tfoot><tr><td>${total}</td><td class="num">${money(amount)}</td></tr></tfoot>
  </table>`;
  const deductions=rows([['Income tax',slip.taxPaisa],['Advance or loan recovery',slip.advancePaisa],['Unpaid leave',slip.leavesPaisa],['Other deductions',slip.otherDeductionPaisa]]);
  return `<article class="doc">
    <div class="doc-top">
      <div class="doc-brand">
        <img src="${e(logo)}" alt="MetriSolution">
        <strong>${e(company.name)}</strong>
        <span>Innovating Your Digital Future</span>
      </div>
      <div class="doc-meta">
        <h1>SALARY SLIP</h1>
        <div class="doc-number">#${e(slip.slipNumber)}</div>
        <dl><dt>Pay period</dt><dd>${e(period)}</dd><dt>Issue date</dt><dd>${fullDate(slip.issueDate)}</dd></dl>
      </div>
    </div>
    <dl class="doc-facts">
      ${[['Employee',slip.employeeName],['Role',slip.role||'Team member'],['Payment method',slip.paymentMode||'Bank Transfer'],...(slip.accountName?[['Paid from',slip.accountName]]:[])].map(([k,v])=>`<div><dt>${k}</dt><dd>${e(v)}</dd></div>`).join('')}
    </dl>
    <div class="doc-cols">
      ${column('Earnings',`<tr><td>Basic salary</td><td class="num">${money(slip.basicPaisa)}</td></tr>`+rows([['Medical allowance',slip.medicalPaisa],['Conveyance allowance',slip.conveyancePaisa],['Performance bonus',slip.bonusPaisa],['Other allowances',slip.otherAllowancePaisa]]),'Gross earnings',slip.grossPaisa)}
      ${column('Deductions',deductions||'<tr><td class="soft">No deductions</td><td class="num">0</td></tr>','Total deductions',slip.totalDeductionsPaisa||0)}
    </div>
    <div class="doc-net">
      <div><span>Net salary</span><p>${e(amountInWords(slip.netSalaryPaisa,cur))}</p></div>
      <strong>${fullMoney(slip.netSalaryPaisa,cur)}</strong>
    </div>
    ${slip.notes?`<p class="doc-fine"><strong>Note:</strong> ${e(slip.notes)}</p>`:''}
    <div class="doc-sign">
      <div>Employee signature<span>${e(slip.employeeName)}</span></div>
      <div>Authorized signatory<span>${e(company.name)}</span></div>
    </div>
    <p class="doc-foot">Confidential. Computer-generated salary slip issued by ${e(company.name)}.</p>
  </article>`;
}

export const documentPage=(title,body)=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)}</title>
<style>@page{size:A4;margin:12mm}body{margin:0 auto;max-width:820px;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}@media print{.doc{padding:0}}${DOCUMENT_CSS}</style></head><body>${body}</body></html>`;

export const fileName=(...parts)=>parts.map(p=>String(p).trim().replace(/[^\p{L}\p{N}-]+/gu,'_').replace(/^_+|_+$/g,'')).filter(Boolean).join('_');
