// Static lifecycle regression checks for the 10-minute quotation workflow.
// Run: node tests/quote-lifecycle.test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const form = read("js/quote-form.js");
const html = read("index.html");
const api = read("functions/api/quote.js");
const pdfApi = read("functions/api/quote-pdf.js");
const worker = read("cleanup-worker.js");
const migration = read("migrations/0002_inactivity_notifications.sql");
const atomicMigration = read("migrations/0003_atomic_email_notifications.sql");
const enquiry = read("functions/api/enquiry.js");
let pass = 0;
function test(name, fn) { fn(); pass++; console.log("PASS", name); }

test("form does not autosave on input/change", () => {
  assert(!/scheduleAutosave|autosaveTimer/.test(form));
  /* the only timer allowed is the one that frees the downloaded PDF from memory */
  assert(!/setTimeout\s*\(/.test(form.replace(/setTimeout\(\(\) => URL\.revokeObjectURL\(downloadUrl\), \d+\)/g, '')));
  assert(/F\.addEventListener\('input',\s*\(\)\s*=>\s*\{\s*sync\(\);\s*clearErrors\(\);\s*\}\)/.test(form));
});
test("Build persists quote and latest PDF before first email", () => {
  const i = form.indexOf("const saved = await persistQuote");
  assert(i >= 0 && form.indexOf("await uploadLatestPdf(job)", i) > i && form.indexOf("await sendEmail(job, 'first')", i) > i);
});
test("10-minute countdown is started from server response and does not reload page", () => {
  assert(/startCountdown\(job\.inactivityDeadline\)/.test(form));
  assert(/10 \* 60 \* 1000/.test(form));
  assert(!/location\.reload|window\.location\.reload/.test(form));
  assert(/formCountdownTime/.test(form));
});
test("timer expiry closes the quotation popup and clears the form", () => {
  const i = form.indexOf("if (!left) {");
  const block = form.slice(i, form.indexOf("      }", i) + 7);
  assert(/closeQuote\(false\)/.test(block));
  assert(/resetQuotationForm\(\)/.test(block));
});
test("first and second notification sends use atomic database claims", () => {
  assert(/first_email_claimed_at/.test(enquiry));
  assert(/second_email_claimed_at/.test(enquiry));
  assert(/second_email_sent_at/.test(enquiry));
  assert(/email_in_progress/.test(enquiry));
  assert(/second_email_claimed_at/.test(worker));
  assert(/second_email_sent_at/.test(worker));
  assert(/first_email_claimed_at/.test(atomicMigration));
  assert(/second_email_claimed_at/.test(atomicMigration));
});
test("quotation popup has no manual X close control", () => {
  assert(!/id="qclose"/.test(html));
  assert(!/\$\('#qclose'\)/.test(form));
  assert(/id="qedit"/.test(html) && /id="qdl"/.test(html));   // Edit + one Submit & download button
});
/* Since Dec 2026 one button submits and downloads: save the latest quote, upload its PDF, send the final mail,
   then download, close and reset (the separate Submit button was merged into it). */
test("Submit & download saves latest quote, uploads PDF, emails, downloads, closes and resets", () => {
  const i = form.indexOf("$('#qdl').onclick = async");
  const block = form.slice(i, form.indexOf("function resetQuotationForm()", i));
  assert(i >= 0 && form.indexOf("$('#qsubmit')") < 0);
  const at = (x) => block.indexOf(x);
  assert(at("await persistQuote(last, 'submit')") >= 0);
  assert(at("await persistQuote(last, 'submit')") < at("await uploadLatestPdf(last)"));
  assert(at("await uploadLatestPdf(last)") < at("await sendEmail(last, 'final')"));
  assert(at("await sendEmail(last, 'final')") < at("a.click()"));
  assert(/closeQuote\(false\)/.test(block) && /resetQuotationForm\(\)/.test(block));
});
test("backend resets activity on successful Build even if unchanged", () => {
  assert(/last_activity_at=\?/.test(api));
  assert(/successful Build resets inactivity even when the selection did not change/.test(api));
});
test("PDF upload endpoint authenticates quote token and stores in R2", () => {
  assert(/X-Quote-ID/.test(pdfApi) && /X-Quote-Token/.test(pdfApi));
  assert(/env\.QUOTE_PDFS\.put/.test(pdfApi));
});
test("scheduled Worker checks 10-minute inactivity and sends one email", () => {
  assert(/datetime\('now', '-10 minutes'\)/.test(worker));
  assert(/inactivity_email_sent_at/.test(worker));
  assert(/api\.resend\.com\/emails/.test(worker));
  assert(/attachments:\s*\[\{ filename, content: base64\(pdfBytes\) \}\]/.test(worker));
});
test("second-notification email heading is Final Quotation in both paths", () => {
  assert(/const emailHeading = isFinal \? "Final Quotation" : "New Quotation"/.test(enquiry));
  assert(/Final Quotation<\/div>/.test(worker));
  assert(!/Quotation follow-up<\/div>/.test(worker));
});
test("second-notification subjects: Quotation Submitted (on submit) and Quotation Inactive (10-minute mail)", () => {
  assert(/subject:\s*`\$\{isFinal \? "Quotation Submitted" : "New Quotation"\}/.test(enquiry));
  assert(/const subject = `Quotation Inactive – /.test(worker));
  assert(!/const subject = `Re: New Quotation -/.test(worker));
});
test("migration contains inactivity timestamps", () => {
  assert(/last_activity_at/.test(migration));
  assert(/inactivity_email_claimed_at/.test(migration));
  assert(/inactivity_email_sent_at/.test(migration));
});
console.log(`\n${pass} lifecycle checks passed.`);
