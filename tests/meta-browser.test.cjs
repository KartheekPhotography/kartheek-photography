/* Meta check on the real website quote form (Playwright): an ad visit → Build Quotation must give the server the lead source
   and an event id, and the browser Pixel must fire one Lead with the SAME id (so Meta counts the couple once) plus the budget.
   Run after any change to the quote form.   node tests/meta-browser.test.cjs
   (Setup below copied from ui.test.js.) */
/* Browser flow test (Playwright) for the website quote builder, as it works since Dec 2026:
   form rules, no prices before the quote, popups, back-to-top, Build → save + PDF + first email,
   Edit keeps the selections, Submit & Download submits + downloads + closes, failed send, calendar, phone layout.
   Run: node tests/ui.test.js   (serves the site on a local port; /api/quote, /api/quote-pdf and /api/enquiry are mocked) */
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2] || '/tmp';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.pdf': 'application/pdf' };
const srv = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let pass = 0, fail = 0; const t = (n, ok, x = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n} ${x}`); };
const BLOCK = /imagekit|images\.kartheekphotography\.com|googleapis|gstatic|ytimg|youtube|googletagmanager|facebook|fbcdn/;

/* Mock the three website endpoints; record what was sent. */
async function mockApi(page, api, { enquiryStatus = 200 } = {}) {
  await page.route('**/api/quote', async (r) => { const body = JSON.parse(r.request().postData() || '{}'); api.quote.push(body);
    await r.fulfill({ json: { success: true, id: 'q1', token: 'tok', revision: api.quote.length, inactivityDeadline: new Date(Date.now() + 600000).toISOString() } }); });
  await page.route('**/api/quote-pdf', async (r) => { api.pdf.push(r.request().postDataBuffer()); await r.fulfill({ json: { success: true } }); });
  await page.route('**/api/enquiry', async (r) => { if (enquiryStatus !== 200) return r.fulfill({ status: enquiryStatus, json: { success: false, code: 'resend_rejected' } });
    api.enquiry.push(r.request().postDataBuffer()); await r.fulfill({ json: { success: true } }); });
}
const pickDate = async (page) => { await page.click('#dateBtn'); await page.waitForSelector('#dpop:not([hidden])'); await page.click('.dpnav[data-nav="1"]'); await page.locator('.dpday:not(:disabled)').nth(10).click(); };
const pickBudget = async (page) => { const b = page.locator('#budget label:has(input[name=budget])'); if (await page.locator('#budget').isVisible() && await b.count()) await b.nth(2).click(); };

/* Whole form through the 3 steps: date + events, choices + budget (+ album answer), then details */
async function fillSteps(page, { events = ['wedding'], name, phone, city, email = '', album = 'no', before } = {}) {
  page.__asked = false;
  await page.waitForSelector('#evBox .opt'); await pickDate(page);
  for (const k of events) await page.locator(`#evBox label:has(input[data-ev=${k}])`).click();
  await page.click('[data-next="2"]'); if (before) await before(page); await pickBudget(page);
  await page.click('[data-next="3"]');
  if (await page.locator('#albAsk.open').count()) await page.click(album === 'yes' ? '#albYes' : '#albNo');
  await page.fill('#name', name); await page.fill('#phone', phone); await page.fill('#city', city); if (email) await page.fill('#email', email); await page.check('#consent');
}

(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port;
  const browser = await chromium.launch(); const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(BLOCK, r => r.abort());
  await page.addInitScript(() => { window.__fb = []; window.fbq = function () { window.__fb.push([...arguments]); }; window.dataLayer = []; });
  const api = { quote: [], pdf: [], enquiry: [] }; await mockApi(page, api);
  await page.goto(base + '/?utm_source=ig&utm_medium=paid&utm_campaign=Quote%20Builder&utm_content=Best%20reel&fbclid=TESTCLICK123'); await page.waitForSelector('#evBox .opt');
  await fillSteps(page, { events: ['wedding', 'reception', 'engagement', 'haldi'], name: 'Meta Check', phone: '9876543210', city: 'Hyderabad' });
  await page.click('#send'); await page.waitForSelector('#qb.open', { timeout: 20000 }); await page.waitForTimeout(800);
  const create = api.quote.find(q => q.action === 'create') || api.quote[0]; const attr = (create && create.attr) || {};
  const fb = await page.evaluate(() => window.__fb.filter(c => c[0] === 'track' && c[1] === 'Lead'));
  t('server gets lead source (utm + fbclid)', attr.utm_campaign === 'Quote Builder' && attr.fbclid === 'TESTCLICK123', JSON.stringify(attr).slice(0, 200));
  t('server gets a lead event id', /^lead-/.test(attr.eventId || ''), attr.eventId);
  t('browser Pixel fires Lead once', fb.length === 1, JSON.stringify(fb));
  t('Pixel and server share the same id (Meta counts it once)', fb[0] && fb[0][3] && fb[0][3].eventID === attr.eventId, fb[0] && JSON.stringify(fb[0][3]));
  t('budget passed to the Pixel Lead', fb[0] && !!fb[0][2] && 'budget_range' in fb[0][2], fb[0] && JSON.stringify(fb[0][2]));
    t('no page errors', errors.length === 0, errors.join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`); await browser.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
