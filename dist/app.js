import {DemoStore, emptyState, DEFAULT_SERVICES, DEFAULT_CLIENTS, monthlyInvoicesDue} from './data.js';
import {fullMoney,money,toPaisa,toPaisaOrZero,today,addDays,termDays,formatWhatsAppNumber,formatMonthYear,amountInWords,balances,summary,activeTransactions,inPeriod,cashflow,expenseGroups,csv,invoiceStatus,invoiceBank,companyBanks,bankForInvoice,validateBankAccount,validIban,BANK_FIELDS,MAX_BANK_ACCOUNTS,CATEGORIES,DEFAULT_BANK_INFO,CURRENCIES,currencyOf,currencyField,accountCurrency,currenciesInUse,totalsByCurrency,settledPaisa,receivedPaisa,nextInvoiceNumber,nextSlipNumber} from './domain.js';
import {invoiceMarkup,slipMarkup,documentPage,fileName,fullDate,escapeHtml as e,DOCUMENT_CSS} from './documents.js';
import {snapshot,animate,leave,revealTheme} from './motion.js';
import {smoothPath} from './chart.js';
import {firebaseConfig} from './firebase-config.js';

const $=s=>document.querySelector(s), app=$('#app');

const paths={
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  transactions:'<path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4"/>',
  wallet:'<path d="M20 7V5a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h14v11H6a3 3 0 0 1-3-3V6"/><path d="M20 11h-5v5h5M17 13.5h.01"/>',
  invoice:'<path d="M6 3h10l3 3v15l-3-2-3 2-3-2-3 2-2-2V4a1 1 0 0 1 1-1Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  team:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a5 5 0 0 1 10 0v3m4-18a3 3 0 0 1 0 6m0 5a5 5 0 0 1 4 5v2"/>',
  report:'<path d="M4 21h17M7 17V9m5 8V4m5 13v-6"/>',
  settings:'<path d="m9 3-1 3-3 1-2 4 2 2v4l4 2 2 2 4-2 3-1 2-4-2-2V8l-4-2-2-3Z"/><circle cx="12" cy="12" r="3"/>',
  layers:'<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  camera:'<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  code:'<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  whatsapp:'<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.05 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>',
  palette:'<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
  tool:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  megaphone:'<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  cart:'<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  mobile:'<rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  export:'<path d="M12 3v12m-4-4 4 4 4-4M5 16v5h14v-5"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  arrowup:'<path d="m7 17 10-10M7 7h10v10"/>',
  arrowdown:'<path d="M17 7 7 17M7 7v10h10"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  bank:'<path d="m3 8 9-5 9 5H3Zm2 12h14M7 10v7m5-7v7m5-7v7M3 22h18"/>',
  cash:'<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M5 9h.01M19 15h.01"/>',
  spark:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  print:'<path d="M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v7H6Z"/><path d="M17 11h.01"/>',
  link:'<path d="m10 14 4-4M9 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m0 10a4 4 0 0 0 6 0l5-5a4 4 0 0 0-6-6l-2 2"/>',
  logout:'<path d="M9 4H4v16h5M10 12h11m-4-4 4 4-4 4"/>',
  alert:'<circle cx="12" cy="12" r="9"/><path d="M12 8v5m0 3h.01"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  login:'<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
  eye:'<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff:'<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61M2 2l20 20"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7.5 8 5.5 8-5.5"/>',
  lock:'<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
  shield:'<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8 7.5 9.5 4.4-1.5 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m9 12 2.2 2.2L15.2 10"/>',
  user:'<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  repeat:'<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  trash:'<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  edit:'<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
  slip:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>'
};

const icon=name=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name]||paths.grid}</svg>`;
const PAGES={
  overview:['grid','Overview'],
  invoices:['invoice','Invoices'],
  clients:['user','Clients'],
  services:['layers','Services'],
  transactions:['transactions','Transactions'],
  accounts:['wallet','Accounts'],
  team:['team','Team & payroll'],
  reports:['report','Reports'],
  settings:['settings','Settings']
};
const PERIODS={month:'This month','30days':'Last 30 days',year:'This year',all:'All time'};
const kindNames={income:'Income',expense:'Expense',funding:'Owner funding',drawing:'Owner withdrawal',transfer:'Transfer',salary:'Salary'};
const accountIcons={Bank:'bank',Cash:'cash',Wallet:'wallet'};
const chartColors=['var(--chart-1)','var(--chart-2)','var(--chart-3)','var(--chart-4)','var(--chart-5)'];
const inNode=!!globalThis.process?.versions?.node;

function createWorkspaceStore(){
  const s=new DemoStore();
  s.mode='firebase';
  s.id='metrisolution';
  s.user={email:'owner@example.com',uid:'company-owner'};
  // In the browser this is only a placeholder until Firebase connects: no sample records, no writes.
  // (Node keeps the sample data for the automated screen tests.)
  if(!inNode){
    s.state=emptyState();
    s.role='viewer';
    s.pending=true;
  }
  return s;
}

let store=createWorkspaceStore(), state=store.state, unsubscribe, period='month', query='', kindFilter='all', accountFilter='all', showReversed=false, menuOpen=false, toastTimer, lastFocus, lastPage;
let viewCurrency='PKR', authTab='login', resetSent='', serviceFilter='all', clientFilter='all';

function safeStorage(key,value){
  try{
    if(value===undefined) return localStorage.getItem(key);
    localStorage.setItem(key,value);
  }catch{}
  return null;
}

const isDark=()=>document.body.classList.contains('theme-dark');
function applyTheme(dark){
  if(dark!==isDark()) document.body.classList.toggle('theme-dark');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#0f0e14':'#f7f7f9');
}
// Follow the device theme until the user picks one.
const savedTheme=safeStorage('metri.theme');
applyTheme(savedTheme?savedTheme==='dark':!!globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches);

const isAuthenticated=()=>safeStorage('metri.session')==='authenticated';
const canWrite=()=>['owner','accountant'].includes(store.role);

function getPage(){
  const hash=location.hash.slice(1);
  if(!isAuthenticated()||hash==='login') return 'login';
  return PAGES[hash]?hash:'overview';
}

function bindStore(next){
  unsubscribe?.();
  store=next;
  store.onError=err=>toast('Sync problem: '+friendlyError(err),true);
  unsubscribe=store.subscribe(s=>{
    state=s;
    render();
  });
}

function friendlyError(err){
  const codes={
    'auth/invalid-credential':'The email or password is incorrect.',
    'auth/user-not-found':'The email or password is incorrect.',
    'auth/wrong-password':'The email or password is incorrect.',
    'auth/user-disabled':'This account has been disabled. Contact your workspace owner.',
    'auth/too-many-requests':'Too many attempts. Wait a few minutes, then try again.',
    'auth/invalid-email':'Enter a valid email address.',
    'auth/weak-password':'Use a stronger password with at least 12 characters.',
    'auth/email-already-in-use':'This email already has an account. Sign in instead.',
    'auth/operation-not-allowed':'Email and password sign-in is not enabled for this Firebase project.',
    'permission-denied':'You do not have permission to do this. Check your workspace ID and role.',
    'unavailable':'The server could not be reached. Check your internet connection.',
    'auth/network-request-failed':'The server could not be reached. Check your internet connection.',
    'auth/unauthorized-domain':'This website address is not authorised in Firebase Authentication.'
  };
  return codes[err?.code]||err?.message||'Something went wrong. Please try again.';
}

function toast(message,error=false){
  clearTimeout(toastTimer);
  $('#toast-root').innerHTML=`<div class="toast ${error?'error':''}">${icon(error?'alert':'check')}<span>${e(message)}</span></div>`;
  toastTimer=setTimeout(()=>$('#toast-root').innerHTML='',error?7000:4500);
}

const shortDate=date=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',...(date.slice(0,4)===today().slice(0,4)?{}:{year:'numeric'}),timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
const longDate=()=>new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Karachi'}).format(new Date());
const accountName=id=>state.accounts.find(a=>a.id===id)?.name||'Account';
const accountLabel=a=>`${a.name} (${currencyOf(a)})`;
const initial=name=>name.split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase()||'MS';
const plural=(n,word)=>`${n} ${word}${n===1?'':'s'}`;
const isReversed=t=>state.reversals.some(r=>r.transactionId===t.id);
const invoiceDue=i=>i.amountPaisa-i.paidPaisa;
const currencyOptions=()=>CURRENCIES.map(c=>[c,c]);

function activeCurrency(){
  if(!currenciesInUse(state).includes(viewCurrency)) viewCurrency='PKR';
  return viewCurrency;
}
// One line per currency. Different currencies are never added together.
function totals(records,value,code){
  return (totalsByCurrency(records,value,code).map(([c,n])=>`<span>${fullMoney(n,c)}</span>`).join('')||`<span>${fullMoney(0)}</span>`);
}

const segment=(label,items)=>`<div class="segment" role="group" aria-label="${label}">${items.map(([active,attrs,text])=>`<button type="button" class="${active?'active':''}" ${attrs} aria-pressed="${active}">${text}</button>`).join('')}</div>`;
function filterBar(){
  const list=currenciesInUse(state), current=activeCurrency();
  return `<div class="filter-bar">
    ${segment('Period',Object.entries(PERIODS).map(([p,l])=>[period===p,`data-period="${p}"`,l]))}
    ${list.length>1?segment('Currency',list.map(c=>[current===c,`data-action="view-currency" data-currency="${c}"`,c])):''}
  </div>`;
}

const empty=(label,ico='transactions',action='')=>`<div class="empty"><span class="empty-icon">${icon(ico)}</span><p>${e(label)}</p>${action}</div>`;
const action=(name,label,ico,cls='')=>`<button type="button" class="btn ${cls}" data-action="${name}">${ico?icon(ico):''}${e(label)}</button>`;
const writeAction=(...args)=>canWrite()?action(...args):'';
const iconAction=(name,id,label,ico,cls='')=>`<button type="button" class="icon-button ${cls}" data-action="${name}" data-id="${e(id)}" aria-label="${e(label)}" title="${e(label)}">${icon(ico)}</button>`;
const stat=(label,value,note='')=>`<div class="stat"><span class="stat-label">${label}</span><div class="stat-value">${value}</div>${note?`<span class="stat-note">${note}</span>`:''}</div>`;
const intro=(title,subtitle,actions='')=>`<div class="page-intro"><div><h1>${e(title)}</h1><p>${e(subtitle)}</p></div>${actions.trim()?`<div class="intro-actions">${actions}</div>`:''}</div>`;
const cardHead=(title,subtitle='',side='')=>`<div class="card-head"><div><h2>${e(title)}</h2>${subtitle?`<p>${e(subtitle)}</p>`:''}</div>${side}</div>`;

function getSavedConfig(){
  try{ return JSON.parse(safeStorage('metri.firebase')||'null'); }catch{ return null; }
}

/* ---------- Render ---------- */
// Live updates redraw the page. Keep what the user is typing, their cursor and any opened sections.
function captureInputs(){
  const fields=[...app.querySelectorAll?.('input[id],textarea[id]')||[]].filter(x=>!['checkbox','radio'].includes(x.type)&&x.value!==x.defaultValue).map(x=>[x.id,x.value]);
  const open=[...app.querySelectorAll?.('details[id][open]')||[]].map(x=>x.id);
  const active=app.contains?.(document.activeElement)?document.activeElement:null;
  let caret=null;
  try{ caret=active?.selectionStart??null; }catch{}
  return {fields,open,focus:active?.id,caret};
}
function restoreInputs(kept){
  const find=id=>document.getElementById?.(id);
  for(const [id,value] of kept.fields){ const x=find(id); if(x) x.value=value; }
  for(const id of kept.open) find(id)?.setAttribute('open','');
  const x=kept.focus&&find(kept.focus);
  if(x){
    x.focus({preventScroll:true});
    try{ if(kept.caret!==null) x.setSelectionRange(kept.caret,kept.caret); }catch{}
  }
}

let lastView='';
function render(){
  const page=getPage(), entering=page!==lastPage, kept=entering?null:captureInputs(), before=inNode?null:snapshot(app);
  const view=[period,viewCurrency,kindFilter,accountFilter,showReversed,serviceFilter,clientFilter].join();
  const waiting=page!=='login'&&store.pending;
  document.title=`${page==='login'?'Sign in':PAGES[page][1]} · MetriSolution Khata`;
  const boot=app.querySelector?.('.boot');
  // index.html already shows the loading screen; replacing it would restart its animation.
  if(waiting){ if(!boot) app.innerHTML=`<div class="boot"><div class="boot-mark"><img src="./assets/metrisolution-mark-clear.png" alt=""><img src="./assets/metrisolution-mark-clear.png" alt=""></div><div class="boot-bar"></div><p role="status">Opening your workspace…</p></div>`; }
  else if(page==='login') renderLoginPage(entering);
  else renderShell(page);
  lastPage=waiting?null:page;
  if(boot&&!waiting) leave(boot);
  if(kept) restoreInputs(kept);
  // On a phone the filter row scrolls sideways; keep the selected tab visible.
  for(const s of app.querySelectorAll?.('.segment')||[]) s.scrollLeft=(s.querySelector('.active')?.offsetLeft||0)-24;
  if(!inNode) animate(app,before,{entering,changed:!entering&&view!==lastView});
  lastView=view;
}

/* ---------- Sign in ---------- */
function renderLoginPage(entering){
  const saved=getSavedConfig(), create=authTab==='create';
  if(isAuthenticated()&&!store.pending){
    app.innerHTML=`<main class="login"><section class="login-panel card login-connected">
      <img class="login-mark" src="./assets/metrisolution-mark-clear.png" alt="MetriSolution">
      <h1>${e(state.company.name)}</h1>
      <p class="muted">Signed in as ${e(store.user.email)} (${e(store.role)})</p>
      <a href="#overview" class="btn primary full">Open workspace</a>
      <button type="button" class="btn full" data-action="logout">${icon('logout')}Sign out</button>
    </section></main>`;
    return;
  }
  const reset=authTab==='reset', workspace=saved?.workspaceId||'metrisolution';
  const input=(label,name,type,ico,extra,value='',after='')=>`<div class="field"><label for="f-${name}">${label}</label><div class="input-icon">${icon(ico)}<input id="f-${name}" name="${name}" type="${type}" value="${e(value)}" ${extra}>${after}</div></div>`;
  const workspaceField=input('Workspace ID','workspaceId','text','wallet','required pattern="[a-zA-Z0-9_\\-]{3,100}" maxlength="100" autocapitalize="none" autocomplete="off" spellcheck="false"',create?'':workspace);
  const titles=reset?['Reset your password','We will email you a link to choose a new one.']:create?['Create your workspace','Set up a new company and its owner account.']:['Sign in to your company','Welcome back. Enter your account details.'];
  app.innerHTML=`<main class="login ${entering?'enter':''}">
    <div class="login-card">
      <section class="login-panel">
        <div class="login-brand"><img src="./assets/metrisolution-mark-clear.png" alt=""><div><strong>MetriSolution</strong><span>Company Khata</span></div></div>
        <h1>${titles[0]}</h1>
        <p class="muted">${titles[1]}</p>
        ${reset&&resetSent?`<div class="login-sent" role="status">${icon('mail')}<p>If <b>${e(resetSent)}</b> has an account, a reset link is on its way. Check the spam folder too.</p></div>`:`<form id="${reset?'reset-form':'standalone-login-form'}">
          ${create?workspaceField+input('Company name','companyName','text','user','required maxlength="100" autocomplete="organization" placeholder="Your company name"'):''}
          ${input('Email','email','email','mail','required maxlength="254" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="you@company.com"')}
          ${reset?'':input('Password','password','password','lock',`required autocomplete="${create?'new-password':'current-password'}" minlength="${create?12:6}" aria-describedby="caps-hint"`,'',`<button type="button" class="icon-button" data-action="toggle-password" aria-label="Show password">${icon('eye')}</button>`)}
          ${reset?'':'<p class="caps-hint" id="caps-hint" role="status" hidden>Caps Lock is on.</p>'}
          ${create?'<p class="help">Use at least 12 characters.</p>':''}
          ${create||reset?'':`<div class="login-row"><details id="login-workspace"><summary>Workspace: <b>${e(workspace)}</b></summary>${workspaceField}</details><button type="button" class="link" data-action="auth-tab-reset">Forgot password?</button></div>`}
          <div class="form-error" role="alert"></div>
          <button class="btn primary full large" type="submit">${reset?'Send reset link':create?'Create workspace':'Sign in'}</button>
        </form>`}
        <p class="login-switch">${reset?'':create?'Already have a workspace? ':'New company? '}<button type="button" class="link" data-action="${create||reset?'auth-tab-login':'auth-tab-create'}">${reset?'Back to sign in':create?'Sign in':'Create a workspace'}</button></p>
        <p class="login-secure">${icon('lock')}Encrypted connection. You are signed out when you close this tab.</p>
      </section>
      <aside class="login-aside" aria-hidden="true">
        <i class="glow one"></i><i class="glow two"></i><i class="glow three"></i>
        <img src="./assets/metrisolution-mark-clear.png" alt="">
        <p>Your business,<br>in balance.</p>
        <ul><li>${icon('wallet')}Accounts in six currencies</li><li>${icon('invoice')}Invoices and payroll</li><li>${icon('shield')}Access set by role</li></ul>
      </aside>
    </div>
  </main>`;
}

/* ---------- Shell ---------- */
function renderShell(page){
  const unpaid=state.invoices.filter(i=>invoiceDue(i)>0).length;
  const link=p=>`<a href="#${p}" class="${page===p?'active':''}" ${page===p?'aria-current="page"':''}>${icon(PAGES[p][0])}<span>${e(PAGES[p][1])}</span>${p==='invoices'&&unpaid?`<span class="nav-count" aria-label="${unpaid} unpaid">${unpaid}</span>`:''}</a>`;
  const tab=(p,label)=>`<a href="#${p}" class="${page===p?'active':''}" ${page===p?'aria-current="page"':''}>${icon(PAGES[p][0])}<span>${label||e(PAGES[p][1])}</span></a>`;
  app.innerHTML=`<div class="layout ${menuOpen?'menu-open':''}">
    <aside class="sidebar" id="sidebar" aria-label="Main navigation">
      <a class="brand" href="#overview"><img src="./assets/metrisolution-mark-clear.png" alt=""><div><strong>MetriSolution</strong><span>Company Khata</span></div></a>
      <nav class="nav">${['overview','transactions','accounts','invoices'].map(link).join('')}</nav>
      <nav class="nav">${['clients','services','team','reports'].map(link).join('')}</nav>
      <nav class="nav nav-end">${link('settings')}</nav>
      <div class="profile">
        <span class="avatar">${e(initial(store.user?.email||'MS'))}</span>
        <div><strong title="${e(state.company.name)}">${e(state.company.name)}</strong><span title="${e(store.user?.email)}">${e(store.user?.email)}</span></div>
        <button type="button" class="icon-button" data-action="logout" title="Sign out" aria-label="Sign out">${icon('logout')}</button>
      </div>
    </aside>
    <button type="button" class="scrim" data-action="menu" aria-label="Close navigation" tabindex="-1"></button>
    <div class="main">
      <header class="topbar">
        <button type="button" class="icon-button menu-toggle" data-action="menu" aria-label="Open navigation" aria-controls="sidebar" aria-expanded="${menuOpen}">${icon('menu')}</button>
        <a class="topbar-brand" href="#overview" aria-label="Overview"><img src="./assets/metrisolution-mark-clear.png" alt=""></a>
        <label class="search">${icon('search')}<input id="global-search" type="search" placeholder="Search transactions" aria-label="Search transactions" autocomplete="off"><kbd>Ctrl K</kbd></label>
        <div class="topbar-end">
          ${navigator.onLine?'':'<span class="badge warn">Offline</span>'}
          ${store.role==='viewer'?'<span class="badge">View only</span>':''}
          <button type="button" class="icon-button" data-action="theme" aria-label="Switch to ${isDark()?'light':'dark'} theme" title="Switch to ${isDark()?'light':'dark'} theme">${icon(isDark()?'sun':'moon')}</button>
        </div>
      </header>
      <main class="content">
        <p class="print-heading">${e(state.company.name)} · ${longDate()}</p>
        ${({overview,transactions:transactionsPage,accounts:accountsPage,invoices:invoicesPage,clients:clientsPage,services:servicesPage,team:teamPage,reports:reportsPage,settings:settingsPage})[page]()}
      </main>
    </div>
    <nav class="tabbar" aria-label="Quick navigation">
      ${tab('overview')}${tab('transactions','Ledger')}
      ${canWrite()?`<button type="button" class="tabbar-add" data-action="add-transaction" aria-label="Add transaction">${icon('plus')}</button>`:''}
      ${tab('invoices')}
      <button type="button" data-action="menu" aria-label="More pages">${icon('menu')}<span>More</span></button>
    </nav>
  </div>`;
}

function setMenu(open){
  menuOpen=open;
  $('.layout')?.classList.toggle('menu-open',open);
  $('.menu-toggle')?.setAttribute('aria-expanded',open);
  if(open) $('.sidebar a')?.focus();
}

/* ---------- Overview ---------- */
function overview(){
  const cur=activeCurrency(), s=summary(state,period,today(),cur), several=currenciesInUse(state).length>1;
  const open=state.invoices.filter(i=>currencyOf(i)===cur&&invoiceDue(i)>0), overdue=open.filter(i=>invoiceStatus(i)==='Overdue').length;
  const metric=(label,value,note,cls='')=>`<section class="card metric ${cls}"><span class="stat-label">${label}</span><div class="metric-value"><span>${cur}</span> ${money(value)}</div><span class="stat-note">${note}</span></section>`;
  return `${intro('Overview',longDate(),`${action('export','Export','export')}${writeAction('add-transaction','Add transaction','plus','primary')}`)}
  ${filterBar()}
  <div class="metrics">
    ${metric('Available balance',s.balance,`${plural(state.accounts.filter(a=>currencyOf(a)===cur).length,`${several?cur+' ':''}account`)}, today`,'lead')}
    ${metric('Income',s.income,PERIODS[period])}
    ${metric('Expenses',s.expenses,`${PERIODS[period]}, salaries included`)}
    ${metric('Unpaid invoices',s.receivables,open.length?`${plural(open.length,'invoice')}${overdue?`, <b class="negative">${overdue} overdue</b>`:''}`:'Nothing outstanding')}
  </div>
  <div class="split wide-left">${cashflowCard()}${expenseCard()}</div>
  <div class="split wide-left">
    <section class="card">
      ${cardHead('Recent transactions','','<a class="link" href="#transactions">View all</a>')}
      ${state.transactions.length?transactionTable(activeTransactions(state).sort(sortTx).slice(0,6),false):empty('No transactions yet.','transactions',writeAction('add-transaction','Add transaction','plus'))}
    </section>
    ${accountsCompact()}
  </div>`;
}

function cashflowCard(){
  const cur=activeCurrency(), s=summary(state,period,today(),cur), rows=cashflow(state,period,today(),cur);
  let a=0,b=0;
  const points=rows.map(r=>({key:r.key,label:r.label,income:(a+=r.income),expense:(b+=r.expense)}));
  const top0=Math.max(a,b,10000)*1.02, unit=10**Math.floor(Math.log10(top0)), max=4*unit*[.25,.5,.75,1,1.5,2,2.5].find(n=>4*n*unit>=top0);
  // A phone gets a narrower drawing, so its text is not scaled down until it cannot be read.
  const W=globalThis.innerWidth<700?340:640, H=220, left=48, right=12, top=12, bottom=26, pw=W-left-right, ph=H-top-bottom;
  const x=i=>left+(points.length<2?pw:i*pw/(points.length-1)), y=v=>top+ph-v/max*ph;
  const line=key=>smoothPath(points.map((p,i)=>[x(i),y(p[key])])), end=points.at(-1), ends=`L${x(points.length-1)},${top+ph}L${x(0)},${top+ph}Z`;
  const title=key=>new Intl.DateTimeFormat('en-GB',key.length>7?{day:'numeric',month:'long',year:'numeric'}:{month:'long',year:'numeric'}).format(new Date(`${key.length>7?key:key+'-15'}T12:00:00Z`));
  const details={width:W,points:points.map((p,i)=>({title:title(p.key),x:+x(i).toFixed(1),y:[+y(p.income).toFixed(1),+y(p.expense).toFixed(1)],values:[p.income,p.expense,p.income-p.expense].map(v=>fullMoney(v,cur))}))};
  const step=Math.max(1,Math.ceil(points.length/7));
  return `<section class="card">
    ${cardHead('Cash flow','Running total of income and expenses','<div class="legend"><span><i class="dot income"></i>Income</span><span><i class="dot expense"></i>Expenses</span></div>')}
    <div class="stat-row">
      ${stat('Income',fullMoney(s.income,cur))}${stat('Expenses',fullMoney(s.expenses,cur))}
      ${stat('Surplus',`<span class="${s.surplus<0?'negative':'positive'}">${fullMoney(s.surplus,cur)}</span>`)}
    </div>
    <div class="chart-box" tabindex="0" role="group" aria-label="Cash flow chart. Use the left and right arrow keys to read each date." data-chart="${e(JSON.stringify(details))}">
    <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Income ${fullMoney(a,cur)}, expenses ${fullMoney(b,cur)}, ${PERIODS[period]}">
      <defs>${['income','expense'].map(k=>`<linearGradient id="fill-${k}" x1="0" y1="0" x2="0" y2="1"><stop class="fill-${k}" offset="0"/><stop class="fill-${k} end" offset="1"/></linearGradient>`).join('')}</defs>
      ${[0,.25,.5,.75,1].map(f=>`<line class="chart-grid" x1="${left}" x2="${W-right}" y1="${y(max*f)}" y2="${y(max*f)}"/><text class="chart-text" x="${left-8}" y="${y(max*f)+3.5}" text-anchor="end">${money(Math.round(max*f),true)}</text>`).join('')}
      ${['income','expense'].map(k=>`<path class="chart-area ${k}" fill="url(#fill-${k})" d="${line(k)}${ends}"/>`).join('')}
      <line class="chart-cursor" y1="${top}" y2="${top+ph}"/>
      ${['income','expense'].map(k=>`<path class="chart-line ${k}" d="${line(k)}"/>`).join('')}
      ${['income','expense'].map(k=>`<circle class="chart-halo ${k}" cx="${x(points.length-1)}" cy="${y(end[k])}" r="4.5"/><circle class="chart-dot ${k}" cx="${x(points.length-1)}" cy="${y(end[k])}" r="4.5"/>`).join('')}
      <circle class="chart-mark income" r="5"/><circle class="chart-mark expense" r="5"/>
      ${points.map((p,i)=>i%step===0||i===points.length-1&&i%step>step/2?`<text class="chart-text" text-anchor="middle" x="${x(i)}" y="${H-6}">${p.label}</text>`:'').join('')}
    </svg>
    <div class="chart-tip" role="status"><strong></strong><span><i class="key income"></i>Income<b></b></span><span><i class="key expense"></i>Expenses<b></b></span><span class="total"><i class="key"></i>Surplus<b></b></span></div>
    </div>
    <p class="card-note">Owner funding, withdrawals and transfers are not included.${period==='all'?' Showing the last 12 active months.':''}</p>
  </section>`;
}

function expenseCard(){
  const cur=activeCurrency(), groups=expenseGroups(state,period,cur), total=groups.reduce((n,[,v])=>n+v,0);
  const shown=groups.slice(0,groups.length>5?4:5);
  if(groups.length>5) shown.push([`Other (${groups.length-4})`,groups.slice(4).reduce((n,[,v])=>n+v,0)]);
  return `<section class="card">
    ${cardHead('Expenses by category')}
    ${shown.length?`<div class="stat-row">${stat('Total spent',fullMoney(total,cur))}</div>
    <ul class="bars">${shown.map(([label,v],i)=>{
      const pct=v/total*100;
      return `<li><div><span>${e(label)}</span><strong>${fullMoney(v,cur)}</strong></div><div class="bar"><span style="width:${pct.toFixed(1)}%;background:${chartColors[i]}"></span></div><small>${pct<1?'<1':Math.round(pct)}%</small></li>`;
    }).join('')}</ul>`:empty('No expenses in this period.','report')}
  </section>`;
}

function accountsCompact(){
  const b=balances(state);
  return `<section class="card">
    ${cardHead('Accounts','','<a class="link" href="#accounts">Manage</a>')}
    ${state.accounts.length?`<ul class="account-list">${state.accounts.slice(0,5).map(a=>`<li>
      <span class="tile ${a.type.toLowerCase()}">${icon(accountIcons[a.type])}</span>
      <div><strong>${e(a.name)}</strong><span>${a.type==='Wallet'?'Digital wallet':e(a.type)}</span></div>
      <b class="${b[a.id]<0?'negative':''}">${fullMoney(b[a.id],currencyOf(a))}</b>
    </li>`).join('')}</ul>
    ${currenciesInUse(state).length>1?`<div class="card-foot"><span>Total by currency</span><div class="totals">${totals(state.accounts,a=>b[a.id])}</div></div>`:''}`
    :empty('Add your first bank or cash account.','wallet',writeAction('add-account','Add account','plus'))}
  </section>`;
}

/* ---------- Transactions ---------- */
const sortTx=(a,b)=>b.date.localeCompare(a.date)||(b.createdAt||'').localeCompare(a.createdAt||'')||b.id.localeCompare(a.id);

function transactionRows(rows,detail=true){
  return rows.map(t=>{
    const reversed=isReversed(t), isIn=['income','funding'].includes(t.kind), neutral=t.kind==='transfer';
    return `<tr class="${reversed?'reversed':''}">
      <td class="lead-cell"><div class="cell-main"><span class="tile ${neutral?'':isIn?'in':'out'}">${icon(neutral?'transactions':isIn?'arrowdown':'arrowup')}</span><div>
        ${detail?`<button type="button" class="row-link" data-action="view-transaction" data-id="${e(t.id)}">${e(t.description)}</button>`:`<strong>${e(t.description)}</strong>`}
        <small>${e(t.party||t.category)}</small></div></div></td>
      <td data-label="Date" class="nowrap">${shortDate(t.date)}</td>
      ${detail?`<td data-label="Account">${e(accountName(t.accountId))}${neutral?` → ${e(accountName(t.toAccountId))}`:''}</td>`:''}
      <td data-label="Type"><span class="badge ${reversed?'':t.kind}">${reversed?'Reversed':kindNames[t.kind]}</span></td>
      <td data-label="Amount" class="num ${neutral||reversed?'':isIn?'positive':''}">${neutral?'':isIn?'+':'−'}${fullMoney(t.amountPaisa,accountCurrency(state,t.accountId))}${t.toAmountPaisa?`<small>${fullMoney(t.toAmountPaisa,accountCurrency(state,t.toAccountId))} received</small>`:''}</td>
    </tr>`;
  }).join('');
}
const transactionTable=(rows,detail=true)=>`<div class="table-wrap"><table class="cards">
  <thead><tr><th>Description</th><th>Date</th>${detail?'<th>Account</th>':''}<th>Type</th><th class="num">Amount</th></tr></thead>
  <tbody ${detail?'id="tx-body"':''}>${transactionRows(rows,detail)}</tbody></table></div>`;

function filteredTx(){
  const q=query.trim().toLowerCase();
  return state.transactions.filter(t=>
    (showReversed||!isReversed(t))&&inPeriod(t,period)&&
    (kindFilter==='all'||t.kind===kindFilter)&&
    (accountFilter==='all'||t.accountId===accountFilter||t.toAccountId===accountFilter)&&
    (!q||[t.description,t.party,t.category,accountName(t.accountId),t.toAccountId&&accountName(t.toAccountId),t.date,String(t.amountPaisa/100)].some(v=>String(v||'').toLowerCase().includes(q)))
  ).sort(sortTx);
}

function transactionsPage(){
  const rows=filteredTx();
  return `${intro('Transactions','Every payment in and out of your accounts.',`${action('export-ledger','Export CSV','export')}${writeAction('add-transaction','Add transaction','plus','primary')}`)}
  <div class="filter-bar">
    ${segment('Period',Object.entries(PERIODS).map(([p,l])=>[period===p,`data-period="${p}"`,l]))}
  </div>
  <div class="toolbar">
    <input id="tx-search" type="search" aria-label="Search this list" placeholder="Search description, person, category or amount" value="${e(query)}">
    <select id="kind-filter" aria-label="Transaction type"><option value="all">All types</option>${Object.entries(kindNames).map(([v,l])=>`<option value="${v}" ${kindFilter===v?'selected':''}>${l}</option>`).join('')}</select>
    <select id="account-filter" aria-label="Account"><option value="all">All accounts</option>${state.accounts.map(a=>`<option value="${e(a.id)}" ${accountFilter===a.id?'selected':''}>${e(accountLabel(a))}</option>`).join('')}</select>
    <label class="check"><input type="checkbox" id="show-reversed" ${showReversed?'checked':''}>Show reversed</label>
  </div>
  <section class="card">
    ${transactionTable(rows)}
    <div id="tx-empty">${rows.length?'':empty('No transactions match these filters.')}</div>
    <div class="card-foot"><span id="tx-count">${rows.length} ${rows.length===1?'entry':'entries'}</span></div>
  </section>`;
}

function updateTxSearch(){
  const rows=filteredTx();
  $('#tx-body').innerHTML=transactionRows(rows);
  $('#tx-count').textContent=`${rows.length} ${rows.length===1?'entry':'entries'}`;
  $('#tx-empty').innerHTML=rows.length?'':empty('No transactions match these filters.');
}

/* ---------- Accounts ---------- */
function accountsPage(){
  const b=balances(state);
  return `${intro('Accounts','Bank, cash and digital wallet balances.',`${state.accounts.length>1?writeAction('transfer','Transfer money','transactions'):''}${writeAction('add-account','Add account','plus','primary')}`)}
  ${state.accounts.length?`<div class="grid">${state.accounts.map(a=>`<section class="card account-card">
      <div class="account-top"><span class="tile ${a.type.toLowerCase()}">${icon(accountIcons[a.type])}</span><span class="badge">${currencyOf(a)}</span></div>
      <h2>${e(a.name)}</h2>
      <div class="big-number ${b[a.id]<0?'negative':''}">${fullMoney(b[a.id],currencyOf(a))}</div>
      <dl class="pairs"><div><dt>Opening balance</dt><dd>${fullMoney(a.openingPaisa,currencyOf(a))}</dd></div><div><dt>Change since opening</dt><dd>${fullMoney(b[a.id]-a.openingPaisa,currencyOf(a))}</dd></div></dl>
    </section>`).join('')}</div>
    <p class="note">Balances are worked out from your transactions. Opening balances cannot be edited later; record a transaction to correct one.</p>`
  :`<section class="card">${empty('Add your first account with its opening balance.','wallet',writeAction('add-account','Add account','plus','primary'))}</section>`}`;
}

/* ---------- Invoices ---------- */
function getInvoiceWhatsAppUrl(i){
  const name=i.client?.trim().toLowerCase();
  const phone=i.phone||(state.clients||[]).find(c=>c.id===i.clientId)?.phone||(state.clients||[]).find(c=>c.name?.trim().toLowerCase()===name)?.phone;
  const cur=currencyOf(i), due=Math.max(0,invoiceDue(i)), bank=invoiceBank(i,state.company);
  const text=[
    `*Invoice #${i.number}* from ${state.company.name}`,'',
    `Dear ${i.client},`,
    'Please find your invoice summary below.','',
    `Issue date: ${fullDate(i.issued)}`,
    `Due date: ${fullDate(i.due)}`,
    `Total: ${fullMoney(i.amountPaisa,cur)}`,
    ...(due&&i.paidPaisa?[`Paid: ${fullMoney(i.paidPaisa,cur)}`]:[]),
    due?`*Balance due: ${fullMoney(due,cur)}*`:'*Status: Paid in full*',
    ...(due?['','*Bank transfer details*',...[['Bank',bank.bankName],['Account title',bank.accountTitle],['Account number',bank.accountNumber],['IBAN',bank.iban]].filter(([,v])=>v).map(([k,v])=>`${k}: ${v}`),'','Please share the payment confirmation once transferred.']:[]),
    '','Thank you.'
  ].join('\n');
  return `https://wa.me/${formatWhatsAppNumber(phone)}?text=${encodeURIComponent(text)}`;
}
const whatsappLink=(url,label)=>`<a class="icon-button whatsapp" href="${e(url)}" target="_blank" rel="noopener" aria-label="${e(label)}" title="${e(label)}">${icon('whatsapp')}</a>`;

function invoicesPage(){
  const rows=[...state.invoices].sort((a,b)=>b.issued.localeCompare(a.issued)||String(b.number).localeCompare(String(a.number),'en',{numeric:true}));
  return `${intro('Invoices','Bill clients and track what they owe.',`${writeAction('run-monthly-invoicing','Generate monthly invoices','repeat')}${writeAction('create-invoice','New invoice','plus','primary')}`)}
  <div class="card stat-strip">
    ${stat('Invoiced',totals(rows,i=>i.amountPaisa))}${stat('Received',totals(rows,i=>i.paidPaisa))}${stat('Outstanding',totals(rows,invoiceDue))}
  </div>
  <section class="card">
    ${rows.length?`<div class="table-wrap"><table class="cards">
      <thead><tr><th>Invoice</th><th>Due</th><th>Status</th><th class="num">Total</th><th class="num">Balance due</th><th><span class="sr-only">Actions</span></th></tr></thead>
      <tbody>${rows.map(i=>`<tr>
        <td class="lead-cell"><button type="button" class="row-link" data-action="view-invoice" data-id="${e(i.id)}">#${e(i.number)}</button><small>${e(i.client)}${i.isMonthlyRecurring?', monthly retainer':''}</small></td>
        <td data-label="Due" class="nowrap">${shortDate(i.due)}</td>
        <td data-label="Status"><span class="badge ${invoiceStatus(i)}">${invoiceStatus(i)}</span></td>
        <td data-label="Total" class="num">${fullMoney(i.amountPaisa,currencyOf(i))}</td>
        <td data-label="Balance due" class="num">${fullMoney(invoiceDue(i),currencyOf(i))}</td>
        <td class="row-actions"><div>
          ${invoiceDue(i)>0&&canWrite()?`<button type="button" class="btn small" data-action="pay-invoice" data-id="${e(i.id)}">Record payment</button>`:''}
          ${whatsappLink(getInvoiceWhatsAppUrl(i),`Send invoice ${i.number} on WhatsApp`)}
          ${canWrite()?iconAction('edit-invoice',i.id,`Edit invoice ${i.number}`,'edit')+iconAction('delete-invoice',i.id,`Delete invoice ${i.number}`,'trash','danger'):''}
        </div></td>
      </tr>`).join('')}</tbody></table></div>`:empty('No invoices yet.','invoice',writeAction('create-invoice','New invoice','plus'))}
  </section>`;
}

/* ---------- Clients ---------- */
function clientsPage(){
  const all=state.clients||[], monthly=all.filter(c=>c.type==='monthly'), active=monthly.filter(c=>c.status==='active');
  const shown=clientFilter==='all'?all:all.filter(c=>c.type===clientFilter);
  return `${intro('Clients','Contacts, retainers and billing details.',`${writeAction('run-monthly-invoicing','Generate monthly invoices','repeat')}${writeAction('add-client','Add client','plus','primary')}`)}
  <div class="card stat-strip">
    ${stat('Monthly retainers, after discount',totals(active,c=>(c.monthlyRatePaisa||0)-(c.monthlyDiscountPaisa||0)))}${stat('Active retainers',active.length)}${stat('All clients',all.length)}
  </div>
  <div class="filter-bar">${segment('Client type',[['all','All',all.length],['monthly','Monthly',monthly.length],['one-time','One-time',all.length-monthly.length]].map(([v,l,n])=>[clientFilter===v,`data-action="filter-clients" data-filter="${v}"`,`${l} <span class="count">${n}</span>`]))}</div>
  <section class="card">
    ${shown.length?`<div class="table-wrap"><table class="cards">
      <thead><tr><th>Client</th><th>Contact</th><th>Service</th><th>Status</th><th class="num">Monthly fee</th><th><span class="sr-only">Actions</span></th></tr></thead>
      <tbody>${shown.map(c=>{
        const phone=formatWhatsAppNumber(c.phone), count=state.invoices.filter(i=>i.clientId===c.id||i.client?.trim().toLowerCase()===c.name.trim().toLowerCase()).length;
        return `<tr>
          <td class="lead-cell"><strong>${e(c.name)}</strong><small>${[c.city&&e(c.city),plural(count,'invoice')].filter(Boolean).join(' · ')}</small></td>
          <td data-label="Contact"><div>${e(c.contactPerson||c.email||c.phone||'—')}${c.contactPerson&&(c.email||c.phone)?`<small>${e(c.email||c.phone)}</small>`:''}</div></td>
          <td data-label="Service">${e(c.serviceName||(c.type==='monthly'?'Monthly retainer':'Project'))}</td>
          <td data-label="Status"><span class="badge ${c.status==='active'?'Paid':''}">${c.status==='active'?'Active':'Paused'}</span></td>
          <td data-label="Monthly fee" class="num"><div>${c.type==='monthly'?`${fullMoney(c.monthlyRatePaisa,currencyOf(c))}${c.monthlyDiscountPaisa?`<small>−${fullMoney(c.monthlyDiscountPaisa,currencyOf(c))} discount</small>`:''}`:'<span class="muted">Per project</span>'}</div></td>
          <td class="row-actions"><div>
            ${canWrite()?`<button type="button" class="btn small" data-action="create-client-invoice" data-id="${e(c.id)}">New invoice</button>`:''}
            ${phone?whatsappLink(`https://wa.me/${phone}`,`Message ${c.name} on WhatsApp`):''}
            ${canWrite()?iconAction('edit-client',c.id,`Edit ${c.name}`,'edit')+iconAction('delete-client',c.id,`Delete ${c.name}`,'trash','danger'):''}
          </div></td>
        </tr>`;
      }).join('')}</tbody></table></div>`
    :all.length?empty('No clients of this type.','user'):empty('No clients yet. Add one, or import the starter list.','user',canWrite()?`<div class="button-row">${action('import-clients','Import starter list','download')}${action('add-client','Add client','plus','primary')}</div>`:'')}
  </section>`;
}

/* ---------- Services ---------- */
function servicesPage(){
  const services=state.services||DEFAULT_SERVICES, categories=[...new Set(services.map(s=>s.category))];
  if(serviceFilter!=='all'&&!categories.includes(serviceFilter)) serviceFilter='all';
  const shown=serviceFilter==='all'?services:services.filter(s=>s.category===serviceFilter);
  return `${intro('Services','Your service catalogue and package prices.',`${writeAction('add-service','Add service','plus')}${writeAction('create-invoice','New invoice','invoice','primary')}`)}
  <div class="filter-bar">${segment('Category',[['all','All'],...categories.map(c=>[c,e(c)])].map(([v,l])=>[serviceFilter===v,`data-action="filter-service" data-category="${e(v)}"`,l]))}</div>
  <div class="grid services">${shown.map(s=>`<section class="card service">
    <div class="service-head"><span class="tile">${icon(s.icon||'layers')}</span><div><h2>${e(s.name)}</h2><span class="muted small">${e(s.category)}</span></div></div>
    <p class="muted">${e(s.description)}</p>
    ${s.features?.length?`<p class="features">${s.features.map(e).join(' · ')}</p>`:''}
    <ul class="packages">${(s.packages||[]).map(p=>`<li>
      <div><strong>${e(p.name)}</strong><span>${e(p.description)}</span></div>
      <div class="package-end"><b>${fullMoney(p.pricePaisa,currencyOf(p))}</b><small>${p.billing==='Monthly'?'per month':'one-time'}</small>
      ${canWrite()?`<button type="button" class="link" data-action="invoice-with-package" data-desc="${e(s.name+' · '+p.name)}" data-rate="${p.pricePaisa/100}" data-currency="${currencyOf(p)}">Invoice</button>`:''}</div>
    </li>`).join('')}</ul>
  </section>`).join('')}</div>`;
}

/* ---------- Team and payroll ---------- */
function teamPage(){
  const paidNow=activeTransactions(state).filter(t=>t.kind==='salary'&&inPeriod(t,'month'));
  const slips=[...(state.salarySlips||[])].sort((a,b)=>(b.issueDate||'').localeCompare(a.issueDate||'')||(b.createdAt||'').localeCompare(a.createdAt||''));
  return `${intro('Team & payroll','Salaries paid this month, and salary slips.',`${writeAction('add-employee','Add team member','plus')}${writeAction('create-salary-slip','New salary slip','slip','primary')}`)}
  ${state.employees.length?`<div class="grid">${state.employees.map(p=>{
    const cur=currencyOf(p), paid=paidNow.filter(t=>t.employeeId===p.id).reduce((n,t)=>n+t.amountPaisa,0), due=Math.max(0,p.salaryPaisa-paid);
    return `<section class="card person">
      <div class="person-head"><span class="avatar">${e(initial(p.name))}</span><div><h2>${e(p.name)}</h2><span class="muted small">${e(p.role)}</span></div>${due?'':`<span class="badge Paid">Paid</span>`}</div>
      <div class="bar" role="img" aria-label="${fullMoney(paid,cur)} of ${fullMoney(p.salaryPaisa,cur)} paid"><span style="width:${p.salaryPaisa?Math.min(100,paid/p.salaryPaisa*100).toFixed(1):0}%"></span></div>
      <dl class="pairs"><div><dt>Monthly salary</dt><dd>${fullMoney(p.salaryPaisa,cur)}</dd></div><div><dt>Paid this month</dt><dd>${fullMoney(paid,cur)}</dd></div><div><dt>Remaining</dt><dd>${fullMoney(due,cur)}</dd></div></dl>
      ${canWrite()?`<div class="button-row">${due?`<button type="button" class="btn" data-action="pay-salary" data-id="${e(p.id)}">Pay salary</button>`:''}<button type="button" class="btn" data-action="create-salary-slip" data-id="${e(p.id)}">Salary slip</button></div>`:''}
    </section>`;
  }).join('')}</div>`:`<section class="card">${empty('Add your team to track salaries.','team',writeAction('add-employee','Add team member','plus','primary'))}</section>`}
  <section class="card">
    ${cardHead('Salary slips')}
    ${slips.length?`<div class="table-wrap"><table class="cards">
      <thead><tr><th>Slip</th><th>Pay period</th><th>Issued</th><th>Recorded in ledger</th><th class="num">Net salary</th><th><span class="sr-only">Actions</span></th></tr></thead>
      <tbody>${slips.map(s=>`<tr>
        <td class="lead-cell"><button type="button" class="row-link" data-action="view-salary-slip" data-id="${e(s.id)}">${e(s.employeeName)}</button><small>#${e(s.slipNumber)}</small></td>
        <td data-label="Pay period">${e(s.periodLabel||formatMonthYear(s.month))}</td>
        <td data-label="Issued" class="nowrap">${shortDate(s.issueDate)}</td>
        <td data-label="Ledger">${s.deductFromAccount?e(s.accountName||'Yes'):'<span class="muted">Slip only</span>'}</td>
        <td data-label="Net salary" class="num">${fullMoney(s.netSalaryPaisa,currencyOf(s))}</td>
        <td class="row-actions"><div>${iconAction('download-salary-slip-pdf',s.id,`Download slip ${s.slipNumber} as PDF`,'download')}${whatsappLink(getSalarySlipWhatsAppUrl(s),`Send slip ${s.slipNumber} on WhatsApp`)}${canWrite()?iconAction('delete-salary-slip',s.id,`Delete slip ${s.slipNumber}`,'trash','danger'):''}</div></td>
      </tr>`).join('')}</tbody></table></div>`:empty('No salary slips yet.','slip')}
  </section>
  <p class="note">A salary counts as an expense on the day it is paid. Team members listed here do not get sign-in access.</p>`;
}

/* ---------- Reports ---------- */
const reportLines=s=>[
  ['Income received',s.income],['Expenses and salaries',-s.expenses],['Operating surplus',s.surplus,true],
  ['Owner contributions',s.funding],['Owner withdrawals',-s.drawings],
  ...(s.exchangeIn||s.exchangeOut?[['Received from currency exchange',s.exchangeIn],['Sent to currency exchange',-s.exchangeOut]]:[]),
  ['Net cash movement',s.surplus+s.funding-s.drawings+s.exchangeIn-s.exchangeOut,true]
];
function reportsPage(){
  const cur=activeCurrency(), s=summary(state,period,today(),cur);
  return `${intro('Reports',`${PERIODS[period]}, in ${cur}. Cash basis.`,`${action('print','Print','print')}${action('export','Export CSV','export','primary')}`)}
  ${filterBar()}
  <div class="split wide-left">${cashflowCard()}${expenseCard()}</div>
  <div class="split wide-left">
    <section class="card">
      ${cardHead('Cash movement',PERIODS[period])}
      <table class="plain"><thead class="sr-only"><tr><th>Line</th><th>Amount</th></tr></thead><tbody>${reportLines(s).map(([l,n,strong])=>`<tr class="${strong?'total':''}"><td>${l}</td><td class="num ${strong&&n<0?'negative':''}">${fullMoney(n,cur)}</td></tr>`).join('')}</tbody></table>
    </section>
    <section class="card">
      ${cardHead('Position today')}
      <table class="plain"><thead class="sr-only"><tr><th>Line</th><th>Amount</th></tr></thead><tbody>
        <tr><td>Cash in ${cur} accounts</td><td class="num">${fullMoney(s.balance,cur)}</td></tr>
        <tr><td>Unpaid ${cur} invoices</td><td class="num">${fullMoney(s.receivables,cur)}</td></tr>
      </tbody></table>
    </section>
  </div>
  <p class="note">Each currency is reported on its own; amounts are never converted or combined. This is a management cashbook, not statutory accounting.</p>`;
}

/* ---------- Settings ---------- */
function settingsPage(){
  const saved=bankForInvoice(state.company), locked=store.role!=='owner'?'disabled':'';
  return `${intro('Settings','Company profile, appearance and backups.')}
  <div class="split wide-left">
    <div class="stack">
    <section class="card">
      ${cardHead('Company profile','Shown on invoices and salary slips.')}
      <form id="company-form">
        ${field('Company name','companyName','text',state.company.name,`required maxlength="100" ${locked}`)}
        ${field('Payment note','note','text',saved.note,`maxlength="500" ${locked}`)}
        ${field('Terms','terms','text',saved.terms,`maxlength="500" ${locked}`)}
        <div class="form-error" role="alert"></div>
        ${locked?'<p class="note">Only the workspace owner can change these details.</p>':'<button class="btn primary" type="submit">Save changes</button>'}
      </form>
    </section>
    ${bankCard(!locked)}
    </div>
    <div class="stack">
      <section class="card">
        ${cardHead('Appearance')}
        ${segment('Theme',[[!isDark(),'data-action="set-theme" data-theme="light"',icon('sun')+'Light'],[isDark(),'data-action="set-theme" data-theme="dark"',icon('moon')+'Dark']])}
      </section>
      <section class="card">
        ${cardHead('Workspace')}
        <dl class="pairs"><div><dt>Workspace ID</dt><dd>${e(store.id)}</dd></div><div><dt>Signed in as</dt><dd>${e(store.user?.email)}</dd></div><div><dt>Role</dt><dd class="capitalize">${e(store.role)}</dd></div></dl>
        <div class="button-row">${action('audit','Activity log','clock')}${action('logout','Sign out','logout')}</div>
      </section>
      <section class="card">
        ${cardHead('Backup','A complete copy of this workspace as a JSON file.')}
        ${action('backup','Download backup','download')}
      </section>
    </div>
  </div>`;
}

function bankCard(editable){
  const banks=companyBanks(state.company), full=banks.length>=MAX_BANK_ACCOUNTS;
  return `<section class="card">
    ${cardHead('Bank accounts for invoices','Clients pay into these. The default is used unless another account matches the invoice currency.',editable&&!full?action('add-bank','Add bank account','plus','small'):'')}
    <ul class="bank-list">${banks.map((b,i)=>`<li>
      <span class="tile">${icon('bank')}</span>
      <div><strong>${e(b.bankName||'Bank account')}<span class="tag">${currencyOf(b)}</span>${i?'':'<span class="tag default">Default</span>'}</strong>
        <span>${e(b.accountTitle)}</span>
        ${b.accountNumber?`<span>Account <b>${e(b.accountNumber)}</b></span>`:''}
        ${b.iban?`<span>IBAN <b>${e(b.iban)}</b></span>`:''}
        ${b.iban&&!validIban(b.iban)?`<span class="negative">This IBAN looks wrong. Check it against your bank.</span>`:''}
      </div>
      ${editable?`<div class="bank-actions">${i?`<button type="button" class="btn small" data-action="default-bank" data-id="${i}" aria-label="${e(`Make ${b.bankName} the default`)}">Make default</button>`:''}${iconAction('edit-bank',i,`Edit ${b.bankName}`,'edit')}${banks.length>1?iconAction('delete-bank',i,`Delete ${b.bankName}`,'trash','danger'):''}</div>`:''}
    </li>`).join('')}</ul>
    ${full?`<p class="card-note">You can save up to ${MAX_BANK_ACCOUNTS} bank accounts.</p>`:''}
  </section>`;
}
// Saves a changed list, unless someone else changed the accounts while the dialog was open.
async function saveBanks(before,list,detail){
  if(JSON.stringify(companyBanks(state.company))!==JSON.stringify(before)) throw new Error('The bank accounts were changed elsewhere. Close this and try again.');
  await store.saveBankAccounts(list,detail);
}
function showBank(index=-1){
  if(store.role!=='owner') return;
  const banks=structuredClone(companyBanks(state.company)), b=banks[index];
  if(index>=0&&!b) return;
  modal(b?'Edit bank account':'Add bank account','Shown to clients on invoices.',`<form id="bank-form">
    <div class="form-grid">
      ${field('Bank name','bankName','text',b?.bankName||'','required maxlength="100" placeholder="e.g. Meezan Bank"')}
      ${select('Currency','currency',currencyOptions(),currencyOf(b))}
    </div>
    ${field('Account title','accountTitle','text',b?.accountTitle||'','required maxlength="100"')}
    ${field('Account number','accountNumber','text',b?.accountNumber||'','maxlength="50" autocomplete="off"')}
    ${field('IBAN','iban','text',b?.iban||'','maxlength="50" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="e.g. PK followed by 22 characters"')}
    ${index===0?'':'<label class="check"><input type="checkbox" name="makeDefault">Make this the default account</label>'}
    ${b?'<p class="help">Invoices already created keep the details they were made with.</p>':''}
    ${formEnd(b?'Save changes':'Add account')}
  </form>`,{submit:async d=>{
    const others=banks.filter((_,i)=>i!==index), next=validateBankAccount(Object.fromEntries([...BANK_FIELDS,'currency'].map(k=>[k,d.get(k)])),others);
    const list=d.get('makeDefault')?[next,...others]:b?banks.map((x,i)=>i===index?next:x):[...banks,next];
    await saveBanks(banks,list,`${next.bankName} ${b?'updated':'added'}`);
    closeModal();
    toast(`${next.bankName} ${b?'updated':'added'}.`);
  }});
}
async function makeDefaultBank(index){
  const banks=structuredClone(companyBanks(state.company)), b=banks[index];
  if(!b||store.role!=='owner') return;
  await saveBanks(banks,[b,...banks.filter((_,i)=>i!==index)],`${b.bankName} is the default`);
  toast(`${b.bankName} is now the default.`);
}
function deleteBank(index){
  const banks=structuredClone(companyBanks(state.company)), b=banks[index];
  if(!b||store.role!=='owner') return;
  confirmDialog(`Delete ${b.bankName}?`,'New invoices will not offer this account. Invoices already created keep their details.','Delete account',async()=>{
    await saveBanks(banks,banks.filter((_,i)=>i!==index),`${b.bankName} deleted`);
    closeModal();
    toast(`${b.bankName} deleted.`);
  });
}

/* ---------- Dialogs ---------- */
function modal(title,subtitle,body,{wide=false,submit}={}){
  const replacing=$('#modal-root').innerHTML!=='';
  if(!replacing) lastFocus=document.activeElement;
  document.body.style.overflow='hidden';
  $('#modal-root').innerHTML=`<div class="modal-overlay ${replacing?'':'enter'}"><section class="modal ${wide?'wide':''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <header class="modal-head"><div><h2 id="modal-title">${e(title)}</h2>${subtitle?`<p>${e(subtitle)}</p>`:''}</div><button type="button" class="icon-button" data-action="close-modal" aria-label="Close dialog">${icon('close')}</button></header>
    <div class="modal-body">${body}</div>
  </section></div>`;
  const form=$('#modal-root form');
  if(form&&submit) form.addEventListener('submit',ev=>{
    ev.preventDefault();
    submitForm(form,()=>submit(new FormData(form),form));
  });
  requestAnimationFrame(()=>($('#modal-root .modal-body input:not([disabled]):not([readonly]), #modal-root .modal-body select')||$('#modal-root button'))?.focus());
}
function closeModal(){
  leave($('#modal-root .modal-overlay'));
  $('#modal-root').innerHTML='';
  document.body.style.overflow='';
  lastFocus?.focus?.();
}
// Runs a form's work once at a time and shows any problem inside the form.
async function submitForm(form,work){
  const error=form.querySelector('.form-error'), button=form.querySelector('button[type="submit"]');
  if(button?.disabled) return;
  if(error){ error.textContent=''; error.classList.remove('visible'); }
  if(button){ button.disabled=true; button.classList.add('busy'); }
  try{
    await work();
  }catch(err){
    if(error?.isConnected){
      error.textContent=friendlyError(err);
      error.classList.add('visible');
      error.scrollIntoView?.({block:'nearest'});
    }else toast(friendlyError(err),true);
  }finally{
    if(button){ button.disabled=false; button.classList.remove('busy'); }
  }
}
function confirmDialog(title,body,label,work,danger=true){
  modal(title,'',`<form>${body}<div class="form-error" role="alert"></div><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancel</button><button type="submit" class="btn ${danger?'danger-fill':'primary'}">${e(label)}</button></div></form>`,{submit:work});
}

function field(label,name,type='text',value='',extra=''){
  return `<div class="field"><label for="f-${name}">${label}</label><input id="f-${name}" name="${name}" type="${type}" value="${e(value)}" ${type==='number'?'inputmode="decimal"':''} ${extra}></div>`;
}
function select(label,name,options,selected='',extra=''){
  return `<div class="field"><label for="f-${name}">${label}</label><select id="f-${name}" name="${name}" ${extra}>${options.map(([v,l])=>`<option value="${e(v)}" ${v===selected?'selected':''}>${e(l)}</option>`).join('')}</select></div>`;
}
const formEnd=(label='Save')=>`<div class="form-error" role="alert"></div><div class="modal-actions"><button class="btn" type="button" data-action="close-modal">Cancel</button><button class="btn primary" type="submit">${label}</button></div>`;
const amountRules='required min="0.01" step="0.01" max="1000000000" placeholder="0.00"';
const inUnits=paisa=>(paisa/100).toFixed(2);

function ensureAccounts(){
  if(state.accounts.length) return true;
  toast('Add an account first.');
  showAddAccount();
  return false;
}
function ensureTeam(){
  if(state.employees.length) return true;
  toast('Add a team member first.');
  showAddEmployee();
  return false;
}
const packageList=()=>(state.services||DEFAULT_SERVICES).flatMap(s=>(s.packages||[]).map(p=>({
  label:`${s.name} · ${p.name} (${fullMoney(p.pricePaisa,currencyOf(p))}${p.billing==='Monthly'?' per month':''})`,
  name:`${s.name} · ${p.name}`,currency:currencyOf(p),rate:inUnits(p.pricePaisa)
})));

/* ---------- Client dialog ---------- */
function showClient(clientId=null){
  if(!canWrite()) return;
  const client=clientId?(state.clients||[]).find(c=>c.id===clientId):null, packages=packageList();
  modal(client?'Edit client':'Add client','',`<form id="client-form">
    <div class="form-grid">
      ${field('Client name','name','text',client?.name||'','required maxlength="120"')}
      ${field('Contact person','contactPerson','text',client?.contactPerson||'','maxlength="120"')}
      ${field('Email','email','email',client?.email||'','maxlength="254"')}
      ${field('Phone or WhatsApp','phone','tel',client?.phone||'','maxlength="40" placeholder="+92 300 1234567"')}
      ${field('City','city','text',client?.city||'','maxlength="120"')}
      ${select('Billing currency','currency',currencyOptions(),currencyOf(client))}
      ${select('Billing type','type',[['monthly','Monthly retainer'],['one-time','One-time project']],client?.type||'monthly')}
      ${select('Status','status',[['active','Active'],['paused','Paused']],client?.status||'active')}
    </div>
    <fieldset id="retainer-fields" class="form-box">
      <legend>Monthly retainer</legend>
      ${select('Start from a package','package',[['','Choose a package'],...packages.map((p,i)=>[String(i),p.label])])}
      ${field('Service','serviceName','text',client?.serviceName||'','maxlength="180" placeholder="e.g. Social media marketing"')}
      <div class="form-grid">
        ${field('Monthly fee','monthlyRate','number',client?.monthlyRatePaisa?inUnits(client.monthlyRatePaisa):'',amountRules)}
        ${field('Monthly discount','monthlyDiscount','number',client?.monthlyDiscountPaisa?inUnits(client.monthlyDiscountPaisa):'','min="0" step="0.01" placeholder="0.00"')}
        ${field('Payment terms','paymentTerms','text',client?.paymentTerms||'Net 15','maxlength="40"')}
      </div>
      <label class="check"><input type="checkbox" name="autoInvoice" ${client?.autoInvoice!==false?'checked':''}>Create this client’s invoice automatically each month</label>
    </fieldset>
    ${field('Notes','notes','text',client?.notes||'','maxlength="500"')}
    ${formEnd(client?'Save changes':'Add client')}
  </form>`,{wide:true,submit:async d=>{
    const type=d.get('type'), monthly=type==='monthly';
    const data={
      name:d.get('name').trim(),contactPerson:d.get('contactPerson').trim(),email:d.get('email').trim(),phone:d.get('phone').trim(),city:d.get('city').trim(),
      type,status:d.get('status'),
      serviceName:monthly?d.get('serviceName').trim():client?.serviceName||'',
      monthlyRatePaisa:monthly?toPaisa(d.get('monthlyRate')):0,
      monthlyDiscountPaisa:monthly?toPaisaOrZero(d.get('monthlyDiscount')):0,
      billingDay:1,
      // A client that already stores a currency must be updated even when it changes back to PKR.
      ...(client?.currency?{currency:d.get('currency')}:currencyField(d.get('currency'))),
      paymentTerms:monthly?d.get('paymentTerms').trim()||'Net 15':client?.paymentTerms||'Net 15',
      autoInvoice:monthly&&d.get('autoInvoice')==='on',
      notes:d.get('notes').trim()
    };
    await (client?store.updateClient(client.id,data):store.addClient(data));
    closeModal();
    toast(client?'Client updated.':'Client added.');
  }});
  const box=$('#retainer-fields'), type=$('#f-type');
  const sync=()=>{ box.hidden=box.disabled=type.value!=='monthly'; };
  if(!box||!type) return;
  type.addEventListener('change',sync);
  sync();
  $('#f-package').addEventListener('change',ev=>{
    const p=packages[ev.target.value];
    if(!p) return;
    $('#f-serviceName').value=p.name;
    $('#f-monthlyRate').value=p.rate;
    $('#f-currency').value=p.currency;
  });
}

/* ---------- Invoice dialog ---------- */
const lineItem=(desc='',qty=1,rate='')=>`<div class="line-item">
  <input class="item-desc" aria-label="Description" placeholder="Description" required maxlength="300" value="${e(desc)}">
  <input class="item-qty" aria-label="Quantity" type="number" inputmode="numeric" min="1" step="1" required value="${qty}">
  <input class="item-rate" aria-label="Rate" type="number" inputmode="decimal" min="0.01" step="0.01" max="1000000000" placeholder="Rate" required value="${rate}">
  <output class="item-amount"></output>
  <button type="button" class="icon-button" data-remove-line aria-label="Remove item">${icon('close')}</button>
</div>`;

function showInvoice({id='',clientId='',desc='',rate='',currency=''}={}){
  if(!canWrite()) return;
  const inv=id?state.invoices.find(i=>i.id===id):null, clients=state.clients||[], packages=packageList();
  if(id&&!inv) return;
  const banks=companyBanks(state.company), bankIndex=b=>banks.findIndex(x=>BANK_FIELDS.every(k=>(x[k]||'')===(b[k]||'')));
  const gross=inv?inv.amountPaisa+(inv.discountPaisa||0):0;
  const startCurrency=inv?currencyOf(inv):currency||currencyOf(clients.find(c=>c.id===clientId)), locked=inv?.paidPaisa>0;
  const bank=inv?invoiceBank(inv,state.company):bankForInvoice(state.company,startCurrency), bankAt=bankIndex(bank);
  const items=inv?.items?.length?inv.items:inv?[{description:inv.title,quantity:1,ratePaisa:gross}]:null;
  modal(inv?`Edit invoice #${inv.number}`:'New invoice','',`<form id="invoice-form">
    <div class="form-grid">
      ${select('Client','clientId',[['','Other client'],...clients.map(c=>[c.id,c.name])],inv?.clientId||clientId)}
      ${field('Bill to','client','text',inv?.client||'','required maxlength="120"')}
      ${field('Client email','email','email',inv?.email||'','maxlength="254"')}
      ${field('Client phone or WhatsApp','phone','tel',inv?.phone||'','maxlength="40"')}
    </div>
    <div class="form-grid thirds">
      ${field('Invoice number','number','text',inv?.number||nextInvoiceNumber(state.invoices),'required maxlength="50"')}
      ${select('Currency','currency',currencyOptions(),startCurrency,locked?'disabled':'')}
      ${field('Payment terms','paymentTerms','text',inv?.paymentTerms||'Net 15','maxlength="40"')}
      ${field('Issue date','issued','date',inv?.issued||today(),'required')}
      ${field('Due date','due','date',inv?.due||addDays(today(),15),'required')}
    </div>
    ${locked?'<p class="help">The currency is fixed because a payment is already recorded.</p>':''}
    <div class="section-head"><h3>Items</h3>${select('Add a package','package',[['','Add from services'],...packages.map((p,i)=>[String(i),p.label])])}</div>
    <div id="line-items">${items?items.map(it=>lineItem(it.description,it.quantity||1,inUnits(it.ratePaisa||it.amountPaisa))).join(''):lineItem(desc,1,rate&&inUnits(toPaisa(rate)))}</div>
    <button type="button" class="btn small" id="add-line">${icon('plus')}Add item</button>
    <div class="invoice-totals">
      <div><span>Subtotal</span><output id="sum-subtotal"></output></div>
      <div><label for="f-discount">Discount</label><input id="f-discount" name="discount" type="number" inputmode="decimal" min="0" step="0.01" value="${inv?.discountPaisa?inUnits(inv.discountPaisa):''}" placeholder="0.00"></div>
      <div class="grand"><span>Total</span><output id="sum-total"></output></div>
      ${inv?`<div><span>Already paid</span><output>${fullMoney(inv.paidPaisa||0,startCurrency)}</output></div>`:`<div><label for="f-paid">Paid now</label><input id="f-paid" name="paid" type="number" inputmode="decimal" min="0" step="0.01" placeholder="0.00"></div>`}
      <div><span>Balance due</span><output id="sum-due"></output></div>
    </div>
    ${inv?'':`<div id="deposit" hidden>${select('Payment received in','depositAccountId',[])}</div>`}
    ${select('Client pays into','bankChoice',[...banks.map((b,i)=>[String(i),`${b.bankName} (${currencyOf(b)})${b.accountNumber||b.iban?` · ${(b.accountNumber||b.iban).slice(-4)}`:''}`]),['','Other details']],bankAt<0?'':String(bankAt))}
    <details class="advanced"><summary>Bank details, note and terms</summary>
      <div class="form-grid">
        ${field('Bank name','bankName','text',bank.bankName,'maxlength="100"')}${field('Account title','accountTitle','text',bank.accountTitle,'maxlength="100"')}
        ${field('Account number','accountNumber','text',bank.accountNumber,'maxlength="50"')}${field('IBAN','iban','text',bank.iban,'maxlength="50"')}
      </div>
      ${field('Note','note','text',bank.note??DEFAULT_BANK_INFO.note,'maxlength="500"')}${field('Terms','terms','text',bank.terms??DEFAULT_BANK_INFO.terms,'maxlength="500"')}
    </details>
    ${formEnd(inv?'Save changes':'Create invoice')}
  </form>`,{wide:true,submit:async (d,form)=>{
    const lines=[...form.querySelectorAll('.line-item')].map(row=>{
      const quantity=Number(row.querySelector('.item-qty').value), ratePaisa=toPaisa(row.querySelector('.item-rate').value), description=row.querySelector('.item-desc').value.trim();
      if(!description) throw new Error('Describe every item.');
      if(!Number.isSafeInteger(quantity)||quantity<1) throw new Error('Quantities must be whole numbers.');
      return {description,quantity,ratePaisa,amountPaisa:quantity*ratePaisa};
    });
    const subtotalPaisa=lines.reduce((n,l)=>n+l.amountPaisa,0), discountPaisa=toPaisaOrZero(d.get('discount')), amountPaisa=subtotalPaisa-discountPaisa;
    if(amountPaisa<=0) throw new Error('The discount must be less than the subtotal.');
    const code=locked?startCurrency:d.get('currency');
    const client=clients.find(c=>c.id===d.get('clientId'));
    const data={
      number:d.get('number').trim(),
      ...(inv?.currency?{currency:code}:currencyField(code)),
      clientId:d.get('clientId'),client:d.get('client').trim(),email:d.get('email').trim(),phone:d.get('phone').trim(),
      billingNote:(inv?.billingNote||client?.serviceName||'').slice(0,120),
      title:(lines[0].description.slice(0,150)+(lines.length>1?` (+${lines.length-1} more)`:'')),
      subtotalPaisa,discountPaisa,amountPaisa,
      issued:d.get('issued'),due:d.get('due'),paymentTerms:d.get('paymentTerms').trim()||'Net 15',
      items:lines,
      bankInfo:Object.fromEntries(['bankName','accountTitle','accountNumber','iban','note','terms'].map(k=>[k,d.get(k).trim()]))
    };
    let savedId=inv?.id;
    if(inv) await store.updateInvoice(inv.id,data);
    else{
      const paidPaisa=toPaisaOrZero(d.get('paid'));
      if(paidPaisa>amountPaisa) throw new Error('The amount paid cannot be more than the total.');
      savedId=await store.addInvoice({...data,paidPaisa},paidPaisa?d.get('depositAccountId')||'':'');
    }
    closeModal();
    toast(`Invoice #${data.number} ${inv?'updated':'created'}.`);
    viewInvoice(savedId);
  }});

  const form=$('#invoice-form');
  if(!form) return;
  const get=name=>form.querySelector(`[name="${name}"]`), code=()=>get('currency').value;
  const paisa=v=>Math.round((Number(v)||0)*100);
  const recalc=()=>{
    let subtotal=0;
    form.querySelectorAll('.line-item').forEach(row=>{
      const n=(Number(row.querySelector('.item-qty').value)||0)*paisa(row.querySelector('.item-rate').value);
      subtotal+=n;
      row.querySelector('.item-amount').textContent=fullMoney(n,code());
    });
    const total=subtotal-paisa(get('discount').value), paid=inv?inv.paidPaisa||0:paisa(get('paid').value);
    $('#sum-subtotal').textContent=fullMoney(subtotal,code());
    $('#sum-total').textContent=fullMoney(total,code());
    $('#sum-due').textContent=fullMoney(total-paid,code());
    if(!inv) $('#deposit').hidden=!paid;
  };
  const listDepositAccounts=()=>{
    if(inv) return;
    const list=state.accounts.filter(a=>currencyOf(a)===code());
    get('depositAccountId').innerHTML=list.length?list.map(a=>`<option value="${e(a.id)}">${e(a.name)}</option>`).join(''):`<option value="">No ${code()} account yet</option>`;
  };
  const setDue=()=>{ if(!get('due').dataset.manual&&get('issued').value) get('due').value=addDays(get('issued').value,termDays(get('paymentTerms').value)); };
  const useBank=index=>{
    const b=banks[index];
    get('bankChoice').value=b?String(index):'';
    if(b) for(const k of BANK_FIELDS) get(k).value=b[k]||'';
  };
  get('bankChoice').addEventListener('change',ev=>{
    get('bankChoice').dataset.manual='1';
    if(ev.target.value!=='') useBank(Number(ev.target.value));
    else form.querySelector('details.advanced').open=true;
  });
  for(const k of BANK_FIELDS) get(k).addEventListener('input',()=>{
    get('bankChoice').dataset.manual='1';
    const i=bankIndex(Object.fromEntries(BANK_FIELDS.map(x=>[x,get(x).value])));
    get('bankChoice').value=i<0?'':String(i);
  });
  // A new invoice follows its currency until a bank is picked by hand.
  const matchBank=()=>{ if(!inv&&!get('bankChoice').dataset.manual) useBank(bankIndex(bankForInvoice(state.company,code()))); };
  const addLine=(...args)=>{ $('#line-items').insertAdjacentHTML('beforeend',lineItem(...args)); recalc(); };

  form.addEventListener('input',recalc);
  get('due').addEventListener('input',()=>{ get('due').dataset.manual='1'; });
  if(inv) get('due').dataset.manual='1';
  for(const name of ['issued','paymentTerms']) get(name).addEventListener('change',setDue);
  get('currency').addEventListener('change',()=>{
    listDepositAccounts();
    matchBank();
    recalc();
    toast('Amounts are not converted. Check each rate.');
  });
  form.addEventListener('click',ev=>{
    const remove=ev.target.closest('[data-remove-line]');
    if(!remove) return;
    if(form.querySelectorAll('.line-item').length===1) return toast('An invoice needs at least one item.');
    remove.closest('.line-item').remove();
    recalc();
  });
  $('#add-line').addEventListener('click',()=>{
    addLine();
    $('#line-items').lastElementChild.querySelector('.item-desc').focus();
  });
  get('package').addEventListener('change',ev=>{
    const p=packages[ev.target.value];
    ev.target.value='';
    if(!p) return;
    const same=p.currency===code(), first=form.querySelector('.line-item');
    if(form.querySelectorAll('.line-item').length===1&&!first.querySelector('.item-desc').value) first.remove();
    addLine(p.name,1,same?p.rate:'');
    if(!same) toast(`This package is priced in ${p.currency}. Enter its rate in ${code()}.`);
  });
  const pickClient=fresh=>{
    const c=clients.find(x=>x.id===get('clientId').value);
    if(!c) return;
    get('client').value=c.name;
    get('email').value=c.email||'';
    get('phone').value=c.phone||'';
    if(inv) return;
    get('paymentTerms').value=c.paymentTerms||'Net 15';
    setDue();
    // A rate typed for one currency must not silently carry over to another.
    if(code()!==currencyOf(c)&&!(fresh&&currency)){
      get('currency').value=currencyOf(c);
      form.querySelectorAll('.item-rate').forEach(x=>x.value='');
      listDepositAccounts();
      matchBank();
    }
    const first=form.querySelector('.line-item');
    if(c.type==='monthly'&&c.monthlyRatePaisa&&!first.querySelector('.item-desc').value){
      first.querySelector('.item-desc').value=`${c.serviceName||'Monthly retainer'} · Monthly retainer`;
      first.querySelector('.item-rate').value=inUnits(c.monthlyRatePaisa);
      get('discount').value=c.monthlyDiscountPaisa?inUnits(c.monthlyDiscountPaisa):'';
    }
    recalc();
  };
  get('clientId').addEventListener('change',()=>pickClient(false));
  listDepositAccounts();
  if(clientId) pickClient(true);
  recalc();
}

/* ---------- Documents ---------- */
const documentStyles=`<style>${DOCUMENT_CSS}</style>`;
function viewInvoice(id){
  const i=state.invoices.find(x=>x.id===id);
  if(!i) return;
  modal(`Invoice #${i.number}`,i.client,`${documentStyles}<div class="document-view">${invoiceMarkup(i,state.company)}</div>
    <div class="modal-actions document-actions">
      ${canWrite()?iconAction('edit-invoice',i.id,'Edit invoice','edit')+iconAction('delete-invoice',i.id,'Delete invoice','trash','danger'):''}
      <span class="badge ${invoiceStatus(i)}">${invoiceStatus(i)}</span><span class="spacer"></span>
      <button type="button" class="btn" data-action="download-invoice-html" data-id="${e(i.id)}">HTML</button>
      <button type="button" class="btn" data-action="print-invoice" data-id="${e(i.id)}">${icon('print')}Print</button>
      <a href="${e(getInvoiceWhatsAppUrl(i))}" target="_blank" rel="noopener" class="btn">${icon('whatsapp')}WhatsApp</a>
      <button type="button" class="btn ${invoiceDue(i)>0&&canWrite()?'':'primary'}" data-action="download-invoice-pdf" data-id="${e(i.id)}">${icon('download')}Download PDF</button>
      ${invoiceDue(i)>0&&canWrite()?`<button type="button" class="btn primary" data-action="pay-invoice" data-id="${e(i.id)}">Record payment</button>`:''}
    </div>`,{wide:true});
}
function viewSalarySlip(id){
  const s=(state.salarySlips||[]).find(x=>x.id===id);
  if(!s) return;
  modal(`Salary slip #${s.slipNumber}`,`${s.employeeName}, ${s.periodLabel||formatMonthYear(s.month)}`,`${documentStyles}<div class="document-view">${slipMarkup(s,state.company)}</div>
    <div class="modal-actions document-actions">
      ${canWrite()?iconAction('delete-salary-slip',s.id,'Delete salary slip','trash','danger'):''}
      <span class="muted small">${s.deductFromAccount?`Recorded in ${e(s.accountName||'the ledger')}`:'Slip only, not recorded in the ledger'}</span><span class="spacer"></span>
      <button type="button" class="btn" data-action="print-salary-slip" data-id="${e(s.id)}">${icon('print')}Print</button>
      <a href="${e(getSalarySlipWhatsAppUrl(s))}" target="_blank" rel="noopener" class="btn">${icon('whatsapp')}WhatsApp</a>
      <button type="button" class="btn primary" data-action="download-salary-slip-pdf" data-id="${e(s.id)}">${icon('download')}Download PDF</button>
    </div>`,{wide:true});
}
function getSalarySlipWhatsAppUrl(s){
  const cur=currencyOf(s);
  const text=[
    `*Salary slip #${s.slipNumber}* from ${state.company.name}`,'',
    `Employee: ${s.employeeName}`,
    `Pay period: ${s.periodLabel||formatMonthYear(s.month)}`,
    `Gross earnings: ${fullMoney(s.grossPaisa,cur)}`,
    ...(s.totalDeductionsPaisa?[`Deductions: ${fullMoney(s.totalDeductionsPaisa,cur)}`]:[]),
    `*Net salary: ${fullMoney(s.netSalaryPaisa,cur)}*`
  ].join('\n');
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

const documentOf={
  invoice:id=>{
    const i=state.invoices.find(x=>x.id===id);
    return i&&{name:fileName('Invoice',i.number,i.client),markup:logo=>invoiceMarkup(i,state.company,logo)};
  },
  slip:id=>{
    const s=(state.salarySlips||[]).find(x=>x.id===id);
    return s&&{name:fileName('Salary_Slip',s.employeeName,s.month),markup:logo=>slipMarkup(s,state.company,logo)};
  }
};
async function printDocument(doc){
  if(!doc) return;
  $('#print-frame')?.remove();
  const frame=document.createElement('iframe');
  frame.id='print-frame';
  frame.title='Print preview';
  document.body.append(frame);
  frame.contentDocument.open();
  frame.contentDocument.write(documentPage(doc.name,doc.markup()));
  frame.contentDocument.close();
  await Promise.all([...frame.contentDocument.images].map(img=>img.decode().catch(()=>{})));
  frame.contentWindow.focus();
  frame.contentWindow.print();
}
let pdfLibrary;
const loadPdfLibrary=()=>pdfLibrary??=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='./assets/html2pdf.bundle.min.js';
  script.onload=()=>resolve(window.html2pdf);
  script.onerror=()=>{ pdfLibrary=null; reject(new Error('The PDF tool could not be loaded. Check your connection.')); };
  document.head.append(script);
});
async function downloadPdf(doc){
  if(!doc) return;
  toast('Preparing PDF…');
  const html2pdf=await loadPdfLibrary();
  await html2pdf().set({
    margin:[6,6,10,6],filename:`${doc.name}.pdf`,
    image:{type:'jpeg',quality:.98},
    html2canvas:{scale:2,logging:false,scrollX:0,scrollY:0},
    jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},
    pagebreak:{mode:['css','legacy'],avoid:['tr','.doc-box','.doc-net','.doc-sign']}
  }).from(`${documentStyles}${doc.markup()}`,'string').save();
  toast('PDF downloaded.');
}
async function downloadHtml(doc){
  if(!doc) return;
  // The logo is stored inside the file so it still shows when the file is opened elsewhere.
  const blob=await fetch('./assets/metrisolution-mark.png').then(r=>r.blob());
  const logo=await new Promise(resolve=>{ const r=new FileReader(); r.onload=()=>resolve(r.result); r.readAsDataURL(blob); });
  download(`${doc.name}.html`,documentPage(doc.name,doc.markup(logo)),'text/html;charset=utf-8');
  toast('HTML file downloaded.');
}

/* ---------- Salary slip dialog ---------- */
const EARNINGS=[['basic','Basic salary','basicPaisa'],['medical','Medical allowance','medicalPaisa'],['conveyance','Conveyance allowance','conveyancePaisa'],['bonus','Performance bonus','bonusPaisa'],['otherAllowance','Other allowances','otherAllowancePaisa']];
const DEDUCTIONS=[['tax','Income tax','taxPaisa'],['advance','Advance or loan recovery','advancePaisa'],['leaves','Unpaid leave','leavesPaisa'],['otherDeduction','Other deductions','otherDeductionPaisa']];

// paidAlready: the salary payment is in the ledger, so the slip must not record it a second time.
function showSalarySlip(employeeId='',{month=today().slice(0,7),issueDate=today(),amountPaisa=0,paidAlready=false}={}){
  if(!canWrite()||!ensureTeam()) return;
  const thisMonth=today().slice(0,7), first=state.employees.find(x=>x.id===employeeId)||state.employees[0];
  const paidThisMonth=id=>activeTransactions(state).some(t=>t.kind==='salary'&&t.employeeId===id&&inPeriod(t,'month'));
  const amountField=([name,label])=>field(label,name,'number',name==='basic'?inUnits(amountPaisa||first.salaryPaisa):'',`${name==='basic'?'required':''} min="0" step="0.01" max="1000000000" placeholder="0.00"`);
  modal('New salary slip',paidAlready?'The payment is already recorded. This slip will not record it again.':'',`<form id="slip-form">
    <div class="form-grid">
      ${select('Team member','employeeId',state.employees.map(x=>[x.id,`${x.name} (${x.role})`]),first.id)}
      ${field('Slip number','slipNumber','text',nextSlipNumber(state.salarySlips,month),'required maxlength="50"')}
      ${field('Pay period','month','month',month,'required')}
      ${field('Issue date','issueDate','date',issueDate,'required')}
      ${select('Payment method','paymentMode',['Bank Transfer','Cash','Cheque','Digital Wallet','Online Transfer'].map(x=>[x,x]))}
    </div>
    <h3>Earnings <span class="slip-currency muted"></span></h3>
    <div class="form-grid thirds">${EARNINGS.map(amountField).join('')}</div>
    <h3>Deductions <span class="slip-currency muted"></span></h3>
    <div class="form-grid thirds">${DEDUCTIONS.map(amountField).join('')}</div>
    ${paidAlready?'':`<div class="form-box">
      <label class="check"><input type="checkbox" name="deductFromAccount">Also record this salary payment in the ledger</label>
      <p class="help" id="ledger-help"></p>
      <div id="slip-account">${select('Paid from','accountId',[])}</div>
    </div>`}
    <div class="slip-summary"><div><span>Net salary</span><strong id="slip-net"></strong><p id="slip-words"></p></div><dl class="pairs"><div><dt>Gross</dt><dd id="slip-gross"></dd></div><div><dt>Deductions</dt><dd id="slip-deductions"></dd></div></dl></div>
    ${field('Notes','notes','text','','maxlength="200"')}
    ${formEnd('Create salary slip')}
  </form>`,{wide:true,submit:async d=>{
    const person=state.employees.find(x=>x.id===d.get('employeeId'));
    const amounts=Object.fromEntries([...EARNINGS,...DEDUCTIONS].map(([name,,key])=>[key,toPaisaOrZero(d.get(name))]));
    const add=list=>list.reduce((n,[,,key])=>n+amounts[key],0), grossPaisa=add(EARNINGS), totalDeductionsPaisa=add(DEDUCTIONS);
    if(totalDeductionsPaisa>=grossPaisa) throw new Error('Deductions must be less than the gross salary.');
    const record=d.get('deductFromAccount')==='on', accountId=record?d.get('accountId')||'':'';
    const id=await store.addSalarySlip({
      slipNumber:d.get('slipNumber').trim(),employeeId:person.id,...currencyField(person.currency),employeeName:person.name,role:person.role,email:person.email||'',
      month:d.get('month'),periodLabel:formatMonthYear(d.get('month')),issueDate:d.get('issueDate'),paymentDate:d.get('issueDate'),paymentMode:d.get('paymentMode'),
      deductFromAccount:record,accountId,accountName:state.accounts.find(a=>a.id===accountId)?.name||'',
      ...amounts,grossPaisa,totalDeductionsPaisa,netSalaryPaisa:grossPaisa-totalDeductionsPaisa,notes:d.get('notes').trim()
    });
    closeModal();
    toast('Salary slip created.');
    viewSalarySlip(id);
  }});

  const form=$('#slip-form');
  if(!form) return;
  const get=name=>form.querySelector(`[name="${name}"]`), person=()=>state.employees.find(x=>x.id===get('employeeId').value), record=get('deductFromAccount');
  const recalc=()=>{
    const cur=currencyOf(person()), add=list=>list.reduce((n,[name])=>n+Math.round((Number(get(name).value)||0)*100),0), gross=add(EARNINGS), cut=add(DEDUCTIONS), net=Math.max(0,gross-cut);
    $('#slip-net').textContent=fullMoney(net,cur);
    $('#slip-words').textContent=amountInWords(net,cur);
    $('#slip-gross').textContent=fullMoney(gross,cur);
    $('#slip-deductions').textContent=fullMoney(cut,cur);
  };
  const toggleAccount=()=>{ if(record) $('#slip-account').hidden=!record.checked; };
  // Record the payment by default only for this month, and only when none is recorded yet.
  const suggestRecording=()=>{
    if(!record) return;
    const paid=paidThisMonth(person().id);
    record.checked=get('month').value===thisMonth&&!paid;
    $('#ledger-help').textContent=paid?`${person().name} already has a salary payment recorded this month. Tick this only for an additional payment.`:'Leave this off for past months, or when the payment is already recorded.';
    toggleAccount();
  };
  const usePerson=()=>{
    const cur=currencyOf(person());
    form.querySelectorAll('.slip-currency').forEach(x=>x.textContent=cur);
    if(record){
      const list=state.accounts.filter(a=>currencyOf(a)===cur);
      get('accountId').innerHTML=list.length?list.map(a=>`<option value="${e(a.id)}">${e(a.name)}</option>`).join(''):`<option value="">No ${cur} account yet</option>`;
    }
    suggestRecording();
    recalc();
  };
  form.addEventListener('input',recalc);
  record?.addEventListener('change',toggleAccount);
  get('employeeId').addEventListener('change',()=>{ get('basic').value=inUnits(person().salaryPaisa); usePerson(); });
  get('slipNumber').addEventListener('input',()=>{ get('slipNumber').dataset.manual='1'; });
  get('month').addEventListener('change',()=>{
    if(!get('month').value) return;
    if(!get('slipNumber').dataset.manual) get('slipNumber').value=nextSlipNumber(state.salarySlips,get('month').value);
    suggestRecording();
  });
  usePerson();
}

/* ---------- Transaction, account, team and payment dialogs ---------- */
function showTransaction(kind='income',employeeId=''){
  if(!canWrite()||!ensureAccounts()) return;
  if(kind==='transfer'&&state.accounts.length<2) return toast('A transfer needs at least two accounts.');
  if(kind==='salary'&&!ensureTeam()) return;
  const accounts=state.accounts.map(a=>[a.id,accountLabel(a)]);
  const salaryDue=p=>Math.max(0,p.salaryPaisa-activeTransactions(state).filter(t=>t.employeeId===p.id&&t.kind==='salary'&&inPeriod(t,'month')).reduce((n,t)=>n+t.amountPaisa,0));
  modal(kind==='transfer'?'Transfer money':kind==='salary'?'Pay salary':'Add transaction','',`<form id="transaction-form">
    <div class="form-grid">
      ${select('Type','kind',Object.entries(kindNames),kind)}
      ${field('Date','date','date',today(),`required max="${today()}"`)}
    </div>
    <div id="tx-kind"></div>
    ${formEnd('Save transaction')}
  </form>`,{submit:async d=>{
    const k=d.get('kind'), person=k==='salary'?state.employees.find(x=>x.id===d.get('employeeId')):null, amountPaisa=toPaisa(d.get('amount'));
    const t={
      kind:k,amountPaisa,date:d.get('date'),
      description:d.get('description').trim()||(k==='transfer'?'Transfer between accounts':person?`${person.name} · salary`:''),
      accountId:d.get('accountId'),toAccountId:k==='transfer'?d.get('toAccountId'):'',
      category:d.get('category')||CATEGORIES[k][0],party:person?.name||d.get('party')?.trim()||'',
      employeeId:person?.id||'',invoiceId:'',
      ...(d.get('toAmount')?{toAmountPaisa:toPaisa(d.get('toAmount'))}:{})
    };
    await store.addTransaction(t);
    closeModal();
    toast(k==='transfer'?'Transfer recorded.':k==='salary'?'Salary payment recorded.':'Transaction recorded.');
    if(person&&d.get('createSlip')==='on') showSalarySlip(person.id,{month:t.date.slice(0,7),issueDate:t.date,amountPaisa,paidAlready:true});
  }});

  const form=$('#transaction-form'), box=$('#tx-kind');
  if(!form||!box) return;
  const get=name=>form.querySelector(`[name="${name}"]`);
  // Names the currency next to each amount, and asks for the received amount when a transfer changes currency.
  const showCurrencies=()=>{
    const from=accountCurrency(state,get('accountId').value), to=accountCurrency(state,get('toAccountId')?.value), exchange=get('kind').value==='transfer'&&from!==to;
    form.querySelector('label[for="f-amount"]').textContent=`${exchange?'Amount sent':'Amount'} (${from})`;
    const received=$('#tx-received');
    if(received) received.innerHTML=exchange?field(`Amount received (${to})`,'toAmount','number','',amountRules)+'<span class="help">Enter the exact amount that arrived after the exchange.</span>':'';
  };
  const usePerson=()=>{
    const p=state.employees.find(x=>x.id===get('employeeId').value), cur=currencyOf(p), list=state.accounts.filter(a=>currencyOf(a)===cur);
    get('accountId').innerHTML=list.length?list.map(a=>`<option value="${e(a.id)}">${e(accountLabel(a))}</option>`).join(''):`<option value="">Add a ${cur} account first</option>`;
    get('amount').value=salaryDue(p)?inUnits(salaryDue(p)):'';
    showCurrencies();
    form.querySelector('label[for="f-amount"]').textContent=`Amount (${cur})`;
  };
  const build=()=>{
    const k=get('kind').value, last=state.accounts.find(a=>a.id!==state.accounts[0].id)?.id;
    box.innerHTML=`<div class="form-grid">
      ${k==='salary'?select('Team member','employeeId',state.employees.map(x=>[x.id,x.name]),employeeId):''}
      ${select(k==='transfer'?'From':['income','funding'].includes(k)?'Received in':'Paid from','accountId',accounts)}
      ${k==='transfer'?select('To','toAccountId',accounts,last):''}
      ${field('Amount','amount','number','',amountRules)}
      ${k==='transfer'?'<div id="tx-received"></div>':''}
      ${['income','expense'].includes(k)?select('Category','category',CATEGORIES[k].map(c=>[c,c])):''}
      ${['income','expense','funding','drawing'].includes(k)?field({income:'Received from',expense:'Paid to'}[k]||'Owner','party','text','','maxlength="120" placeholder="Optional"'):''}
    </div>
    ${field('Description','description','text','',`maxlength="180" ${['transfer','salary'].includes(k)?'placeholder="Optional"':'required'}`)}
    ${k==='salary'?'<label class="check"><input type="checkbox" name="createSlip" checked>Create a salary slip next</label>':''}
    ${['funding','drawing'].includes(k)?'<p class="help">Owner money changes your cash balance but is not counted as income or an expense.</p>':''}`;
    k==='salary'?usePerson():showCurrencies();
  };
  build();
  form.addEventListener('change',ev=>{
    const name=ev.target.name;
    if(name==='kind'){
      const k=ev.target.value;
      if((k==='salary'&&!state.employees.length)||(k==='transfer'&&state.accounts.length<2)){
        toast(k==='salary'?'Add a team member first.':'A transfer needs at least two accounts.');
        ev.target.value='expense';
      }
      build();
    }
    if(name==='employeeId') usePerson();
    if(name==='toAccountId'||(name==='accountId'&&get('kind').value!=='salary')) showCurrencies();
  });
}

function showAddAccount(){
  if(!canWrite()) return;
  modal('Add account','',`<form>
    ${field('Account name','name','text','','required maxlength="80" placeholder="e.g. Business bank"')}
    <div class="form-grid">
      ${select('Type','type',[['Bank','Bank'],['Cash','Cash'],['Wallet','Digital wallet']])}
      ${select('Currency','currency',currencyOptions())}
    </div>
    ${field('Opening balance','opening','number','0','required min="0" step="0.01" max="1000000000"')}
    <p class="help">The balance before your first recorded transaction. The currency and opening balance cannot be changed later.</p>
    ${formEnd('Add account')}
  </form>`,{submit:async d=>{
    await store.addAccount({name:d.get('name').trim(),type:d.get('type'),openingPaisa:toPaisaOrZero(d.get('opening')),...currencyField(d.get('currency'))});
    closeModal();
    toast('Account added.');
  }});
}

function showAddEmployee(){
  if(!canWrite()) return;
  modal('Add team member','',`<form>
    <div class="form-grid">
      ${field('Full name','name','text','','required maxlength="120"')}
      ${field('Role','role','text','','required maxlength="120"')}
      ${field('Monthly salary','salary','number','',amountRules)}
      ${select('Salary currency','currency',currencyOptions())}
      ${field('Joining date','joined','date',today(),'required')}
      ${field('Email','email','email','','maxlength="254" placeholder="Optional"')}
    </div>
    <p class="help">This is a payroll record. It does not give sign-in access.</p>
    ${formEnd('Add team member')}
  </form>`,{submit:async d=>{
    await store.addEmployee({name:d.get('name').trim(),role:d.get('role').trim(),salaryPaisa:toPaisa(d.get('salary')),...currencyField(d.get('currency')),joined:d.get('joined'),email:d.get('email').trim()});
    closeModal();
    toast('Team member added.');
  }});
}

function showPayment(id){
  const i=state.invoices.find(x=>x.id===id);
  if(!i||!canWrite()||!ensureAccounts()) return;
  const cur=currencyOf(i), due=invoiceDue(i), first=state.accounts.find(a=>currencyOf(a)===cur)||state.accounts[0];
  modal('Record payment',`Invoice #${i.number}, ${i.client}. Balance due ${fullMoney(due,cur)}.`,`<form id="payment-form">
    <div class="form-grid">
      ${select('Received in','accountId',state.accounts.map(a=>[a.id,accountLabel(a)]),first.id)}
      ${field('Date','date','date',today(),`required max="${today()}"`)}
      ${field('Amount received','amount','number','',amountRules)}
      <div id="pay-settles"></div>
    </div>
    ${formEnd('Record payment')}
  </form>`,{submit:async d=>{
    await store.payInvoice(id,{amountPaisa:toPaisa(d.get('amount')),accountId:d.get('accountId'),date:d.get('date'),...(d.get('settled')?{invoicePaisa:toPaisa(d.get('settled'))}:{})});
    closeModal();
    toast('Payment recorded.');
  }});
  const form=$('#payment-form');
  if(!form) return;
  const account=form.querySelector('[name="accountId"]'), amount=form.querySelector('[name="amount"]');
  const showCurrencies=()=>{
    const received=accountCurrency(state,account.value), same=received===cur;
    form.querySelector('label[for="f-amount"]').textContent=`Amount received (${received})`;
    amount.value=same?inUnits(due):'';
    amount.max=same?inUnits(due):'1000000000';
    $('#pay-settles').innerHTML=same?'':field(`Amount settled on the invoice (${cur})`,'settled','number',inUnits(due),`required min="0.01" step="0.01" max="${inUnits(due)}"`);
  };
  account.addEventListener('change',showCurrencies);
  showCurrencies();
}

function showTransactionDetail(id){
  const t=state.transactions.find(x=>x.id===id);
  if(!t) return;
  const reversal=state.reversals.find(r=>r.transactionId===id), inv=state.invoices.find(x=>x.id===t.invoiceId);
  modal(t.description,`${kindNames[t.kind]}, ${fullDate(t.date)}`,`<dl class="pairs">${[
    ['Amount',fullMoney(t.amountPaisa,accountCurrency(state,t.accountId))],
    ...(t.toAmountPaisa?[['Amount received',fullMoney(receivedPaisa(t),accountCurrency(state,t.toAccountId))]]:[]),
    ...(inv?[['Invoice',`#${inv.number}`]]:[]),
    ...(t.invoicePaisa?[['Settled on invoice',inv?fullMoney(t.invoicePaisa,currencyOf(inv)):`${money(t.invoicePaisa)} (invoice deleted)`]]:[]),
    [t.toAccountId?'From':'Account',accountName(t.accountId)],
    ...(t.toAccountId?[['To',accountName(t.toAccountId)]]:[]),
    ['Category',t.category],
    ...(t.party?[['Person or company',t.party]]:[]),
    ...(reversal?[['Status','Reversed'],['Reason',reversal.reason]]:[]),
    ['Reference',t.id]
  ].map(([l,v])=>`<div><dt>${e(l)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>
  ${reversal||!canWrite()?'':`<form class="form-box"><h3>Reverse this entry</h3><p class="help">The entry stays in your records but no longer counts in balances${t.invoiceId?', and the invoice amount becomes due again':''}.</p>
    ${field('Reason','reason','text','','required maxlength="300"')}${formEnd('Reverse entry')}</form>`}`,{submit:async d=>{
    await store.reverseTransaction(id,d.get('reason').trim());
    closeModal();
    toast('Entry reversed.');
  }});
}

function showAddService(){
  if(!canWrite()) return;
  const categories=[...new Set((state.services||DEFAULT_SERVICES).map(s=>s.category))];
  modal('Add service','',`<form>
    <div class="form-grid">
      ${field('Service name','name','text','','required maxlength="120"')}
      ${select('Category','category',categories.map(c=>[c,c]))}
    </div>
    ${field('Description','description','text','','required maxlength="500"')}
    <h3>First package</h3>
    <div class="form-grid">
      ${field('Package name','packageName','text','Standard','required maxlength="120"')}
      ${select('Billing','billing',[['One-time','One-time'],['Monthly','Monthly']])}
      ${field('Price','price','number','',amountRules)}
      ${select('Currency','currency',currencyOptions())}
    </div>
    ${field('What is included','feature','text','','maxlength="200" placeholder="Optional"')}
    ${formEnd('Add service')}
  </form>`,{submit:async d=>{
    const text=k=>d.get(k).trim();
    await store.addService({name:text('name'),category:d.get('category'),description:text('description'),icon:'spark',features:text('feature')?[text('feature')]:[],
      packages:[{name:text('packageName'),description:text('description'),pricePaisa:toPaisa(d.get('price')),...currencyField(d.get('currency')),billing:d.get('billing')}]});
    closeModal();
    toast('Service added.');
  }});
}

function showAudit(){
  modal('Activity log',state.audit.length>60?'The latest 60 actions. A backup contains all of them.':'',state.audit.length?`<ul class="activity">${state.audit.slice(0,60).map(a=>`<li><div><strong>${e(a.action)}</strong><span>${e(a.detail)}</span></div><time>${a.createdAt?shortDate(a.createdAt.slice(0,10)):'Now'}</time></li>`).join('')}</ul>`:empty('No activity yet.','clock'));
}

function confirmMonthlyInvoices(){
  if(!canWrite()) return;
  const month=today().slice(0,7), due=monthlyInvoicesDue(state,month);
  if(!due.length) return toast(`Every active retainer is already invoiced for ${formatMonthYear(month)}.`);
  confirmDialog('Generate monthly invoices',`<p>${plural(due.length,'invoice')} for ${formatMonthYear(month)}:</p><dl class="pairs">${due.map(i=>`<div><dt>${e(i.client)}</dt><dd>${fullMoney(i.amountPaisa,currencyOf(i))}</dd></div>`).join('')}</dl>`,`Create ${plural(due.length,'invoice')}`,async()=>{
    const made=await store.runMonthlyInvoicing(month);
    closeModal();
    toast(`${plural(made.length,'invoice')} created.`);
  },false);
}
function confirmDeleteInvoice(id){
  const i=state.invoices.find(x=>x.id===id);
  if(!i||!canWrite()) return;
  const linked=state.transactions.filter(t=>t.invoiceId===id&&!isReversed(t));
  confirmDialog(`Delete invoice #${i.number}?`,`<p>${e(i.client)}, ${fullMoney(i.amountPaisa,currencyOf(i))}. This cannot be undone.</p>${linked.length?`<p class="warning">${plural(linked.length,'recorded payment')} worth ${fullMoney(linked.reduce((n,t)=>n+settledPaisa(t),0),currencyOf(i))} will be reversed, and account balances will change.</p>`:''}`,'Delete invoice',async()=>{
    await store.deleteInvoice(id);
    closeModal();
    toast(`Invoice #${i.number} deleted.`);
  });
}
function confirmDeleteSlip(id){
  const s=(state.salarySlips||[]).find(x=>x.id===id);
  if(!s||!canWrite()) return;
  const linked=s.transactionId&&!state.reversals.some(r=>r.transactionId===s.transactionId);
  confirmDialog(`Delete salary slip #${s.slipNumber}?`,`<p>${e(s.employeeName)}, ${fullMoney(s.netSalaryPaisa,currencyOf(s))}. This cannot be undone.</p>${linked?'<p class="warning">Its salary payment in the ledger will be reversed.</p>':''}`,'Delete slip',async()=>{
    await store.deleteSalarySlip(id);
    closeModal();
    toast('Salary slip deleted.');
  });
}
function confirmDeleteClient(id){
  const c=(state.clients||[]).find(x=>x.id===id);
  if(!c||!canWrite()) return;
  confirmDialog(`Delete ${c.name}?`,'<p>The client’s invoices and payments are kept.</p>','Delete client',async()=>{
    await store.deleteClient(id);
    closeModal();
    toast('Client deleted.');
  });
}
async function importClients(){
  if(!canWrite()) return;
  for(const {id,...client} of DEFAULT_CLIENTS) if(!state.clients.some(c=>c.name===client.name)) await store.addClient(client);
  toast('Starter clients imported.');
}

/* ---------- Exports ---------- */
function download(name,data,type='text/csv;charset=utf-8'){
  const a=document.createElement('a'), url=URL.createObjectURL(new Blob([data],{type}));
  a.href=url;
  a.download=name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function exportLedger(){
  download(`MetriSolution_Ledger_${today()}.csv`,'\ufeff'+csv([
    ['Company',state.company.name],['Period',PERIODS[period]],['Generated',today()],[],
    ['Date','Type','Description','Person or company','Category','From account','Currency','Amount','To account','Received currency','Amount received','Invoice currency','Settled on invoice','Status','Reference'],
    ...filteredTx().map(t=>{
      const cur=accountCurrency(state,t.accountId), inv=state.invoices.find(i=>i.id===t.invoiceId);
      return [t.date,kindNames[t.kind],t.description,t.party,t.category,accountName(t.accountId),cur,inUnits(t.amountPaisa),
        ...(t.toAccountId?[accountName(t.toAccountId),accountCurrency(state,t.toAccountId),inUnits(receivedPaisa(t))]:['','','']),
        ...(t.invoiceId?[inv?currencyOf(inv):'',inUnits(settledPaisa(t))]:['','']),
        isReversed(t)?'Reversed':'Recorded',t.id];
    })
  ]));
  toast('Ledger exported.');
}
// Every currency gets its own section, so the file never holds a mixed total.
function exportReport(){
  download(`MetriSolution_Report_${today()}.csv`,'\ufeff'+csv([
    ['Company',state.company.name],['Period',PERIODS[period]],['Generated',today()],
    ...currenciesInUse(state).flatMap(cur=>{
      const s=summary(state,period,today(),cur);
      return [[],[`${cur} report`,`Amount (${cur})`],...reportLines(s).map(([l,n])=>[l,inUnits(n)]),['Cash balance today',inUnits(s.balance)],['Unpaid invoices today',inUnits(s.receivables)],
        ...expenseGroups(state,period,cur).map(([l,n])=>[`Expense: ${l}`,inUnits(n)])];
    })
  ]));
  toast('Report exported.');
}

/* ---------- Events ---------- */
const actions={
  'view-currency':(id,b)=>{ viewCurrency=b.dataset.currency; render(); },
  menu:()=>setMenu(!menuOpen),
  'close-modal':closeModal,
  theme:()=>setTheme(!isDark()),
  'set-theme':(id,b)=>setTheme(b.dataset.theme==='dark'),
  'add-transaction':()=>showTransaction(),
  transfer:()=>showTransaction('transfer'),
  'pay-salary':id=>showTransaction('salary',id),
  'view-transaction':showTransactionDetail,
  'add-account':showAddAccount,
  'add-employee':showAddEmployee,
  'create-invoice':()=>showInvoice(),
  'edit-invoice':id=>showInvoice({id}),
  'invoice-with-package':(id,b)=>showInvoice({desc:b.dataset.desc,rate:b.dataset.rate,currency:b.dataset.currency}),
  'create-client-invoice':id=>showInvoice({clientId:id}),
  'view-invoice':viewInvoice,
  'pay-invoice':showPayment,
  'delete-invoice':confirmDeleteInvoice,
  'print-invoice':id=>printDocument(documentOf.invoice(id)),
  'download-invoice-pdf':id=>downloadPdf(documentOf.invoice(id)),
  'download-invoice-html':id=>downloadHtml(documentOf.invoice(id)),
  'run-monthly-invoicing':confirmMonthlyInvoices,
  'add-service':showAddService,
  'filter-service':(id,b)=>{ serviceFilter=b.dataset.category; render(); },
  'add-client':()=>showClient(),
  'edit-client':id=>showClient(id),
  'delete-client':confirmDeleteClient,
  'import-clients':importClients,
  'filter-clients':(id,b)=>{ clientFilter=b.dataset.filter; render(); },
  'create-salary-slip':id=>showSalarySlip(id),
  'view-salary-slip':viewSalarySlip,
  'delete-salary-slip':confirmDeleteSlip,
  'print-salary-slip':id=>printDocument(documentOf.slip(id)),
  'download-salary-slip-pdf':id=>downloadPdf(documentOf.slip(id)),
  'auth-tab-login':()=>{ authTab='login'; resetSent=''; render(); },
  'auth-tab-reset':()=>{ authTab='reset'; resetSent=''; render(); },
  'add-bank':()=>showBank(),
  'edit-bank':index=>showBank(Number(index)),
  'default-bank':index=>makeDefaultBank(Number(index)),
  'delete-bank':index=>deleteBank(Number(index)),
  'auth-tab-create':()=>{ authTab='create'; render(); },
  'toggle-password':(id,b)=>{
    const input=$('#f-password'), show=input.type==='password';
    input.type=show?'text':'password';
    b.innerHTML=icon(show?'eyeoff':'eye');
    b.setAttribute('aria-label',show?'Hide password':'Show password');
  },
  logout:signOut,
  export:exportReport,
  'export-ledger':exportLedger,
  backup:()=>{
    download(`MetriSolution_Backup_${today()}.json`,JSON.stringify({exportedAt:new Date().toISOString(),workspace:state},null,2),'application/json');
    toast('Backup downloaded.');
  },
  print:()=>window.print(),
  audit:showAudit
};

function setTheme(dark){
  safeStorage('metri.theme',dark?'dark':'light');
  revealTheme(()=>{
    applyTheme(dark);
    render();
  });
}
async function signOut(){
  await store.signOut?.().catch(()=>{});
  safeStorage('metri.session','');
  safeStorage('metri.firebase','');
  authTab='login';
  menuOpen=false;
  bindStore(createWorkspaceStore());
  location.hash='#login';
  render();
  toast('Signed out.');
}
// Retainer invoices for the month are created once, when someone who can record entries opens the workspace.
async function createMonthlyInvoices(){
  if(!canWrite()||store.pending) return;
  try{
    const made=await store.runMonthlyInvoicing(null,{automatic:true});
    if(made.length) toast(`${plural(made.length,'monthly invoice')} created for ${formatMonthYear(today().slice(0,7))}.`);
  }catch(err){
    toast('Monthly invoices were not created: '+friendlyError(err),true);
  }
}
function openWorkspace(next,config,workspaceId){
  safeStorage('metri.firebase',JSON.stringify({config,workspaceId}));
  safeStorage('metri.session','authenticated');
  store.destroy?.();
  bindStore(next);
  createMonthlyInvoices();
}

document.addEventListener('click',async ev=>{
  const tab=ev.target.closest('[data-period]');
  if(tab){
    period=tab.dataset.period;
    render();
    return;
  }
  const button=ev.target.closest('[data-action]');
  if(!button) return;
  try{
    await actions[button.dataset.action]?.(button.dataset.id,button);
  }catch(err){
    toast(friendlyError(err),true);
  }
});

document.addEventListener('input',ev=>{
  if(ev.target.id==='tx-search'){
    query=ev.target.value;
    updateTxSearch();
  }
});
document.addEventListener('change',ev=>{
  const x=ev.target;
  if(x.id==='kind-filter') kindFilter=x.value;
  else if(x.id==='account-filter') accountFilter=x.value;
  else if(x.id==='show-reversed') showReversed=x.checked;
  else return;
  render();
});

document.addEventListener('submit',ev=>{
  const form=ev.target;
  if(form.id==='standalone-login-form'){
    ev.preventDefault();
    submitForm(form,async()=>{
      const d=new FormData(form), workspaceId=d.get('workspaceId').trim();
      const config=getSavedConfig()?.config||firebaseConfig;
      const {connectFirebase}=await import('./firebase-service.js');
      const next=await connectFirebase(config,{email:d.get('email').trim(),password:d.get('password'),workspaceId,create:authTab==='create',companyName:d.get('companyName')?.trim()});
      location.hash='#overview';
      openWorkspace(next,config,workspaceId);
    });
  }
  if(form.id==='reset-form'){
    ev.preventDefault();
    submitForm(form,async()=>{
      const email=new FormData(form).get('email').trim(), {sendPasswordReset}=await import('./firebase-service.js');
      await sendPasswordReset(getSavedConfig()?.config||firebaseConfig,email);
      resetSent=email;
      render();
    });
  }
  if(form.id==='company-form'){
    ev.preventDefault();
    submitForm(form,async()=>{
      const d=new FormData(form);
      await store.updateCompany(d.get('companyName').trim(),{...bankForInvoice(state.company),...Object.fromEntries(BANK_FIELDS.map(k=>[k,companyBanks(state.company)[0][k]])),note:d.get('note').trim(),terms:d.get('terms').trim()});
      toast('Company profile saved.');
    });
  }
});

// A wrong workspace ID must be visible before the browser can point at it.
document.addEventListener('invalid',ev=>ev.target.closest?.('details')?.setAttribute('open',''),true);
for(const type of ['keydown','keyup']) document.addEventListener(type,ev=>{
  if(ev.target.id==='f-password'&&ev.getModifierState) $('#caps-hint')?.toggleAttribute('hidden',!ev.getModifierState('CapsLock'));
});
document.addEventListener('keydown',ev=>{
  const dialog=$('#modal-root .modal');
  if((ev.metaKey||ev.ctrlKey)&&ev.key.toLowerCase()==='k'&&!dialog){
    ev.preventDefault();
    $('#global-search')?.focus();
  }
  if(ev.target.id==='global-search'&&ev.key==='Enter'){
    // Search the whole ledger, not only the period on screen.
    query=ev.target.value;
    kindFilter=accountFilter='all';
    period='all';
    ev.target.value='';
    if(getPage()==='transactions') render();
    else location.hash='transactions';
  }
  if(ev.key==='Escape'){
    if(dialog) closeModal();
    else if(menuOpen){
      setMenu(false);
      $('.menu-toggle')?.focus();
    }
  }
  if(ev.key==='Tab'&&dialog){
    const focusable=[...dialog.querySelectorAll('input,select,textarea,button,a[href],summary')].filter(x=>!x.disabled&&x.offsetParent);
    const first=focusable[0], last=focusable.at(-1);
    if(ev.shiftKey&&document.activeElement===first){
      ev.preventDefault();
      last?.focus();
    }else if(!ev.shiftKey&&document.activeElement===last){
      ev.preventDefault();
      first?.focus();
    }
  }
});

window.addEventListener('hashchange',()=>{
  menuOpen=false;
  if($('#modal-root').innerHTML) closeModal();
  render();
  window.scrollTo(0,0);
});
window.addEventListener('online',()=>{
  render();
  toast('Back online.');
});
window.addEventListener('offline',()=>{
  render();
  toast('You are offline. New entries cannot be saved.',true);
});

bindStore(store);

/* ---------- Restore the last session ---------- */
function endStaleSession(){
  safeStorage('metri.session','');
  location.hash='#login';
  render();
}
if(!inNode&&isAuthenticated()){
  const saved=getSavedConfig(), config=saved?.config||firebaseConfig, workspaceId=saved?.workspaceId||'metrisolution';
  import('./firebase-service.js')
    .then(({resumeFirebase})=>resumeFirebase(config,workspaceId))
    // Firebase sign-in ends when the browser closes, so ask to sign in again.
    .then(next=>next?openWorkspace(next,config,workspaceId):endStaleSession())
    .catch(err=>{
      endStaleSession();
      toast(friendlyError(err),true);
    });
}
