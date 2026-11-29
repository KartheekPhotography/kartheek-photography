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
    'Lead Status', 'Next Follow-up', 'Follow-up Notes', 'Booking Value', 'Lost Reason'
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

    const customerRows = [CRM.customerHeaders];
    (payload.sessions || []).forEach(s => {
      const previous = oldById.get(String(s.session_id)) || [];
      const q = latestQuoteBySession.get(String(s.session_id)) || {};
      customerRows.push([
        s.session_id, s.customer_name, s.customer_phone, s.event_location, s.first_seen_at,
        s.last_activity_at, Number(s.quote_count || 0), Number(s.build_count || 0),
        Number(s.download_count || 0), Number(s.inactivity_count || 0),
        parseIds_(s.quote_ids_json), q.status || '', q.event_date || '', q.quote_total || '',
        previous[14] || 'New', previous[15] || '', previous[16] || '', previous[17] || '', previous[18] || ''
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

    updateDashboard_(ss, payload);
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

function updateDashboard_(ss, payload) {
  const sh = ensureSheet_(ss, CRM.tabs.dashboard, ['Kartheek Photography CRM']);
  sh.clear();
  const sessions = payload.sessions || [];
  const quotes = payload.quotes || [];
  const events = payload.events || [];
  const submitted = quotes.filter(q => q.status === 'submitted').length;
  const generated = quotes.filter(q => q.status === 'generated').length;
  const totalValue = quotes.reduce((sum, q) => sum + (Number(q.quote_total) || 0), 0);
  const rows = [
    ['KARTHEEK PHOTOGRAPHY', 'CRM DASHBOARD'],
    ['Last synced', payload.generated_at || new Date().toISOString()],
    ['', ''],
    ['Metric', 'Current'],
    ['Customer Sessions', sessions.length],
    ['Quotation Records', quotes.length],
    ['Generated Quotations', generated],
    ['Submitted Quotations', submitted],
    ['Build Events', events.filter(e => e.event_type === 'build').length],
    ['Download / Submit Events', events.filter(e => e.event_type === 'download').length],
    ['Inactivity Events', events.filter(e => e.event_type === 'inactive').length],
    ['Total Quoted Value (active records)', totalValue],
    ['Retention', 'Records are synchronised from D1; expired records disappear after the 90-day cleanup.']
  ];
  sh.getRange(1, 1, rows.length, 2).setValues(rows);
  sh.getRange('A1:B1').merge().setFontSize(16).setFontWeight('bold');
  sh.getRange('A4:B4').setFontWeight('bold');
  sh.getRange('B12').setNumberFormat('₹#,##0');
  sh.setColumnWidth(1, 280);
  sh.setColumnWidth(2, 460);
  sh.setFrozenRows(4);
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
}

function parseIds_(value) {
  try { return JSON.parse(value || '[]').join(', '); } catch { return ''; }
}
