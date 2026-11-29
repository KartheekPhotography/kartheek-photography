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
  customerHeaders: [
    'Session ID', 'Customer Name', 'Phone', 'Location', 'First Seen', 'Last Activity',
    'Quotation Count', 'Build Count', 'Download / Submit Count', 'Inactivity Count',
    'Quotation IDs', 'Latest Quotation Status', 'Latest Quotation Date', 'Latest Quotation Value',
    'Lead Status', 'Next Follow-up', 'Follow-up Notes', 'Booking Value', 'Lost Reason',
    'Event Date', 'Version Count', 'Comments', 'Follow-up Count', 'Last Contacted Date', 'Next Contact Date'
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
    const customerSheet = ensureSheet_(ss, CRM.tabs.customers, CRM.customerHeaders);
    const quoteSheet = ensureSheet_(ss, CRM.tabs.quotes, CRM.quoteHeaders);
    const activitySheet = ensureSheet_(ss, CRM.tabs.activity, CRM.activityHeaders);

    // Preserve the manual CRM fields by matching rows on the stable Session ID.
    const oldValues = customerSheet.getDataRange().getValues();
    const oldById = new Map();
    for (let i = 1; i < oldValues.length; i++) {
      const id = String(oldValues[i][0] || '');
      if (id) oldById.set(id, oldValues[i]);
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

    const customerRows = [CRM.customerHeaders];
    (payload.sessions || []).forEach(s => {
      const previous = oldById.get(String(s.session_id)) || [];
      const q = latestQuoteBySession.get(String(s.session_id)) || {};
      customerRows.push([
        s.session_id, s.customer_name, s.customer_phone, s.event_location, s.first_seen_at,
        s.last_activity_at, Number(s.quote_count || 0), Number(s.build_count || 0),
        Number(s.download_count || 0), Number(s.inactivity_count || 0),
        parseIds_(s.quote_ids_json), q.status || '', q.event_date || '', q.quote_total || '',
        previous[14] || 'New', previous[15] || '', previous[16] || '', previous[17] || '', previous[18] || '',
        q.event_date || '', versionCountBySession.get(String(s.session_id)) || 0, q.comments || '',
        previous[22] === 0 ? 0 : (previous[22] || ''), previous[23] || '', previous[24] || ''
      ]);
    });
    replaceData_(customerSheet, customerRows);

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
  // Rebuild only the Dashboard tab. Customer CRM, Quotations and Activity Log
  // remain untouched by this function.
  sh.getRange(1, 1, Math.max(sh.getMaxRows(), 40), Math.max(sh.getMaxColumns(), 4)).breakApart();
  sh.clear();

  const sessions = payload.sessions || [];
  const quotes = payload.quotes || [];
  const events = payload.events || [];
  const now = new Date();
  const tz = Session.getScriptTimeZone() || 'Asia/Kolkata';
  const todayKey = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
  const monthKey = Utilities.formatDate(now, tz, 'yyyy-MM');

  const sessionStatusRows = (customerRows || []).map(row => ({
    firstSeen: row[4],
    status: String(row[14] || 'New').trim() || 'New',
    bookingValue: Number(row[17]) || 0
  }));

  // A quote may have multiple revisions. Use the latest revision per Quote ID
  // for value/status totals, while counting each quote only once.
  const latestByQuoteId = new Map();
  quotes.forEach(q => {
    const id = String(q.quote_id || '');
    if (!id) return;
    const previous = latestByQuoteId.get(id);
    if (!previous || Number(q.revision || 0) > Number(previous.revision || 0) ||
        (Number(q.revision || 0) === Number(previous.revision || 0) && String(q.updated_at || '') > String(previous.updated_at || ''))) {
      latestByQuoteId.set(id, q);
    }
  });
  const uniqueQuotes = Array.from(latestByQuoteId.values());

  const isToday = value => dateKey_(value, tz, 'yyyy-MM-dd') === todayKey;
  const isThisMonth = value => dateKey_(value, tz, 'yyyy-MM') === monthKey;
  const inPeriod = (value, period) => period === 'daily' ? isToday(value) : period === 'monthly' ? isThisMonth(value) : true;

  const periodMetrics = period => {
    const periodSessions = sessionStatusRows.filter(s => inPeriod(s.firstSeen, period));
    const periodQuotes = uniqueQuotes.filter(q => inPeriod(q.created_at, period));
    const periodSubmitted = uniqueQuotes.filter(q => q.status === 'submitted' && inPeriod(q.updated_at || q.created_at, period));
    const quotedValue = periodQuotes.reduce((sum, q) => sum + (Number(q.quote_total) || 0), 0);
    const booked = periodSessions.filter(s => s.status.toLowerCase() === 'booked');
    return {
      leads: periodSessions.length,
      quotes: periodQuotes.length,
      submitted: periodSubmitted.length,
      quotedValue,
      booked: booked.length,
      bookingValue: booked.reduce((sum, s) => sum + s.bookingValue, 0),
      statuses: periodSessions
    };
  };

  const daily = periodMetrics('daily');
  const monthly = periodMetrics('monthly');
  const overall = periodMetrics('overall');
  const periods = [daily, monthly, overall];
  const rows = [
    ['KARTHEEK PHOTOGRAPHY', '', '', ''],
    ['CRM BUSINESS DASHBOARD', 'Last synced', payload.generated_at || new Date().toISOString(), ''],
    ['', '', '', ''],
    ['BUSINESS PERFORMANCE', '', '', ''],
    ['Metric', 'Today', 'This Month', 'Overall (active records)'],
    ['New Leads', daily.leads, monthly.leads, overall.leads],
    ['Quotations Created', daily.quotes, monthly.quotes, overall.quotes],
    ['Quotations Submitted', daily.submitted, monthly.submitted, overall.submitted],
    ['Quoted Value', daily.quotedValue, monthly.quotedValue, overall.quotedValue],
    ['Booked Leads (from period enquiries)', daily.booked, monthly.booked, overall.booked],
    ['Booking Value (manual CRM values)', daily.bookingValue, monthly.bookingValue, overall.bookingValue],
    ['', '', '', ''],
    ['LEAD STATUS BREAKDOWN', '', '', ''],
    ['Lead Status', 'Today\'s Leads', 'This Month\'s Leads', 'All Active Leads'],
  ];

  const statuses = ['New', 'Contacted', 'Follow-up', 'Negotiation', 'Booked', 'Lost', 'Not Interested'];
  statuses.forEach(status => {
    const count = period => period.statuses.filter(s => s.status.toLowerCase() === status.toLowerCase()).length;
    rows.push([status, count(daily), count(monthly), count(overall)]);
  });

  rows.push(
    ['', '', '', ''],
    ['ACTIVITY SUMMARY', '', '', ''],
    ['Activity', 'Today', 'This Month', 'Overall'],
    ['Build Events', events.filter(e => e.event_type === 'build' && isToday(e.created_at)).length,
      events.filter(e => e.event_type === 'build' && isThisMonth(e.created_at)).length,
      events.filter(e => e.event_type === 'build').length],
    ['Download Events', events.filter(e => e.event_type === 'download' && isToday(e.created_at)).length,
      events.filter(e => e.event_type === 'download' && isThisMonth(e.created_at)).length,
      events.filter(e => e.event_type === 'download').length],
    ['Inactivity Events', events.filter(e => e.event_type === 'inactive' && isToday(e.created_at)).length,
      events.filter(e => e.event_type === 'inactive' && isThisMonth(e.created_at)).length,
      events.filter(e => e.event_type === 'inactive').length],
    ['', '', '', ''],
    ['Notes', 'Leads are grouped by their First Seen date. Submitted quotations are grouped by their latest Updated At date.', '', ''],
    ['', 'Booked leads are based on current Lead Status for enquiries received in each period; this is not the date the booking was confirmed.', '', ''],
    ['', 'Booking Value is taken from the manually maintained Customer CRM field.', '', ''],
    ['', 'Overall totals reflect records currently returned by D1 and are subject to the 90-day retention policy.', '', ''],
    ['', '', '', ''],
    ['FOLLOW-UPS DUE TODAY', '', '', ''],
    ['Quotation ID', 'Customer Name', 'Next Contact Date', 'Lead Status']
  );

  const todayFollowUps = (customerRows || [])
    .filter(row => {
      const nextDate = row[24];
      return nextDate && dateKey_(nextDate, tz, 'yyyy-MM-dd') === todayKey;
    })
    .sort((a, b) => String(a[1]).localeCompare(String(b[1])));
  todayFollowUps.forEach(row => {
    const ids = String(row[10] || '').split(',').map(id => id.trim()).filter(Boolean);
    rows.push([ids[ids.length - 1] || '', row[1] || '', row[24], row[14] || 'New']);
  });
  if (!todayFollowUps.length) rows.push(['No follow-ups scheduled for today', '', '', '']);

  const overdueFollowUps = (customerRows || [])
    .filter(row => {
      const nextDate = row[24];
      const key = nextDate ? dateKey_(nextDate, tz, 'yyyy-MM-dd') : '';
      return key && key < todayKey;
    })
    .sort((a, b) => String(a[24]).localeCompare(String(b[24])));
  rows.push(
    ['', '', '', ''],
    ['OVERDUE FOLLOW-UPS', '', '', ''],
    ['Quotation ID', 'Customer Name', 'Next Contact Date', 'Lead Status']
  );
  overdueFollowUps.forEach(row => {
    const ids = String(row[10] || '').split(',').map(id => id.trim()).filter(Boolean);
    rows.push([ids[ids.length - 1] || '', row[1] || '', row[24], row[14] || 'New']);
  });
  if (!overdueFollowUps.length) rows.push(['No overdue follow-ups', '', '', '']);

  sh.getRange(1, 1, rows.length, 4).setValues(rows);
  sh.getRange('A1:D1').merge();
  sh.getRange('A1').setFontSize(18).setFontWeight('bold');
  sh.getRange('A2:D2').setFontWeight('bold');
  sh.getRange('A4:D4').merge().setFontWeight('bold');
  sh.getRange('A5:D5').setFontWeight('bold').setBackground('#e8e1d8');
  sh.getRange('A13:D13').merge().setFontWeight('bold');
  sh.getRange('A14:D14').setFontWeight('bold').setBackground('#e8e1d8');
  sh.getRange('A23:D23').merge().setFontWeight('bold');
  sh.getRange('A24:D24').setFontWeight('bold').setBackground('#e8e1d8');
  sh.getRange('B9:D9').setNumberFormat('₹#,##0');
  sh.getRange('B11:D11').setNumberFormat('₹#,##0');
  sh.getRange('A1:D30').setVerticalAlignment('middle');
  sh.setColumnWidth(1, 300);
  sh.setColumnWidth(2, 190);
  sh.setColumnWidth(3, 210);
  sh.setColumnWidth(4, 230);
  sh.setFrozenRows(5);
  sh.setRowHeight(1, 32);
  // Follow-up sections are appended below the fixed performance dashboard.
  const followUpTitleRow = rows.findIndex(row => row[0] === 'FOLLOW-UPS DUE TODAY') + 1;
  const overdueTitleRow = rows.findIndex(row => row[0] === 'OVERDUE FOLLOW-UPS') + 1;
  [followUpTitleRow, overdueTitleRow].filter(Boolean).forEach(r => {
    sh.getRange(r, 1, 1, 4).merge().setFontWeight('bold').setBackground('#e8e1d8');
    sh.getRange(r + 1, 1, 1, 4).setFontWeight('bold');
  });
  sh.getRange(1, 1, rows.length, 4).setVerticalAlignment('middle').setWrap(true);
  if (followUpTitleRow) sh.getRange(followUpTitleRow + 2, 3, Math.max(1, rows.length - followUpTitleRow - 1), 1).setNumberFormat('dd-mmm-yyyy');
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
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, CRM.customerHeaders.length).setFontWeight('bold');
  const statusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['New', 'Contacted', 'Follow-up', 'Negotiation', 'Booked', 'Lost', 'Not Interested'], true)
    .setAllowInvalid(false).build();
  if (sh.getMaxRows() > 1) sh.getRange(2, 15, sh.getMaxRows() - 1, 1).setDataValidation(statusRule);
  sh.getRange('P2:P').setNumberFormat('dd-mmm-yyyy');
  sh.getRange('R2:R').setNumberFormat('₹#,##0');
  sh.getRange('T2:T').setNumberFormat('dd-mmm-yyyy');
  sh.getRange('W2:X').setNumberFormat('dd-mmm-yyyy');
  if (sh.getMaxRows() > 1) {
    const dateRule = SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build();
    sh.getRange(2, 23, sh.getMaxRows() - 1, 2).setDataValidation(dateRule);
    const countRule = SpreadsheetApp.newDataValidation().requireNumberGreaterThanOrEqualTo(0).setAllowInvalid(false).build();
    sh.getRange(2, 22, sh.getMaxRows() - 1, 1).setDataValidation(countRule);
  }
}

function parseIds_(value) {
  try { return JSON.parse(value || '[]').join(', '); } catch { return ''; }
}
