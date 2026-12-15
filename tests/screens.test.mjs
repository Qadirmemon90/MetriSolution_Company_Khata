import test from 'node:test';
import assert from 'node:assert/strict';

test('all screens, services, invoice generator and portal authentication lock render correctly', async () => {
  const nodes = new Map(['#app', '#modal-root', '#toast-root'].map(k => [k, { innerHTML: '' }]));
  const docListeners = {}, winListeners = {}, data = new Map(), classes = new Set();
  data.set('metri.session', 'authenticated');
  globalThis.localStorage = { getItem: k => data.get(k) || null, setItem: (k, v) => data.set(k, v) };
  globalThis.document = {
    querySelector: s => nodes.get(s) || null,
    body: {
      style: {},
      classList: {
        add: c => classes.add(c),
        contains: c => classes.has(c),
        toggle: c => classes.has(c) ? classes.delete(c) : classes.add(c)
      }
    },
    addEventListener: (n, fn) => docListeners[n] = fn,
    activeElement: null
  };
  Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
  globalThis.location = { hash: '' };
  globalThis.window = { addEventListener: (n, fn) => winListeners[n] = fn, scrollTo: () => {} };
  globalThis.requestAnimationFrame = fn => fn();

  await import('../dist/app.js');

  const routes = [
    ['overview', 'Financial overview'],
    ['transactions', 'Transactions'],
    ['accounts', 'Company accounts'],
    ['invoices', 'Invoices &amp; receivables'],
    ['clients', 'Clients &amp; Monthly Retainers'],
    ['services', 'Services &amp; Packages'],
    ['team', 'Team &amp; payroll'],
    ['reports', 'Business reports'],
    ['settings', 'Workspace settings']
  ];

  for (const [route, title] of routes) {
    location.hash = '#' + route;
    winListeners.hashchange();
    const html = nodes.get('#app').innerHTML;
    assert.ok(html.includes(title), route);
    assert.ok(!html.includes('Demo workspace'), route);
    assert.ok(html.includes('Cloud workspace') || html.includes('Company workspace'), route);
    assert.ok(!html.includes('NaN'), route);
    assert.ok(!html.includes('PKR undefined'), route);
  }

  // Verify Services & Packages content
  location.hash = '#services';
  winListeners.hashchange();
  const servicesHtml = nodes.get('#app').innerHTML;
  assert.ok(servicesHtml.includes('AI Product Image &amp; Video Shoot'), 'AI Product service present');
  assert.ok(servicesHtml.includes('Website Design &amp; Development'), 'Website design service present');
  assert.ok(servicesHtml.includes('E-Commerce Website Development'), 'Ecommerce service present');
  assert.ok(servicesHtml.includes('Social Media Marketing'), 'SMM service present');

  // Verify Team & Digital Salary Slip system
  location.hash = '#team';
  winListeners.hashchange();
  const teamHtml = nodes.get('#app').innerHTML;
  assert.ok(teamHtml.includes('Digital Salary Slips'), 'Digital Salary Slips section present on team page');
  assert.ok(teamHtml.includes('Create salary slip'), 'Create salary slip action button present');
  assert.ok(teamHtml.includes('MS-PAY-'), 'Seeded salary slips rendered in table');

  // Verify Dialogs
  for (const action of ['add-account', 'add-employee', 'connect', 'audit', 'create-invoice', 'add-service', 'add-client', 'create-salary-slip']) {
    await docListeners.click({ target: { closest: s => s === '[data-action]' ? { dataset: { action } } : null } });
    assert.ok(nodes.get('#modal-root').innerHTML.includes('role="dialog"'), action);
  }

  // Verify Salary Slip Modal
  await docListeners.click({ target: { closest: s => s === '[data-action]' ? { dataset: { action: 'view-salary-slip', id: 'slip-sample-1' } } : null } });
  const salarySlipModalHtml = nodes.get('#modal-root').innerHTML;
  assert.ok(salarySlipModalHtml.includes('SALARY SLIP'), 'Salary slip modal rendered');
  assert.ok(salarySlipModalHtml.includes('Areeb Khan'), 'Employee name on salary slip');
  assert.ok(salarySlipModalHtml.includes('CONFIDENTIAL PAYSLIP'), 'Confidential badge on salary slip');
  assert.ok(salarySlipModalHtml.includes('Download PDF'), 'Download PDF button present on salary slip');
  assert.ok(salarySlipModalHtml.includes('Print / System PDF'), 'Print button present on salary slip');

  // Verify Dynamic Invoice Note and Bank Details (matching user's screenshot)
  await docListeners.click({ target: { closest: s => s === '[data-action]' ? { dataset: { action: 'view-invoice', id: 'inv-0230' } } : null } });
  const invoiceModalHtml = nodes.get('#modal-root').innerHTML;
  assert.ok(invoiceModalHtml.includes('United Bank Limited'), 'Bank name in dynamic invoice');
  assert.ok(invoiceModalHtml.includes('AbdulQadir'), 'Account title in dynamic invoice');
  assert.ok(invoiceModalHtml.includes('0891302212516'), 'Account number in dynamic invoice');
  assert.ok(invoiceModalHtml.includes('Invoice Number (#0230)'), 'Dynamic verification note with #0230');
  assert.ok(invoiceModalHtml.includes('data-action="edit-invoice"'), 'Edit invoice button in modal');
  assert.ok(invoiceModalHtml.includes('data-action="delete-invoice"'), 'Delete invoice button in modal');

  // Verify Invoices Screen has Edit and Delete row buttons
  location.hash = '#invoices';
  winListeners.hashchange();
  const invoicesHtml = nodes.get('#app').innerHTML;
  assert.ok(invoicesHtml.includes('data-action="edit-invoice"'), 'Edit invoice action in table row');
  assert.ok(invoicesHtml.includes('data-action="delete-invoice"'), 'Delete invoice action in table row');

  // Verify Edit Invoice Modal
  await docListeners.click({ target: { closest: s => s === '[data-action]' ? { dataset: { action: 'edit-invoice', id: 'inv-0230' } } : null } });
  const editModalHtml = nodes.get('#modal-root').innerHTML;
  assert.ok(editModalHtml.includes('Edit Invoice #0230'), 'Edit invoice modal title rendered');
  assert.ok(editModalHtml.includes('Update Invoice'), 'Update Invoice submit button rendered');
  assert.ok(editModalHtml.includes('Yelo Beta'), 'Client name prefilled in edit invoice modal');

  // Verify Delete Invoice Confirmation Modal
  await docListeners.click({ target: { closest: s => s === '[data-action]' ? { dataset: { action: 'delete-invoice', id: 'inv-0230' } } : null } });
  const deleteModalHtml = nodes.get('#modal-root').innerHTML;
  assert.ok(deleteModalHtml.includes('Delete Invoice #0230?'), 'Delete confirmation prompt rendered');
  assert.ok(deleteModalHtml.includes('confirm-delete-invoice'), 'Confirm delete button rendered');

  // Verify Portal Lock (Without login, portal cannot be accessed)
  data.delete('metri.session');
  location.hash = '#overview';
  winListeners.hashchange();
  const lockedHtml = nodes.get('#app').innerHTML;
  assert.ok(lockedHtml.includes('standalone-login-form'), 'portal is locked when unauthenticated');
  assert.ok(lockedHtml.includes('Sign in to your company'), 'shows sign in screen when unauthenticated');
  assert.ok(!lockedHtml.includes('Sign In with Demo Account'), 'demo access button is removed');
  assert.ok(!lockedHtml.includes('demo-login'), 'demo login action is removed');
  assert.ok(lockedHtml.includes('Secured with Firebase Authentication'), 'shows secure Firebase notice');
});
