import {uid,today,addDays,termDays,validateAccount,validateEmployee,validateTransaction,validateInvoice,validateClient,DEFAULT_BANK_INFO,bankForInvoice,bankAccountsPatch,formatMonthYear,validateSalarySlip,currencyOf,currencyField,accountCurrency,settledPaisa,nextInvoiceNumber} from './domain.js';
const KEY='metrisolution.khata.demo.v2';

export const DEFAULT_CLIENTS = [
  {
    id: 'client-fatoyz',
    name: 'FaToyz',
    contactPerson: 'FaToyz Team',
    email: 'fatoyz.team@gmail.com',
    phone: '+92 300 1234567',
    city: 'Karachi',
    type: 'monthly',
    serviceName: 'Whole Brand Management',
    monthlyRatePaisa: 6000000,
    monthlyDiscountPaisa: 0,
    billingDay: 1,
    autoInvoice: true,
    paymentTerms: 'Net 15',
    status: 'active',
    lastInvoicedMonth: today().slice(0, 7)
  },
  {
    id: 'client-yelo',
    name: 'Yelo Beta',
    contactPerson: 'Hamza Farooq',
    email: 'finance@yelobeta.com',
    phone: '+92 300 4829102',
    city: 'Karachi',
    type: 'monthly',
    serviceName: 'Digital Marketing Package MetGrow',
    monthlyRatePaisa: 2500000,
    monthlyDiscountPaisa: 0,
    billingDay: 1,
    autoInvoice: true,
    paymentTerms: 'Net 15',
    status: 'active',
    lastInvoicedMonth: today().slice(0, 7)
  },
  {
    id: 'client-luma',
    name: 'Luma Commerce',
    contactPerson: 'Sara Tariq',
    email: 'accounts@lumacommerce.com',
    phone: '+92 321 9845120',
    city: 'Lahore',
    type: 'one-time',
    serviceName: 'E-Commerce Website Development · Custom Store',
    status: 'active'
  },
  {
    id: 'client-northstar',
    name: 'Northstar Studio',
    contactPerson: 'Bilal Sheikh',
    email: 'billing@northstar.pk',
    phone: '+92 333 5512498',
    city: 'Islamabad',
    type: 'monthly',
    serviceName: 'Website Maintenance Service · Pro Care',
    monthlyRatePaisa: 3200000,
    monthlyDiscountPaisa: 0,
    billingDay: 1,
    autoInvoice: true,
    paymentTerms: 'Net 15',
    status: 'active',
    lastInvoicedMonth: today().slice(0, 7)
  },
  {
    id: 'client-orbit',
    name: 'Orbit Creative',
    contactPerson: 'Usman Ghani',
    email: 'contact@orbitcreative.co',
    phone: '+92 345 7712390',
    city: 'Karachi',
    type: 'one-time',
    serviceName: 'Corporate Multi-Page Website',
    status: 'active'
  }
];

export const DEFAULT_SERVICES = [
  {
    id: 'srv-ai-media',
    name: 'AI Product Image & Video Shoot',
    category: 'AI & Media',
    icon: 'camera',
    description: 'Create professional AI-powered product images and promotional videos for your e-commerce store, social media ads, and brand campaigns with clean backgrounds, premium styling, and high-converting visuals.',
    features: ['AI Product Photography', 'Product Video Creation', 'E-commerce Product Images', 'Shopify Ready Visuals'],
    packages: [
      { name: 'Starter Pack', description: '10 AI Product Photos + 2 Short Video Reels', pricePaisa: 2500000, billing: 'One-time' },
      { name: 'Pro E-Commerce', description: '30 High-res Photos + 5 Promotional Video Reels + Shopify Optimization', pricePaisa: 5500000, billing: 'One-time' },
      { name: 'Enterprise Brand Shoot', description: 'Unlimited Variations + 15 Video Reels + AI Model Retouching', pricePaisa: 12000000, billing: 'One-time' }
    ]
  },
  {
    id: 'srv-web-dev',
    name: 'Website Design & Development',
    category: 'Web Development',
    icon: 'code',
    description: 'Custom, responsive and conversion-focused websites for businesses of all sizes.',
    features: ['Responsive design', 'SEO-friendly code', 'CMS-ready pages', 'Performance optimization'],
    packages: [
      { name: 'Business Landing Page', description: 'Single high-converting landing page with contact form & animations', pricePaisa: 3500000, billing: 'One-time' },
      { name: 'Corporate Multi-Page', description: '5–8 Custom pages, CMS setup, blog, on-page SEO & speed boost', pricePaisa: 7500000, billing: 'One-time' },
      { name: 'Custom Dynamic Portal', description: 'Full-stack dynamic web app, custom database & API integration', pricePaisa: 15000000, billing: 'One-time' }
    ]
  },
  {
    id: 'srv-graphic-design',
    name: 'Graphic Designing',
    category: 'Design & Branding',
    icon: 'palette',
    description: 'Branding, social media visuals, pitch decks and marketing creatives.',
    features: ['Logo concepts', 'Brand style guide', 'Social media posts', 'Marketing collateral'],
    packages: [
      { name: 'Brand Identity Suite', description: 'Primary logo, color system, typography rules & stationery kit', pricePaisa: 2800000, billing: 'One-time' },
      { name: 'Social Media Monthly Pack', description: '20 Custom feed & story designs with brand guidelines', pricePaisa: 3500000, billing: 'Monthly' },
      { name: 'Executive Pitch Deck & Collateral', description: 'Investor pitch deck (15-20 slides) + brochures & marketing kit', pricePaisa: 6500000, billing: 'One-time' }
    ]
  },
  {
    id: 'srv-web-maintenance',
    name: 'Website Maintenance Service',
    category: 'Web Development',
    icon: 'tool',
    description: 'Ongoing updates, backups, security checks and technical support.',
    features: ['Monthly updates', 'Bug fixing', 'Security monitoring', 'Backup checks'],
    packages: [
      { name: 'Essential Care', description: 'Weekly off-site backups, security monitoring & core updates', pricePaisa: 1500000, billing: 'Monthly' },
      { name: 'Pro Care & Optimization', description: 'Daily backups, malware scans, speed audits + 5 dev hours', pricePaisa: 3000000, billing: 'Monthly' },
      { name: 'Enterprise 24/7 Support', description: 'Instant response, 15 dev hours, uptime guarantee & staging server', pricePaisa: 6000000, billing: 'Monthly' }
    ]
  },
  {
    id: 'srv-smm',
    name: 'Social Media Marketing',
    category: 'Digital Marketing',
    icon: 'megaphone',
    description: 'Campaign planning and social media growth for lead generation.',
    features: ['Content calendar', 'Ad campaign support', 'Creative posts', 'Performance reports'],
    packages: [
      { name: 'MetGrow Starter', description: '12 Curated posts, caption copywriting & initial ad setup', pricePaisa: 2500000, billing: 'Monthly' },
      { name: 'MetGrow Pro Scale', description: '24 Posts, 4 short video reels, Meta ad management & bi-weekly reports', pricePaisa: 5000000, billing: 'Monthly' },
      { name: 'MetGrow Dominance', description: 'Daily posting, video production, TikTok + Meta ads & influencer outreach', pricePaisa: 9500000, billing: 'Monthly' }
    ]
  },
  {
    id: 'srv-ecommerce',
    name: 'E-Commerce Website Development',
    category: 'Web Development',
    icon: 'cart',
    description: 'Online stores with product catalogs, checkout flows and admin controls.',
    features: ['Product catalog', 'Cart and checkout', 'Inventory workflow', 'Payment gateway ready'],
    packages: [
      { name: 'Shopify / WooCommerce Standard', description: 'Turnkey online store with 50 products, payment gateways & cart', pricePaisa: 6000000, billing: 'One-time' },
      { name: 'Custom E-Commerce Store', description: 'Custom product builder, multi-currency, advanced shipping & inventory', pricePaisa: 9500000, billing: 'One-time' },
      { name: 'Enterprise Headless / Multi-Vendor', description: 'Next.js storefront, ERP sync, vendor portal & high-volume scaling', pricePaisa: 22000000, billing: 'One-time' }
    ]
  },
  {
    id: 'srv-seo',
    name: 'Search Engine Optimization',
    category: 'Digital Marketing',
    icon: 'search',
    description: 'Technical SEO, on-page improvements and content optimization.',
    features: ['Technical audit', 'Keyword mapping', 'On-page SEO', 'Monthly reporting'],
    packages: [
      { name: 'Local SEO & Technical Fixes', description: 'Google My Business setup, local citations & site speed/error fixes', pricePaisa: 3000000, billing: 'Monthly' },
      { name: 'Organic Growth Campaign', description: 'In-depth keyword targeting, 4 optimized articles & authority backlinks', pricePaisa: 5500000, billing: 'Monthly' },
      { name: 'National Market Domination', description: 'High-intent search capture, PR links, competitor conquesting & reports', pricePaisa: 11000000, billing: 'Monthly' }
    ]
  },
  {
    id: 'srv-mobile-app',
    name: 'Mobile App Development',
    category: 'Software & Apps',
    icon: 'mobile',
    description: 'Android and iOS applications with clean UX and scalable architecture.',
    features: ['React Native ready', 'API integration', 'Push notification ready', 'User-friendly UI'],
    packages: [
      { name: 'Mobile MVP Package', description: 'iOS & Android cross-platform prototype with 5 screens & mock backend', pricePaisa: 14000000, billing: 'One-time' },
      { name: 'Production Mobile App', description: 'Full auth, cloud database, push alerts, in-app payments & store launch', pricePaisa: 28000000, billing: 'One-time' },
      { name: 'Enterprise App Ecosystem', description: 'Real-time WebSocket sync, offline mode, custom backend & admin portal', pricePaisa: 45000000, billing: 'One-time' }
    ]
  },
  {
    id: 'srv-custom-software',
    name: 'Custom Business Software',
    category: 'Software & Apps',
    icon: 'layers',
    description: 'Tailored dashboards, CRM, inventory, ERP and workflow systems.',
    features: ['Admin dashboards', 'Role-based access', 'Reports', 'Cloud database'],
    packages: [
      { name: 'Business Workflow Portal', description: 'Custom internal database, user management & automated email alerts', pricePaisa: 12000000, billing: 'One-time' },
      { name: 'Full Custom Khata & CRM', description: 'Multi-account finance, customer billing, team tracking & reporting', pricePaisa: 25000000, billing: 'One-time' },
      { name: 'Enterprise ERP Suite', description: 'End-to-end business operations, inventory, payroll, multi-branch & API', pricePaisa: 55000000, billing: 'One-time' }
    ]
  }
];

export function emptyState(name='MetriSolution Pvt LTD') {
  return {
    version: 2,
    company: {
      name,
      currency: 'PKR',
      timezone: 'Asia/Karachi',
      bankInfo: { ...DEFAULT_BANK_INFO }
    },
    accounts: [],
    transactions: [],
    reversals: [],
    invoices: [],
    employees: [],
    salarySlips: [],
    clients: [],
    services: structuredClone(DEFAULT_SERVICES),
    audit: []
  };
}

export function demoState() {
  const s = emptyState();
  const month = today().slice(0, 7), day = Number(today().slice(8));
  const date = d => `${month}-${String(Math.min(d, day)).padStart(2, '0')}`;

  s.clients = structuredClone(DEFAULT_CLIENTS);

  s.accounts = [
    { id: 'bank', name: 'United Bank Limited', type: 'Bank', openingPaisa: 16000000 },
    { id: 'cash', name: 'Petty cash', type: 'Cash', openingPaisa: 1250000 },
    { id: 'wallet', name: 'Digital wallet', type: 'Wallet', openingPaisa: 0 }
  ];

  s.employees = [
    { id: 'team-1', name: 'Areeb Khan', role: 'Full stack developer', salaryPaisa: 4500000, email: '', joined: date(1) },
    { id: 'team-2', name: 'Hira Ahmed', role: 'UI/UX designer', salaryPaisa: 3500000, email: '', joined: date(1) },
    { id: 'team-3', name: 'Daniyal Ali', role: 'Marketing associate', salaryPaisa: 2500000, email: '', joined: date(1) }
  ];

  s.invoices = [
    {
      id: 'inv-0230',
      number: '0230',
      clientId: 'client-yelo',
      client: 'Yelo Beta',
      email: 'finance@yelobeta.com',
      title: 'Digital Marketing Package MetGrow',
      subtotalPaisa: 2500000,
      discountPaisa: 0,
      amountPaisa: 2500000,
      paidPaisa: 1250000,
      issued: date(1),
      due: date(28),
      paymentTerms: 'Net 15',
      isMonthlyRecurring: true,
      revision: 1,
      items: [
        { description: 'Digital Marketing Package MetGrow', quantity: 1, ratePaisa: 2500000, amountPaisa: 2500000 }
      ],
      bankInfo: { ...DEFAULT_BANK_INFO }
    },
    {
      id: 'inv-1',
      number: 'MS-SAMPLE-001',
      clientId: 'client-luma',
      client: 'Luma Commerce',
      email: 'accounts@lumacommerce.com',
      title: 'Storefront development',
      subtotalPaisa: 10000000,
      discountPaisa: 0,
      amountPaisa: 10000000,
      paidPaisa: 6500000,
      issued: date(1),
      due: date(12),
      paymentTerms: 'Net 15',
      revision: 1,
      items: [
        { description: 'E-Commerce Website Development · Custom Store', quantity: 1, ratePaisa: 10000000, amountPaisa: 10000000 }
      ]
    },
    {
      id: 'inv-2',
      number: 'MS-SAMPLE-002',
      clientId: 'client-northstar',
      client: 'Northstar Studio',
      email: '',
      title: 'Website maintenance',
      subtotalPaisa: 3200000,
      discountPaisa: 0,
      amountPaisa: 3200000,
      paidPaisa: 3200000,
      issued: date(2),
      due: date(15),
      paymentTerms: 'Net 15',
      isMonthlyRecurring: true,
      revision: 1,
      items: [
        { description: 'Pro Care & Optimization Monthly Maintenance', quantity: 1, ratePaisa: 3200000, amountPaisa: 3200000 }
      ]
    },
    {
      id: 'inv-3',
      number: 'MS-SAMPLE-003',
      clientId: 'client-orbit',
      client: 'Orbit Creative',
      email: '',
      title: 'Brand website · final milestone',
      subtotalPaisa: 7500000,
      discountPaisa: 0,
      amountPaisa: 7500000,
      paidPaisa: 0,
      issued: date(10),
      due: `${month}-25`,
      paymentTerms: 'Net 30',
      revision: 0,
      items: [
        { description: 'Corporate Multi-Page Website Design & Development', quantity: 1, ratePaisa: 7500000, amountPaisa: 7500000 }
      ]
    }
  ];

  const add = (id, kind, amount, d, description, category, party, accountId = 'bank', extra = {}) =>
    s.transactions.push({
      id,
      kind,
      amountPaisa: amount * 100,
      date: date(d),
      description,
      category,
      party,
      accountId,
      toAccountId: '',
      employeeId: '',
      invoiceId: '',
      createdAt: `${date(d)}T09:00:00.000Z`,
      createdBy: 'demo-owner',
      ...extra
    });

  add('sample-1', 'funding', 50000, 1, 'Working capital contribution', 'Owner contribution', 'Sample owner');
  add('sample-2', 'expense', 30000, 2, 'Office rent · current month', 'Office & rent', 'Office landlord');
  add('sample-3', 'income', 45000, 3, 'Landing page milestone', 'Web development', 'Pixel Foundry');
  add('sample-4', 'expense', 7000, 4, 'Design and development tools', 'Software & subscriptions', 'Software providers');
  add('sample-5', 'income', 65000, 5, 'Storefront project · part payment', 'Invoice payment', 'Luma Commerce', 'bank', { invoiceId: 'inv-1' });
  add('sample-6', 'expense', 12000, 6, 'Campaign creative production', 'Marketing', 'Creative partner');
  add('sample-7', 'salary', 45000, 7, 'Developer salary · current month', 'Salary payment', 'Areeb Khan', 'bank', { employeeId: 'team-1' });
  add('sample-8', 'income', 90000, 8, 'Business website delivery', 'Web development', 'Atlas Services');
  add('sample-9', 'transfer', 8000, 9, 'Replenish petty cash', 'Account transfer', 'Internal', 'bank', { toAccountId: 'cash' });
  add('sample-10', 'expense', 4500, 10, 'Office internet and utilities', 'Utilities', 'Utility providers', 'cash');
  add('sample-11', 'drawing', 10000, 11, 'Owner withdrawal', 'Owner withdrawal', 'Sample owner');
  add('sample-12', 'salary', 18000, 12, 'Designer salary · partial payment', 'Salary payment', 'Hira Ahmed', 'bank', { employeeId: 'team-2' });
  add('sample-13', 'expense', 9800, 13, 'Office peripherals', 'Equipment', 'Equipment supplier');
  add('sample-14', 'income', 32000, 14, 'Monthly maintenance payment', 'Invoice payment', 'Northstar Studio', 'bank', { invoiceId: 'inv-2' });
  add('sample-15', 'income', 12500, 15, 'Digital Marketing Package MetGrow · part payment', 'Invoice payment', 'Yelo Beta', 'bank', { invoiceId: 'inv-0230' });

  s.salarySlips = [
    {
      id: 'slip-sample-1',
      slipNumber: 'MS-PAY-' + month.replace('-', '') + '-001',
      employeeId: 'team-1',
      employeeName: 'Areeb Khan',
      role: 'Full stack developer',
      month,
      periodLabel: formatMonthYear(month),
      issueDate: date(7),
      paymentDate: date(7),
      paymentMode: 'Bank Transfer',
      accountId: 'bank',
      accountName: 'United Bank Limited',
      deductFromAccount: true,
      transactionId: 'sample-7',
      basicPaisa: 4000000,
      medicalPaisa: 300000,
      conveyancePaisa: 200000,
      bonusPaisa: 0,
      otherAllowancePaisa: 0,
      grossPaisa: 4500000,
      taxPaisa: 0,
      advancePaisa: 0,
      leavesPaisa: 0,
      otherDeductionPaisa: 0,
      totalDeductionsPaisa: 0,
      netSalaryPaisa: 4500000,
      notes: 'Monthly developer salary credited via online bank transfer.',
      createdAt: new Date().toISOString()
    },
    {
      id: 'slip-sample-2',
      slipNumber: 'MS-PAY-202609-002',
      employeeId: 'team-3',
      employeeName: 'Daniyal Ali',
      role: 'Marketing associate',
      month: '2026-09',
      periodLabel: 'September 2026',
      issueDate: '2026-09-30',
      paymentDate: '2026-09-30',
      paymentMode: 'Bank Transfer',
      accountId: '',
      accountName: 'United Bank Limited',
      deductFromAccount: false,
      transactionId: '',
      basicPaisa: 2200000,
      medicalPaisa: 200000,
      conveyancePaisa: 100000,
      bonusPaisa: 0,
      otherAllowancePaisa: 0,
      grossPaisa: 2500000,
      taxPaisa: 0,
      advancePaisa: 0,
      leavesPaisa: 0,
      otherDeductionPaisa: 0,
      totalDeductionsPaisa: 0,
      netSalaryPaisa: 2500000,
      notes: 'Historical digital pay slip issued for record and documentation purposes.',
      createdAt: new Date().toISOString()
    }
  ];

  s.audit = [{
    id: 'sample-audit',
    action: 'Sample workspace loaded',
    detail: 'MetriSolution Company Khata loaded with official services, packages, and sample accounts.',
    createdAt: new Date().toISOString(),
    createdBy: 'demo-owner'
  }];

  return s;
}

// An invoice can be paid into an account of another currency. The account records the money
// actually received; invoicePaisa records how much of the invoice that settles.
export function prepareReceipt(state, invoice, t) {
  if (accountCurrency(state, t.accountId) === currencyOf(invoice)) delete t.invoicePaisa;
  else if (!Number.isSafeInteger(t.invoicePaisa) || t.invoicePaisa <= 0) {
    throw new Error(`Enter how much of the ${currencyOf(invoice)} invoice this payment settles.`);
  }
  return t;
}

export function assertInvoiceNumberFree(state, number, ownId) {
  if (state.invoices.some(i => i.id !== ownId && i.number?.toLowerCase() === number.toLowerCase())) {
    throw new Error(`Invoice number ${number} is already used. Choose another number.`);
  }
}

// The money received with a new invoice goes to an account in the invoice's currency.
export function depositAccount(state, invoice, accountId) {
  const currency = currencyOf(invoice);
  const account = accountId
    ? state.accounts.find(a => a.id === accountId)
    : state.accounts.find(a => currencyOf(a) === currency);
  if (!account || currencyOf(account) !== currency) {
    throw new Error(`Add a ${currency} account first, or save with 0 paid and use Record payment.`);
  }
  return account;
}

export function assertCurrencyUnchanged(invoice, updates) {
  if (invoice.paidPaisa > 0 && currencyOf({ ...invoice, ...updates }) !== currencyOf(invoice)) {
    throw new Error('The currency cannot change after a payment has been recorded.');
  }
}

// Retainer invoices still to be issued for a month. The automatic run also skips clients already billed
// this month, so an invoice that was deleted on purpose does not come back by itself.
export function monthlyInvoicesDue(state, month, automatic = false) {
  const issued = `${month}-01`, monthName = formatMonthYear(month), invoices = [...(state.invoices || [])], due = [];
  for (const client of state.clients || []) {
    if (client.type !== 'monthly' || client.status !== 'active' || client.autoInvoice === false) continue;
    if (automatic && client.lastInvoicedMonth === month) continue;
    if (invoices.some(i => i.issued?.startsWith(month) &&
      (i.clientId === client.id || i.client?.trim().toLowerCase() === client.name.trim().toLowerCase()))) continue;
    const rate = client.monthlyRatePaisa || 0, discount = client.monthlyDiscountPaisa || 0;
    if (rate - discount <= 0) continue;
    const service = client.serviceName || 'Monthly Retainer Service', paymentTerms = client.paymentTerms || 'Net 15';
    const invoice = {
      id: uid(),
      number: nextInvoiceNumber(invoices),
      clientId: client.id,
      client: client.name,
      email: client.email || '',
      phone: client.phone || '',
      title: `Monthly Retainer: ${service} (${monthName})`.slice(0, 180),
      subtotalPaisa: rate,
      discountPaisa: discount,
      amountPaisa: rate - discount,
      paidPaisa: 0,
      issued,
      // A bill created late in its month must not be overdue on arrival.
      due: addDays(issued.slice(0, 7) === today().slice(0, 7) ? today() : issued, termDays(paymentTerms)),
      paymentTerms,
      ...currencyField(client.currency),
      isMonthlyRecurring: true,
      revision: 0,
      items: [{ description: `${service} · Monthly Retainer (${monthName})`, quantity: 1, ratePaisa: rate, amountPaisa: rate }],
      bankInfo: bankForInvoice(state.company, currencyOf(client))
    };
    invoices.push(invoice);
    due.push(invoice);
  }
  return due;
}

export function loadDemo() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s.version === 2 && Array.isArray(s.accounts) && Array.isArray(s.transactions)) {
        if (!s.services || !s.services.length) s.services = structuredClone(DEFAULT_SERVICES);
        if (!s.salarySlips) s.salarySlips = [];
        return s;
      }
    }
  } catch {}
  return demoState();
}

export class DemoStore {
  constructor() {
    this.mode = 'demo';
    this.role = 'owner';
    this.user = { uid: 'demo-owner', email: 'Demo workspace' };
    this.state = loadDemo();
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    fn(this.state);
    return () => this.listeners.delete(fn);
  }

  async mutate(action, detail, change) {
    const next = structuredClone(this.state);
    change(next);
    next.audit.unshift({
      id: uid(),
      action,
      detail,
      createdAt: new Date().toISOString(),
      createdBy: this.user.uid
    });
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      throw new Error('Browser storage is full or unavailable. Export a backup before continuing.');
    }
    this.state = next;
    this.listeners.forEach(f => f(this.state));
  }

  async addAccount(a) {
    validateAccount(a);
    return this.mutate('Account created', a.name, s => s.accounts.push({ ...a, id: uid() }));
  }

  async addEmployee(e) {
    validateEmployee(e);
    return this.mutate('Team member added', e.name, s => s.employees.push({ ...e, id: uid() }));
  }

  async addTransaction(t) {
    validateTransaction(t, this.state);
    if (t.invoiceId) throw new Error('Use Record payment from the invoice.');
    return this.mutate('Transaction recorded', t.description, s => s.transactions.push({
      ...t,
      id: uid(),
      createdAt: new Date().toISOString(),
      createdBy: this.user.uid
    }));
  }

  async addInvoice(i, depositAccountId = '') {
    validateInvoice(i);
    const invoiceNum = i.number?.trim() || ('MS-' + uid().slice(0, 8).toUpperCase());
    const invId = uid();
    const paid = i.paidPaisa || 0;
    assertInvoiceNumberFree(this.state, invoiceNum);
    const account = paid > 0 ? depositAccount(this.state, i, depositAccountId) : null;
    await this.mutate('Invoice created', `${invoiceNum} · ${i.client}`, s => {
      s.invoices.push({
        ...i,
        id: invId,
        number: invoiceNum,
        paidPaisa: paid,
        revision: paid > 0 ? 1 : 0
      });
      if (paid > 0) {
        s.transactions.push({
          id: uid(),
          kind: 'income',
          amountPaisa: paid,
          // An invoice may be issued ahead of time; the money cannot be.
          date: i.issued < today() ? i.issued : today(),
          description: `${invoiceNum} · ${i.title} · Advance deposit`.slice(0, 180),
          category: 'Invoice payment',
          party: i.client,
          accountId: account.id,
          toAccountId: '',
          employeeId: '',
          invoiceId: invId,
          createdAt: new Date().toISOString(),
          createdBy: this.user.uid
        });
      }
    });
    return invId;
  }

  async payInvoice(id, payment) {
    const inv = this.state.invoices.find(i => i.id === id);
    if (!inv) throw new Error('Invoice not found.');
    const t = {
      ...payment,
      kind: 'income',
      invoiceId: id,
      party: inv.client,
      category: 'Invoice payment',
      description: `${inv.number} · ${inv.title}`.slice(0, 180),
      employeeId: '',
      toAccountId: ''
    };
    prepareReceipt(this.state, inv, t);
    validateTransaction(t, this.state);
    if (settledPaisa(t) > inv.amountPaisa - inv.paidPaisa) throw new Error('Payment exceeds the outstanding amount.');
    return this.mutate('Invoice payment', inv.number, s => {
      s.invoices.find(i => i.id === id).paidPaisa += settledPaisa(t);
      s.transactions.push({
        ...t,
        id: uid(),
        createdAt: new Date().toISOString(),
        createdBy: this.user.uid
      });
    });
  }

  async updateInvoice(id, updates) {
    const inv = this.state.invoices.find(i => i.id === id);
    if (!inv) throw new Error('Invoice not found.');
    validateInvoice(updates);
    assertCurrencyUnchanged(inv, updates);
    if (updates.number && updates.number !== inv.number) assertInvoiceNumberFree(this.state, updates.number, id);
    if (updates.amountPaisa < (inv.paidPaisa || 0)) {
      throw new Error('Invoice total cannot be less than the amount already paid.');
    }
    return this.mutate('Invoice updated', `${updates.number || inv.number} · ${updates.client}`, s => {
      const idx = s.invoices.findIndex(i => i.id === id);
      if (idx !== -1) {
        s.invoices[idx] = {
          ...s.invoices[idx],
          ...updates,
          id,
          paidPaisa: inv.paidPaisa || 0,
          revision: (inv.revision || 0) + 1
        };
      }
    });
  }

  async deleteInvoice(id) {
    const inv = this.state.invoices.find(i => i.id === id);
    if (!inv) throw new Error('Invoice not found.');
    return this.mutate('Invoice deleted', `${inv.number} · ${inv.client}`, s => {
      s.invoices = s.invoices.filter(i => i.id !== id);
      const linked = s.transactions.filter(t => t.invoiceId === id && !s.reversals.some(r => r.transactionId === t.id));
      for (const t of linked) {
        s.reversals.push({
          transactionId: t.id,
          reason: `Reversed upon deleting Invoice #${inv.number}`,
          createdBy: this.user.uid,
          createdAt: new Date().toISOString()
        });
      }
    });
  }

  async reverseTransaction(id, reason) {
    const t = this.state.transactions.find(t => t.id === id);
    if (!t || this.state.reversals.some(r => r.transactionId === id)) throw new Error('Entry is already reversed or unavailable.');
    if (!reason?.trim() || reason.length > 300) throw new Error('Add a reversal reason (1–300 characters).');
    return this.mutate('Transaction reversed', `${t.description}: ${reason}`, s => {
      s.reversals.push({ transactionId: id, reason, createdBy: this.user.uid, createdAt: new Date().toISOString() });
      if (t.invoiceId) {
        const inv = s.invoices.find(i => i.id === t.invoiceId);
        if (inv) inv.paidPaisa -= settledPaisa(t);
      }
    });
  }

  async addClient(client) {
    validateClient(client);
    const id = client.id || ('client-' + uid().slice(0, 8));
    return this.mutate('Client added', `${client.name} · ${client.type}`, s => {
      s.clients = s.clients || [];
      s.clients.push({
        ...client,
        id,
        status: client.status || 'active',
        createdAt: new Date().toISOString()
      });
    });
  }

  async updateClient(id, patch) {
    const c = (this.state.clients || []).find(c => c.id === id);
    if (!c) throw new Error('Client not found.');
    validateClient({ ...c, ...patch });
    return this.mutate('Client updated', c.name, s => {
      const idx = s.clients.findIndex(x => x.id === id);
      if (idx !== -1) {
        s.clients[idx] = { ...s.clients[idx], ...patch };
      }
    });
  }

  async deleteClient(id) {
    const c = (this.state.clients || []).find(c => c.id === id);
    if (!c) throw new Error('Client not found.');
    return this.mutate('Client removed', c.name, s => {
      s.clients = (s.clients || []).filter(x => x.id !== id);
    });
  }

  async runMonthlyInvoicing(targetMonth = null, { automatic = false } = {}) {
    const month = targetMonth || today().slice(0, 7);
    const due = monthlyInvoicesDue(this.state, month, automatic);
    if (!due.length) return [];
    await this.mutate('Monthly invoices generated', `${due.length} for ${formatMonthYear(month)}`, s => {
      for (const invoice of due) {
        s.invoices.push(invoice);
        s.clients.find(c => c.id === invoice.clientId).lastInvoicedMonth = month;
      }
    });
    return due;
  }

  async addService(service) {
    if (!service.name?.trim() || !service.category?.trim()) throw new Error('Service name and category are required.');
    return this.mutate('Service added', service.name, s => {
      s.services = s.services || structuredClone(DEFAULT_SERVICES);
      s.services.push({ ...service, id: 'srv-' + uid().slice(0, 8) });
    });
  }

  async updateCompany(name, bankInfo = null) {
    if (!name?.trim() || name.length > 100) throw new Error('Enter a company name of 1–100 characters.');
    return this.mutate('Company updated', name, s => {
      s.company.name = name;
      if (bankInfo) s.company.bankInfo = { ...(s.company.bankInfo || DEFAULT_BANK_INFO), ...bankInfo };
    });
  }

  async saveBankAccounts(list, detail) {
    const patch = bankAccountsPatch(this.state.company, list);
    return this.mutate('Bank accounts updated', detail, s => { Object.assign(s.company, patch); });
  }

  async addSalarySlip(slip) {
    validateSalarySlip(slip, this.state);
    const id = uid();
    const fullSlip = {
      ...slip,
      id,
      createdAt: new Date().toISOString()
    };

    await this.mutate('Salary slip generated', `${fullSlip.slipNumber} · ${fullSlip.employeeName}`, s => {
      s.salarySlips = s.salarySlips || [];
      if (fullSlip.deductFromAccount) {
        const txId = uid();
        fullSlip.transactionId = txId;
        const acc = s.accounts.find(a => a.id === fullSlip.accountId);
        fullSlip.accountName = acc ? acc.name : '';
        s.transactions.push({
          id: txId,
          kind: 'salary',
          amountPaisa: fullSlip.netSalaryPaisa,
          date: fullSlip.issueDate || today(),
          description: `Salary Slip ${fullSlip.slipNumber} · ${fullSlip.employeeName} (${fullSlip.periodLabel || fullSlip.month})`.slice(0, 180),
          category: 'Salary payment',
          party: fullSlip.employeeName,
          accountId: fullSlip.accountId,
          toAccountId: '',
          employeeId: fullSlip.employeeId,
          invoiceId: '',
          salarySlipId: id,
          createdAt: new Date().toISOString(),
          createdBy: this.user.uid
        });
      }
      s.salarySlips.push(fullSlip);
    });
    return id;
  }

  async deleteSalarySlip(id) {
    const slip = (this.state.salarySlips || []).find(s => s.id === id);
    if (!slip) throw new Error('Salary slip not found.');
    return this.mutate('Salary slip removed', `${slip.slipNumber} · ${slip.employeeName}`, s => {
      s.salarySlips = (s.salarySlips || []).filter(x => x.id !== id);
      if (slip.transactionId && !s.reversals.some(r => r.transactionId === slip.transactionId)) {
        s.reversals.push({
          transactionId: slip.transactionId,
          reason: `Reversed upon deleting Salary Slip #${slip.slipNumber}`,
          createdBy: this.user.uid,
          createdAt: new Date().toISOString()
        });
      }
    });
  }

  async reset(empty = false) {
    const next = empty ? emptyState() : demoState();
    localStorage.setItem(KEY, JSON.stringify(next));
    this.state = next;
    this.listeners.forEach(f => f(this.state));
  }

  destroy() {
    this.listeners.clear();
  }
}
