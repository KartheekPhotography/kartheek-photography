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

(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port;
  const browser = await chromium.launch(); const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(BLOCK, r => r.abort());
  const api = { quote: [], pdf: [], enquiry: [] }; await mockApi(page, api);
  await page.goto(base); await page.waitForSelector('#evBox .opt');

  /* back-to-top hides for every popup and comes back after */
  const topButton = page.locator('#backToTop'), topShown = () => topButton.evaluate(el => el.classList.contains('is-visible'));
  await page.evaluate(() => window.scrollTo(0, 900)); await page.waitForTimeout(150);
  t('back-to-top appears after scrolling', await topShown());
  for (const [id, name] of [['#lb', 'photo lightbox'], ['#vb', 'video popup']]) {
    await page.evaluate((s) => document.querySelector(s).classList.add('open'), id); await page.waitForTimeout(400);
    t(`back-to-top hides for ${name}`, !(await topShown()));
    await page.evaluate((s) => document.querySelector(s).classList.remove('open'), id); await page.waitForTimeout(700);
    t(`back-to-top returns after ${name} closes`, await topShown());
  }

  const chip = k => page.locator(`#evBox input[data-ev=${k}]`);
  const tick = k => page.locator(`#evBox label:has(input[data-ev=${k}])`).click();
  const panel = k => page.locator(`.panel[data-ev=${k}]`);
  const NO_PRICE = (s) => !/₹|\bINR\b|\bRs\.?\s?\d|\d{2},\d{3}/.test(s);

  /* no prices on the form */
  t('no price on the form', NO_PRICE(await page.locator('#enqForm').innerText()));
  t('button label', (await page.locator('#send').innerText()) === 'Build Quotation');

  /* validation: errors next to each field, no popup, nothing sent */
  await page.click('#send');
  t('inline errors, no popup, nothing sent', (await page.locator('#enqForm .field-error').count()) >= 5 && !(await page.locator('#qb.open').count()) && api.quote.length === 0);
  t('email is required', /email address/i.test(await page.locator('#enqForm').innerText()));
  await page.fill('#phone', '0 12345 67890'); await page.click('#send');
  t('wrong number: clear message, nothing sent', /check your mobile number/i.test(await page.locator('#enqForm').innerText()) && api.quote.length === 0);
  await page.fill('#phone', '+1 (617) 513-6465'); await page.locator('#phone').blur();
  t('US number typed with brackets and dashes becomes +16175136465', (await page.inputValue('#phone')) === '+16175136465', await page.inputValue('#phone'));

  await page.fill('#name', 'Raghavi Reddy'); await page.fill('#phone', '9876543210'); await page.fill('#city', 'Hyderabad'); await page.fill('#email', 'raghavi@example.com'); await page.check('#consent');

  /* Engagement: nothing preselected; Essential / Signature describe the team */
  await tick('engagement');
  t('engagement: nothing preselected', (await panel('engagement').locator('input:checked').count()) === 0);
  await page.click('#send');
  t('engagement needs a choice', /coverage option for Engagement/.test(await page.locator('#enqForm').innerText()));
  await panel('engagement').locator('label:has-text("Essential")').click();
  t('Essential: 2-person team, suggests Signature for 200+ guests', /team of 2 professionals/.test(await panel('engagement').innerText()) && /200\+ guests/.test(await panel('engagement').innerText()));
  await panel('engagement').locator('label:has-text("Signature")').click();
  t('Signature: 4 professionals, drone + highlights', /Covered by 4 professionals/.test(await panel('engagement').innerText()) && /aerial drone coverage/i.test(await panel('engagement').innerText()) && /highlights video/i.test(await panel('engagement').innerText()));

  /* fixed events come preselected with their description */
  for (const k of ['pellikuthuru', 'sangeeth', 'wedding', 'mehandi']) await tick(k);
  t('fixed options preselected with their coverage text', (await panel('pellikuthuru').locator('input:checked').count()) === 1 && /signature hybrid style/.test(await panel('pellikuthuru').innerText())
    && /4-member team/.test(await panel('sangeeth').innerText()) && /every wedding ritual/.test(await panel('wedding').innerText()));

  /* Haldi: nothing is ever disabled; Couple replaces Bride + Groom and the other way round */
  await tick('haldi');
  const h = id => panel('haldi').locator(`input[data-opt=${id}]`);
  const hc = id => panel('haldi').locator(`label:has(input[data-opt=${id}])`).click();
  const none = async () => !(await h('bride').isDisabled()) && !(await h('groom').isDisabled()) && !(await h('couple').isDisabled());
  await hc('bride'); await hc('groom');
  t('bride + groom together, nothing disabled', (await h('bride').isChecked()) && (await h('groom').isChecked()) && await none());
  await hc('couple');
  t('couple replaces bride + groom', (await h('couple').isChecked()) && !(await h('bride').isChecked()) && !(await h('groom').isChecked()) && await none());
  await hc('bride');
  t('bride replaces couple', (await h('bride').isChecked()) && !(await h('couple').isChecked()) && await none());
  await hc('groom');

  /* pre-wedding both, reception Signature, 2 albums */
  await tick('prewedding'); await panel('prewedding').locator('label:has(input[value=both])').click();
  t('pre-wedding both: 2-day note', /minimum of 2 days/.test(await panel('prewedding').innerText()));
  await tick('reception'); await panel('reception').locator('label:has-text("Signature")').click();
  await tick('albums'); await panel('albums').locator('button:has-text("+")').click().catch(() => {});
  t('still no prices with every panel open (budget ranges aside)', NO_PRICE(await page.locator('#enqForm').evaluate((f) => { const c = f.cloneNode(true); c.querySelector('#budget')?.remove(); return c.innerText; })));

  /* a date is required */
  await page.click('#send');
  t('date is required', /select your wedding or event date/i.test(await page.locator('#enqForm').innerText()));
  await pickDate(page); await pickBudget(page);
  await page.screenshot({ path: OUT + '/ui_form.png' });

  /* Build #1: saved, PDF stored, first email sent, popup shows the rendered PDF */
  await page.click('#send');
  await page.waitForSelector('#qb.open', { timeout: 20000 });
  await page.waitForSelector('#qview canvas', { timeout: 20000 });
  t('popup shows the rendered PDF', (await page.locator('#qview canvas').count()) >= 1);
  t('build saved the quote, stored the PDF and sent the first email', api.quote.length === 1 && api.quote[0].action === 'create' && api.pdf.length === 1 && api.enquiry.length === 1,
    `quote=${api.quote.length} pdf=${api.pdf.length} mail=${api.enquiry.length}`);
  t('stored PDF is a real PDF', api.pdf[0].slice(0, 5).toString() === '%PDF-');
  t('status says it was shared', /shared with Kartheek Photography/.test(await page.locator('#qstatus').innerText()));
  t('back-to-top hides for the quotation popup', !(await topShown()));
  await page.screenshot({ path: OUT + '/ui_popup.png' });
  t('no X close button on the quotation popup', (await page.locator('#qclose').count()) === 0);
  await page.mouse.click(5, 5); await page.keyboard.press('Escape');
  t('popup ignores backdrop click + Escape', await page.locator('#qb.open').count() === 1);
  const mail1 = api.enquiry[0].toString('latin1');
  t('first email has PDF + details + date', /name="quotation"; filename="Quotation_Raghavi_Reddy_/.test(mail1) && /%PDF-/.test(mail1) && /name="phone"/.test(mail1) && /name="quote"/.test(mail1) && /name="date"/.test(mail1));

  /* Edit returns to the form with everything kept */
  await page.click('#qedit');
  t('Edit closes the popup', await page.locator('#qb.open').count() === 0);
  await page.waitForTimeout(500);
  const same = (await page.inputValue('#name')) === 'Raghavi Reddy' && (await chip('albums').isChecked()) && (await h('bride').isChecked()) && (await h('groom').isChecked())
    && (await panel('reception').locator('input:checked').getAttribute('value')) === '4' && (await panel('prewedding').locator('input:checked').getAttribute('value')) === 'both';
  t('selections kept after Edit', same);

  /* Rebuild: saved again + new PDF, but no second "new quotation" email */
  await page.click('#send'); await page.waitForSelector('#qb.open #qview canvas', { timeout: 20000 });
  t('rebuild saves again, no second first-email', api.quote.length === 2 && api.quote[1].action === 'save' && api.pdf.length === 2 && api.enquiry.length === 1,
    `quote=${api.quote.length} pdf=${api.pdf.length} mail=${api.enquiry.length}`);

  /* Submit & Download: submits, stores the PDF, sends the final email, downloads, closes and resets the form */
  t('download button label', (await page.locator('#qdl').innerText()) === 'Submit & Download');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#qdl')]);
  const dlPath = OUT + '/downloaded.pdf'; await dl.saveAs(dlPath); await page.waitForTimeout(800);
  t('download: file name + valid PDF', /^Quotation_Raghavi_Reddy_\d\d-\d\d-\d{4}\.pdf$/.test(dl.suggestedFilename()) && fs.readFileSync(dlPath).slice(0, 5).toString() === '%PDF-', dl.suggestedFilename());
  t('submit: saved as submitted + final email', api.quote.at(-1).action === 'submit' && /name="email_type"\r\n\r\nfinal/.test(api.enquiry.at(-1).toString('latin1')));
  t('popup closed, thank-you shown, form reset', (await page.locator('#qb.open').count()) === 0 && await page.locator('#qsuccess').isVisible() && (await page.inputValue('#name')) === '');
  t('back-to-top hidden for the thank-you popup', !(await topShown()));
  await page.keyboard.press('Escape'); await page.locator('#qsuccess button, #qsuccess [data-close]').first().click().catch(() => {});

  /* lower-case name / city are capitalised */
  await page.reload(); await page.waitForSelector('#evBox .opt');
  await page.fill('#name', 'raghavi reddy'); await page.fill('#phone', '9876543210'); await page.fill('#city', 'hyderabad'); await page.fill('#email', 'raghavi@example.com'); await page.check('#consent');
  await tick('wedding'); await pickDate(page); await pickBudget(page);
  const before = api.enquiry.length; await page.click('#send'); await page.waitForSelector('#qb.open', { timeout: 20000 });
  t('lower-case name/city are capitalised', /filename="Quotation_Raghavi_Reddy_/.test((api.enquiry[before] || Buffer.from('')).toString('latin1')));

  /* failed email: no popup, clear message on the form, button usable again */
  const p2 = await ctx.newPage(); p2.on('pageerror', e => errors.push(e.message)); await p2.route(BLOCK, r => r.abort());
  const api2 = { quote: [], pdf: [], enquiry: [] }; await mockApi(p2, api2, { enquiryStatus: 502 });
  await p2.goto(base); await p2.waitForSelector('#evBox .opt');
  await p2.fill('#name', 'Sai Kiran'); await p2.fill('#phone', '9876543210'); await p2.fill('#city', 'Vizag'); await p2.fill('#email', 's@example.com'); await p2.check('#consent');
  await p2.locator('#evBox label:has(input[data-ev=wedding])').click(); await pickDate(p2); await pickBudget(p2);
  await p2.click('#send'); await p2.waitForFunction(() => /couldn't send your quotation/.test(document.querySelector('#err').textContent), null, { timeout: 20000 });
  t('failed send: no popup, clear message, button usable', (await p2.locator('#qb.open').count()) === 0 && /Error 502/.test(await p2.locator('#err').innerText()) && !(await p2.locator('#send').isDisabled()));

  /* calendar */
  await p2.reload(); await p2.waitForSelector('#evBox .opt'); await p2.evaluate(() => window.scrollTo(0, 900));
  await p2.click('#dateBtn'); await p2.waitForSelector('#dpop:not([hidden])');
  t('calendar: previous month locked', await p2.locator('.dpnav[data-nav="-1"]').isDisabled());
  await p2.screenshot({ path: OUT + '/ui_calendar.png' });
  await p2.click('.dpnav[data-nav="1"]'); await p2.click('.dpnav[data-nav="1"]'); await p2.locator('.dpday:not(:disabled)').nth(14).click();
  t('calendar: picks a date and closes', /\d{4}-\d\d-\d\d/.test(await p2.inputValue('#date')) && await p2.locator('#dpop[hidden]').count() === 1 && !/Select a date/.test(await p2.locator('#dateText').innerText()));

  /* phone */
  const m = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const mp = await m.newPage(); mp.on('pageerror', e => errors.push(e.message)); await mp.route(BLOCK, r => r.abort()); const mApi = { quote: [], pdf: [], enquiry: [] }; await mockApi(mp, mApi);
  await mp.goto(base); await mp.waitForSelector('#evBox .opt');
  await mp.fill('#name', 'Sai Kiran'); await mp.fill('#phone', '+91 98765 43210'); /* phone autofill style */ await mp.fill('#city', 'Vizag'); await mp.fill('#email', 's@example.com'); await mp.check('#consent');
  await mp.locator('#evBox label:has(input[data-ev=wedding])').click(); await mp.locator('#evBox label:has(input[data-ev=engagement])').click();
  await mp.locator('.panel[data-ev=engagement] label:has-text("Essential")').click();
  await pickDate(mp); await pickBudget(mp);
  await mp.locator('#send').scrollIntoViewIfNeeded(); await mp.screenshot({ path: OUT + '/ui_mobile_form.png' });
  await mp.click('#send'); await mp.waitForSelector('#qb.open #qview canvas', { timeout: 20000 });
  await mp.waitForTimeout(500); await mp.screenshot({ path: OUT + '/ui_mobile_popup.png' });
  t('phone: +91 autofill accepted and saved as the 10-digit number', JSON.stringify(mApi.quote.at(-1).client.phone) === '"9876543210"', JSON.stringify(mApi.quote.at(-1) && mApi.quote.at(-1).client));
  t('phone: popup renders, no sideways scrolling', await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

  t('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close(); srv.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
