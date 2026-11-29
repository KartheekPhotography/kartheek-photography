/**
 * Dashboard.gs - web-app UI for the Kartheek CRM sheet.
 * Add this as a NEW file in the same Apps Script project. Code.gs is not changed.
 * It reads the four existing tabs by header name and writes back only the manual
 * fields in DASH_EDITABLE on Customer CRM (found by Session ID, under the same
 * script lock the sync uses, so the two never write at the same moment).
 */
const DASH_EDITABLE = ['Lead Status', 'Follow-up Notes', 'Booking Value', 'Lost Reason', 'Next Contact Date', 'Last Contacted Date', 'Next Follow-up', 'Follow-up Count'];
const DASH_STATUSES = ['New', 'Contacted', 'Follow-up', 'Negotiation', 'Booked', 'Lost', 'Not Interested'];
const DASH_DATE_FIELDS = ['Next Contact Date', 'Last Contacted Date', 'Next Follow-up'];

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Dashboard')
    .setTitle('Kartheek Photography CRM')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function dashValue_(v, tz) {
  const fmt = "yyyy-MM-dd'T'HH:mm:ss";
  if (v instanceof Date) return isNaN(v.getTime()) ? '' : Utilities.formatDate(v, tz, fmt);
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(v.trim())) {
    // D1 timestamps carry no zone and are UTC (same rule Code.gs uses).
    const d = new Date(v.trim().replace(' ', 'T') + 'Z');
    return isNaN(d.getTime()) ? v : Utilities.formatDate(d, tz, fmt);
  }
  return v == null ? '' : v;
}

function dashRead_(ss, name, tz) {
  const sh = ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  const values = sh.getDataRange().getValues();
  const headers = values[0].map(h => String(h || '').trim());
  return values.slice(1).filter(r => r.some(c => c !== '')).map(r => {
    const o = {};
    headers.forEach((h, i) => { if (h) o[h] = dashValue_(r[i], tz); });
    return o;
  });
}

function dashHeaders_(ss, name) {
  const sh = ss.getSheetByName(name);
  if (!sh || sh.getLastColumn() < 1) return [];
  return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h || '').trim()).filter(Boolean);
}

function getDashboardData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tz = ss.getSpreadsheetTimeZone();
  return {
    leads: dashRead_(ss, 'Customer CRM', tz),
    quotes: dashRead_(ss, 'Quotations', tz),
    events: dashRead_(ss, 'Activity Log', tz).slice(0, 300),
    // Objects lose key order when sent to the browser, so send column order separately.
    leadHeaders: dashHeaders_(ss, 'Customer CRM'),
    quoteHeaders: dashHeaders_(ss, 'Quotations'),
    eventHeaders: dashHeaders_(ss, 'Activity Log'),
    lastSync: PropertiesService.getDocumentProperties().getProperty('CRM_LAST_SYNC') || '',
    statuses: DASH_STATUSES
  };
}

function updateLead(sessionId, changes) {
  if (!sessionId || !changes) throw new Error('Missing lead details.');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('The sheet is syncing. Try again in a moment.');
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const tz = ss.getSpreadsheetTimeZone();
    const sh = ss.getSheetByName('Customer CRM');
    const values = sh.getDataRange().getValues();
    const headers = values[0].map(h => String(h || '').trim());
    const col = h => headers.indexOf(h);
    const idCol = col('Session ID');
    if (idCol < 0) throw new Error('Session ID column not found.');
    let row = -1;
    for (let i = 1; i < values.length; i++) if (String(values[i][idCol]) === String(sessionId)) { row = i + 1; break; }
    if (row < 0) throw new Error('Lead not found. It may have expired (90-day retention).');
    Object.keys(changes).forEach(h => {
      if (DASH_EDITABLE.indexOf(h) < 0 || col(h) < 0) return;
      let v = changes[h];
      if (h === 'Lead Status' && DASH_STATUSES.indexOf(v) < 0) throw new Error('Invalid status.');
      if (DASH_DATE_FIELDS.indexOf(h) >= 0) v = v ? Utilities.parseDate(String(v).slice(0, 10), tz, 'yyyy-MM-dd') : '';
      if (h === 'Follow-up Count') v = v === '' || v == null ? '' : Math.max(0, parseInt(v, 10) || 0);
      if (h === 'Booking Value') v = v === '' || v == null ? '' : Number(v) || 0;
      if (h === 'Follow-up Notes' || h === 'Lost Reason') v = String(v || '').slice(0, 2000);
      sh.getRange(row, col(h) + 1).setValue(v);
    });
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}
