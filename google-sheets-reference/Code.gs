/**
 * Kartheek Photography CRM sync.
 * Configure Script Properties before running setupCRM():
 * CRM_API_URL   = https://kartheekphotography.com/api/crm-sync
 * CRM_API_TOKEN = the same secret configured as Cloudflare Pages secret CRM_SYNC_TOKEN
 */
const CRM = {
  tabs: {
    dashboard: 'Dashboard',
    customers: 'Customer CRM',
    quotes: 'Quotations',
    activity: 'Activity Log'
  },
  // Columns of the Customer CRM tab. 'First Seen' is kept as the last column but hidden
  // (the dashboard counts new leads by it); 'Quotation Created' replaces it as the visible date.
  customerHeaders: [
    'Session ID', 'Customer Name', 'Phone', 'Location', 'Quotation Created', 'Last Activity',
    'Quotation Count', 'Build Count', 'Download / Submit Count', 'Inactivity Count',
    'Quotation IDs', 'Latest Quotation Status', 'Event Date', 'Latest Quotation Value',
    'Lead Status', 'Next Follow-up', 'Follow-up Notes', 'Booking Value', 'Lost Reason',
    'Version Count', 'Comments', 'Follow-up Count', 'Last Contacted Date', 'Next Contact Date',
    'First Seen'
  ],
  // Internal row layout used for sync and the Dashboard tab calculations (indexes 0-24 are unchanged
  // from the original sheet; 'Quotation Created' is added at the end). Values are written to the
  // sheet by header name, so the physical column order in the sheet does not matter.
  customerCalcHeaders: [
    'Session ID', 'Customer Name', 'Phone', 'Location', 'First Seen', 'Last Activity',
    'Quotation Count', 'Build Count', 'Download / Submit Count', 'Inactivity Count',
    'Quotation IDs', 'Latest Quotation Status', 'Latest Quotation Date', 'Latest Quotation Value',
    'Lead Status', 'Next Follow-up', 'Follow-up Notes', 'Booking Value', 'Lost Reason',
    'Event Date', 'Version Count', 'Comments', 'Follow-up Count', 'Last Contacted Date', 'Next Contact Date',
    'Quotation Created'
  ],
  quoteHeaders: [
    'Quote ID', 'Session ID', 'Customer Name', 'Phone', 'Location', 'Event Date',
    'Revision', 'Status', 'Created At', 'Updated At', 'Expires At', 'Quote Total', 'Selected Services'
  ],
  activityHeaders: ['Event ID', 'Session ID', 'Quote ID', 'Activity', 'Revision', 'Amount', 'Date / Time']
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Kartheek CRM')
    .addItem('Sync now', 'syncCRM')
    .addItem('Install automatic sync', 'installCRMSync')
    .addToUi();
}

function setupCRM() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(ss, CRM.tabs.dashboard, ['Kartheek Photography CRM']);
  ensureSheet_(ss, CRM.tabs.customers, CRM.customerHeaders);
  ensureSheet_(ss, CRM.tabs.quotes, CRM.quoteHeaders);
  ensureSheet_(ss, CRM.tabs.activity, CRM.activityHeaders);
  formatCRM_();
  syncCRM();
  installCRMSync();
}

function installCRMSync() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'syncCRM')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('syncCRM').timeBased().everyMinutes(5).create();
}

function syncCRM() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    const props = PropertiesService.getScriptProperties();
    const url = props.getProperty('CRM_API_URL');
    const token = props.getProperty('CRM_API_TOKEN');
    if (!url || !token) throw new Error('Set CRM_API_URL and CRM_API_TOKEN in Apps Script Project Settings > Script Properties.');

    const response = UrlFetchApp.fetch(url, {
      method: 'get',
      headers: { Authorization: 'Bearer ' + token },
      muteHttpExceptions: true
    });
    const status = response.getResponseCode();
    if (status !== 200) throw new Error('CRM API returned HTTP ' + status + ': ' + response.getContentText().slice(0, 300));
    const payload = JSON.parse(response.getContentText());
    if (!payload.success) throw new Error('CRM API did not return success.');

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    migrateCustomerColumns_(ss); // one-time, safe to repeat
    const customerSheet = ensureSheet_(ss, CRM.tabs.customers, CRM.customerHeaders);
    ensureHeadersPresent_(customerSheet, CRM.customerHeaders);
    const quoteSheet = ensureSheet_(ss, CRM.tabs.quotes, CRM.quoteHeaders);
    const activitySheet = ensureSheet_(ss, CRM.tabs.activity, CRM.activityHeaders);

    // Preserve manual CRM fields by header name, not physical column position.
    // Users may freely reorder Customer CRM columns without breaking sync.
    const oldValues = customerSheet.getDataRange().getValues();
    const oldHeaders = (oldValues[0] || []).map(h => String(h || '').trim());
    const oldHeaderIndex = headerIndex_(oldHeaders);
    const oldById = new Map();
    const sessionIdCol = oldHeaderIndex['Session ID'];
    for (let i = 1; i < oldValues.length; i++) {
      const id = sessionIdCol == null ? '' : String(oldValues[i][sessionIdCol] || '');
      if (!id) continue;
      const record = {};
      oldHeaders.forEach((header, col) => { if (header) record[header] = oldValues[i][col]; });
      oldById.set(id, record);
    }
    const latestQuoteBySession = new Map();
    (payload.quotes || []).forEach(q => {
      const key = String(q.session_id || '');
      if (!key) return;
      const previous = latestQuoteBySession.get(key);
      if (!previous || String(q.updated_at) > String(previous.updated_at)) latestQuoteBySession.set(key, q);
    });

    const versionCountBySession = new Map();
    (payload.quotes || []).forEach(q => {
      const key = String(q.session_id || '');
      if (!key) return;
      versionCountBySession.set(key, (versionCountBySession.get(key) || 0) + Math.max(1, Number(q.revision || 1)));
    });

    const customerRows = [CRM.customerCalcHeaders]; // canonical order for dashboard calculations
    (payload.sessions || []).forEach(s => {
      const previous = oldById.get(String(s.session_id)) || {};
      const q = latestQuoteBySession.get(String(s.session_id)) || {};
      customerRows.push([
        s.session_id, s.customer_name, s.customer_phone, s.event_location, s.first_seen_at,
        s.last_activity_at, Number(s.quote_count || 0), Number(s.build_count || 0),
        Number(s.download_count || 0), Number(s.inactivity_count || 0),
        parseIds_(s.quote_ids_json), q.status || '', q.event_date || '', q.quote_total || '',
        previous['Lead Status'] || 'New', previous['Next Follow-up'] || '', previous['Follow-up Notes'] || '',
        previous['Booking Value'] || '', previous['Lost Reason'] || '',
        q.event_date || '', versionCountBySession.get(String(s.session_id)) || 0, q.comments || '',
        previous['Follow-up Count'] === 0 ? 0 : (previous['Follow-up Count'] || ''),
        previous['Last Contacted Date'] || '', previous['Next Contact Date'] || '',
        q.created_at || ''
      ]);
    });
    replaceCustomerDataByHeader_(customerSheet, customerRows, oldById);

    const quoteRows = [CRM.quoteHeaders].concat((payload.quotes || []).map(q => [
      q.quote_id, q.session_id, q.customer_name, q.customer_phone, q.event_location,
      q.event_date, q.revision, q.status, q.created_at, q.updated_at, q.expires_at,
      q.quote_total, q.items
    ]));
    replaceData_(quoteSheet, quoteRows);

    const activityRows = [CRM.activityHeaders].concat((payload.events || []).map(e => [
      e.id, e.session_id, e.quote_id, e.event_type, e.revision, e.amount, e.created_at
    ]));
    replaceData_(activitySheet, activityRows);

    updateDashboard_(ss, payload, customerRows.slice(1));
    formatCRM_();
    PropertiesService.getDocumentProperties().setProperty('CRM_LAST_SYNC', payload.generated_at || new Date().toISOString());
  } finally {
    lock.releaseLock();
  }
}

function ensureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet && name === CRM.tabs.dashboard) {
    const defaultSheet = ss.getSheetByName('Sheet1');
    if (defaultSheet && defaultSheet.getLastRow() === 0 && ss.getSheets().length === 1) {
      defaultSheet.setName(name);
      sheet = defaultSheet;
    }
  }
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  return sheet;
}

function headerIndex_(headers) {
  const index = {};
  headers.forEach((header, i) => { if (header) index[header] = i; });
  return index;
}

function ensureHeadersPresent_(sheet, requiredHeaders) {
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const current = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());
  const present = new Set(current.filter(Boolean));
  const missing = requiredHeaders.filter(h => !present.has(h));
  if (missing.length) {
    sheet.getRange(1, lastCol + 1, 1, missing.length).setValues([missing]);
    sheet.getRange(1, 1, 1, lastCol + missing.length).setFontWeight('bold');
  }
}

function replaceCustomerDataByHeader_(sheet, canonicalRows, oldById) {
  const lastCol = sheet.getLastColumn();
  const sheetHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());
  const canonicalHeaders = canonicalRows[0];
  const canonicalIndex = headerIndex_(canonicalHeaders);
  const sessionIdIndex = canonicalIndex['Session ID'];
  const output = canonicalRows.slice(1).map(row => {
    const previous = (oldById && oldById.get(String(row[sessionIdIndex] || ''))) || {};
    return sheetHeaders.map(header => {
      const index = canonicalIndex[header];
      // Keep any user-added CRM columns too, if they have a header.
      return index == null ? (previous[header] == null ? '' : previous[header]) : row[index];
    });
  });
  const oldLastRow = sheet.getLastRow();
  if (oldLastRow > 1) sheet.getRange(2, 1, oldLastRow - 1, lastCol).clearContent();
  if (output.length) sheet.getRange(2, 1, output.length, lastCol).setValues(output);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, lastCol).setFontWeight('bold');
  if (output.length) sheet.autoResizeColumns(1, lastCol);
}

function replaceData_(sheet, rows) {
  const oldLastRow = sheet.getLastRow();
  const oldLastCol = Math.max(sheet.getLastColumn(), rows[0].length);
  if (oldLastRow) sheet.getRange(1, 1, oldLastRow, oldLastCol).clearContent();
  if (rows.length) sheet.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, rows[0].length).setFontWeight('bold');
  sheet.autoResizeColumns(1, rows[0].length);
}

function updateDashboard_(ss, payload, customerRows) {
  const sh = ensureSheet_(ss, CRM.tabs.dashboard, ['Kartheek Photography CRM']);
  // Rebuild only the Dashboard tab. Customer CRM, Quotations and Activity Log remain untouched.
  sh.getRange(1, 1, Math.max(sh.getMaxRows(), 50), Math.max(sh.getMaxColumns(), 5)).breakApart();
  sh.clear();

  const sessions = payload.sessions || [];
  const quotes = payload.quotes || [];
  const events = payload.events || [];
  const now = new Date();
  const tz = Session.getScriptTimeZone() || 'Asia/Kolkata';
  const todayKey = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
  const monthKey = Utilities.formatDate(now, tz, 'yyyy-MM');
  const inactiveStatuses = new Set(['booked', 'lost', 'not interested']);

  const sessionStatusRows = (customerRows || []).map(row => ({
    firstSeen: row[4], status: String(row[14] || 'New').trim() || 'New', bookingValue: Number(row[17]) || 0
  }));

  const latestByQuoteId = new Map();
  quotes.forEach(q => {
    const id = String(q.quote_id || '');
    if (!id) return;
    const previous = latestByQuoteId.get(id);
    if (!previous || Number(q.revision || 0) > Number(previous.revision || 0) ||
        (Number(q.revision || 0) === Number(previous.revision || 0) && String(q.updated_at || '') > String(previous.updated_at || ''))) latestByQuoteId.set(id, q);
  });
  const uniqueQuotes = Array.from(latestByQuoteId.values());
  const isToday = value => dateKey_(value, tz, 'yyyy-MM-dd') === todayKey;
  const isThisMonth = value => dateKey_(value, tz, 'yyyy-MM') === monthKey;
  const inPeriod = (value, period) => period === 'daily' ? isToday(value) : period === 'monthly' ? isThisMonth(value) : true;

  const periodMetrics = period => {
    const periodSessions = sessionStatusRows.filter(s => inPeriod(s.firstSeen, period));
    const periodQuotes = uniqueQuotes.filter(q => inPeriod(q.created_at, period));
    const periodSubmitted = uniqueQuotes.filter(q => q.status === 'submitted' && inPeriod(q.updated_at || q.created_at, period));
    const booked = periodSessions.filter(s => s.status.toLowerCase() === 'booked');
    return {
      leads: periodSessions.length, quotes: periodQuotes.length, submitted: periodSubmitted.length,
      quotedValue: periodQuotes.reduce((sum, q) => sum + (Number(q.quote_total) || 0), 0),
      booked: booked.length, bookingValue: booked.reduce((sum, s) => sum + s.bookingValue, 0), statuses: periodSessions
    };
  };
  const daily = periodMetrics('daily'), monthly = periodMetrics('monthly'), overall = periodMetrics('overall');

  // Customer CRM stores follow-up dates at Session level. The latest Quote ID is shown
  // alongside Session ID so the owner can identify the latest quotation for that lead.
  const followUpRows = (customerRows || []).map(row => {
    const status = String(row[14] || 'New').trim() || 'New';
    const nextDate = row[24];
    const ids = String(row[10] || '').split(',').map(id => id.trim()).filter(Boolean);
    return { sessionId: row[0] || '', quoteId: ids[ids.length - 1] || '', name: row[1] || '', nextDate, status };
  }).filter(item => item.nextDate && !inactiveStatuses.has(item.status.toLowerCase()));

  const todayFollowUps = followUpRows.filter(item => dateKey_(item.nextDate, tz, 'yyyy-MM-dd') === todayKey)
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const overdueFollowUps = followUpRows.filter(item => {
    const key = dateKey_(item.nextDate, tz, 'yyyy-MM-dd');
    return key && key < todayKey;
  }).sort((a, b) => String(a.nextDate).localeCompare(String(b.nextDate)));

  const rows = [
    ['KARTHEEK PHOTOGRAPHY', '', '', '', ''],
    ['CRM BUSINESS DASHBOARD', 'Last synced', payload.generated_at || new Date().toISOString(), '', ''],
    ['', '', '', '', ''],
    ['FOLLOW-UPS DUE TODAY', '', '', '', ''],
    ['Quotation ID', 'Session ID', 'Customer Name', 'Next Contact Date', 'Lead Status']
  ];
  todayFollowUps.forEach(item => rows.push([item.quoteId, item.sessionId, item.name, item.nextDate, item.status]));
  if (!todayFollowUps.length) rows.push(['No follow-ups scheduled for today', '', '', '', '']);
  rows.push(['', '', '', '', ''], ['OVERDUE FOLLOW-UPS', '', '', '', ''],
    ['Quotation ID', 'Session ID', 'Customer Name', 'Next Contact Date', 'Lead Status']);
  overdueFollowUps.forEach(item => rows.push([item.quoteId, item.sessionId, item.name, item.nextDate, item.status]));
  if (!overdueFollowUps.length) rows.push(['No overdue follow-ups', '', '', '', '']);

  rows.push(['', '', '', '', ''], ['BUSINESS PERFORMANCE', '', '', '', ''],
    ['Metric', 'Today', 'This Month', 'Overall (active records)', ''],
    ['New Leads', daily.leads, monthly.leads, overall.leads, ''],
    ['Quotations Created', daily.quotes, monthly.quotes, overall.quotes, ''],
    ['Quotations Submitted', daily.submitted, monthly.submitted, overall.submitted, ''],
    ['Quoted Value', daily.quotedValue, monthly.quotedValue, overall.quotedValue, ''],
    ['Booked Leads (from period enquiries)', daily.booked, monthly.booked, overall.booked, ''],
    ['Booking Value (manual CRM values)', daily.bookingValue, monthly.bookingValue, overall.bookingValue, ''],
    ['', '', '', '', ''], ['LEAD STATUS BREAKDOWN', '', '', '', ''],
    ['Lead Status', "Today's Leads", "This Month's Leads", 'All Active Leads', '']);

  const statuses = ['New', 'Contacted', 'Follow-up', 'Negotiation', 'Booked', 'Lost', 'Not Interested'];
  statuses.forEach(status => {
    const count = period => period.statuses.filter(s => s.status.toLowerCase() === status.toLowerCase()).length;
    rows.push([status, count(daily), count(monthly), count(overall), '']);
  });
  rows.push(['', '', '', '', ''], ['ACTIVITY SUMMARY', '', '', '', ''],
    ['Activity', 'Today', 'This Month', 'Overall', ''],
    ['Build Events', events.filter(e => e.event_type === 'build' && isToday(e.created_at)).length,
      events.filter(e => e.event_type === 'build' && isThisMonth(e.created_at)).length, events.filter(e => e.event_type === 'build').length, ''],
    ['Download Events', events.filter(e => e.event_type === 'download' && isToday(e.created_at)).length,
      events.filter(e => e.event_type === 'download' && isThisMonth(e.created_at)).length, events.filter(e => e.event_type === 'download').length, ''],
    ['Inactivity Events', events.filter(e => e.event_type === 'inactive' && isToday(e.created_at)).length,
      events.filter(e => e.event_type === 'inactive' && isThisMonth(e.created_at)).length, events.filter(e => e.event_type === 'inactive').length, ''],
    ['', '', '', '', ''], ['Notes', 'Leads are grouped by their First Seen date. Submitted quotations are grouped by their latest Updated At date.', '', '', ''],
    ['', 'Booked leads are based on current Lead Status for enquiries received in each period; this is not the date the booking was confirmed.', '', '', ''],
    ['', 'Booking Value is taken from the manually maintained Customer CRM field.', '', '', ''],
    ['', 'Overall totals reflect records currently returned by D1 and are subject to the 90-day retention policy.', '', '', '']);

  sh.getRange(1, 1, rows.length, 5).setValues(rows);
  sh.getRange('A1:E1').merge().setFontSize(18).setFontWeight('bold');
  sh.getRange('A2:E2').setFontWeight('bold');
  const titleRows = ['FOLLOW-UPS DUE TODAY', 'OVERDUE FOLLOW-UPS', 'BUSINESS PERFORMANCE', 'LEAD STATUS BREAKDOWN', 'ACTIVITY SUMMARY'];
  titleRows.forEach(title => {
    const r = rows.findIndex(row => row[0] === title) + 1;
    if (r > 0) sh.getRange(r, 1, 1, 5).merge().setFontWeight('bold').setBackground('#e8e1d8');
  });
  rows.forEach((row, i) => {
    if (['Quotation ID', 'Metric', 'Lead Status', 'Activity'].includes(row[0])) sh.getRange(i + 1, 1, 1, 5).setFontWeight('bold').setBackground('#f4f0eb');
  });
  const dueHeaderRow = rows.findIndex(row => row[0] === 'Quotation ID') + 1;
  const dueTitleRow = rows.findIndex(row => row[0] === 'FOLLOW-UPS DUE TODAY') + 1;
  const overdueTitleRow = rows.findIndex(row => row[0] === 'OVERDUE FOLLOW-UPS') + 1;
  const overdueHeaderRow = overdueTitleRow + 1;
  const performanceHeaderRow = rows.findIndex(row => row[0] === 'Metric') + 1;
  if (performanceHeaderRow) {
    sh.getRange(performanceHeaderRow + 5, 2, 1, 3).setNumberFormat('₹#,##0');
    sh.getRange(performanceHeaderRow + 8, 2, 1, 3).setNumberFormat('₹#,##0');
  }
  [dueTitleRow, overdueTitleRow].forEach(r => { if (r) sh.setRowHeight(r, 26); });
  [4, 5].forEach(c => sh.setColumnWidth(c, c === 4 ? 150 : 160));
  sh.setColumnWidth(1, 270); sh.setColumnWidth(2, 270); sh.setColumnWidth(3, 210);
  sh.setFrozenRows(2);
  sh.setRowHeight(1, 32);
  sh.getRange(1, 1, rows.length, 5).setVerticalAlignment('middle').setWrap(true);
  // Date formatting for the two follow-up tables.
  if (dueTitleRow) {
    const overdueDataStart = overdueHeaderRow + 1;
    const perfTitleRow = rows.findIndex(row => row[0] === 'BUSINESS PERFORMANCE') + 1;
    const dueDataStart = dueTitleRow + 2;
    const dueDataEnd = overdueTitleRow - 1;
    if (dueDataEnd >= dueDataStart) sh.getRange(dueDataStart, 4, dueDataEnd - dueDataStart + 1, 1).setNumberFormat('dd-mmm-yyyy');
    const overdueDataEnd = perfTitleRow - 1;
    if (overdueDataEnd >= overdueDataStart) sh.getRange(overdueDataStart, 4, overdueDataEnd - overdueDataStart + 1, 1).setNumberFormat('dd-mmm-yyyy');
  }
}

function dateKey_(value, tz, pattern) {
  if (!value) return '';
  let date;
  if (value instanceof Date) {
    date = value;
  } else {
    const text = String(value).trim();
    // D1 CURRENT_TIMESTAMP values have no timezone suffix and are UTC.
    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(text)) {
      date = new Date(text.replace(' ', 'T') + 'Z');
    } else {
      date = new Date(text);
    }
  }
  if (isNaN(date.getTime())) return '';
  return Utilities.formatDate(date, tz, pattern);
}

function formatCRM_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CRM.tabs.customers);
  if (!sh) return;
  ensureHeadersPresent_(sh, CRM.customerHeaders);
  sh.setFrozenRows(1);
  const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h || '').trim());
  const columns = headerIndex_(headers);
  sh.getRange(1, 1, 1, sh.getLastColumn()).setFontWeight('bold');
  const dataRows = Math.max(1, sh.getMaxRows() - 1);
  const setFormat = (header, format) => {
    const col = columns[header];
    if (col != null) sh.getRange(2, col + 1, dataRows, 1).setNumberFormat(format);
  };
  const setValidation = (header, rule) => {
    const col = columns[header];
    if (col != null) sh.getRange(2, col + 1, dataRows, 1).setDataValidation(rule);
  };
  const statusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['New', 'Contacted', 'Follow-up', 'Negotiation', 'Booked', 'Lost', 'Not Interested'], true)
    .setAllowInvalid(false).build();
  setValidation('Lead Status', statusRule);
  ['Next Follow-up', 'Event Date', 'Last Contacted Date', 'Next Contact Date'].forEach(h => setFormat(h, 'dd-mmm-yyyy'));
  if (columns['First Seen'] != null) sh.hideColumns(columns['First Seen'] + 1);
  setFormat('Booking Value', '₹#,##0');
  setFormat('Latest Quotation Value', '₹#,##0');
  const dateRule = SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build();
  ['Last Contacted Date', 'Next Contact Date'].forEach(h => setValidation(h, dateRule));
  const countRule = SpreadsheetApp.newDataValidation().requireNumberGreaterThanOrEqualTo(0).setAllowInvalid(false).build();
  setValidation('Follow-up Count', countRule);
}

/**
 * One-time column update for Customer CRM, run automatically at the start of each sync.
 * - 'Latest Quotation Date' (it only ever held the event date) becomes 'Event Date',
 *   and the older duplicate 'Event Date' column is removed.
 * - 'First Seen' becomes 'Quotation Created' in the same position. A hidden 'First Seen'
 *   column is re-added at the end by ensureHeadersPresent_.
 * A copy of the tab is saved as 'Customer CRM backup' the first time anything changes.
 * Manual fields (Lead Status, notes, dates, booking value) are not touched.
 */
function migrateCustomerColumns_(ss) {
  const sh = ss.getSheetByName(CRM.tabs.customers);
  if (!sh || sh.getLastColumn() < 1) return;
  const read = () => sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h || '').trim());
  let headers = read();
  const hasLatest = headers.indexOf('Latest Quotation Date') >= 0;
  const needsCreated = headers.indexOf('Quotation Created') < 0 && headers.indexOf('First Seen') >= 0;
  if (!hasLatest && !needsCreated) return;

  const backupName = 'Customer CRM backup';
  if (!ss.getSheetByName(backupName)) sh.copyTo(ss).setName(backupName);

  if (hasLatest) {
    let latest = headers.indexOf('Latest Quotation Date');
    const eventCol = headers.indexOf('Event Date');
    if (eventCol >= 0 && eventCol !== latest) {
      sh.deleteColumn(eventCol + 1);
      headers = read();
      latest = headers.indexOf('Latest Quotation Date');
    }
    sh.getRange(1, latest + 1).setValue('Event Date');
    headers = read();
  }
  const firstSeen = headers.indexOf('First Seen');
  if (firstSeen >= 0 && headers.indexOf('Quotation Created') < 0) sh.getRange(1, firstSeen + 1).setValue('Quotation Created');
}

function parseIds_(value) {
  try { return JSON.parse(value || '[]').join(', '); } catch { return ''; }
}
