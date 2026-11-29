/**
 * Dashboard.gs - Google Apps Script web app for the old CRM dashboard
 * This is the reference implementation mentioned in the spec.
 * The new CRM supersedes this, but this file is kept for reference.
 */

// This file contains the server-side code for the Dashboard.html web app
// It provides the data endpoints that Dashboard.html calls via google.script.run

function getDashboardData() {
  // This would fetch from the spreadsheet and return the dashboard data
  // Kept for reference - the new CRM has its own dashboard
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const customerSheet = ss.getSheetByName('Customer CRM');
  const quoteSheet = ss.getSheetByName('Quotations');
  const activitySheet = ss.getSheetByName('Activity Log');

  if (!customerSheet || !quoteSheet || !activitySheet) {
    return { error: 'Sheets not found. Run setupCRM() first.' };
  }

  // Return data structure similar to what the new CRM API returns
  return {
    customers: customerSheet.getDataRange().getValues(),
    quotes: quoteSheet.getDataRange().getValues(),
    activity: activitySheet.getDataRange().getValues()
  };
}

function doGet(e) {
  // Serve the Dashboard.html as a web app
  return HtmlService.createHtmlOutputFromFile('Dashboard')
    .setTitle('Kartheek Photography CRM Dashboard')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}