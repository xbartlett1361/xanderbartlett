/**
 * GTM guide email wall -> Google Sheet.
 *
 * Lives in the "GTM Guide signups (xanderbartlett.com)" sheet:
 * Extensions > Apps Script, paste this file, then Deploy > New deployment >
 * Web app, Execute as: Me, Who has access: Anyone. The /exec URL it gives you
 * goes in index.html as the guide form's data-endpoint.
 *
 * Each signup appends: Timestamp | Email | Source | Referrer | Page
 * (the header row is added automatically if the sheet is empty, so any blank sheet works)
 */
function doPost(e) {
  var p = (e && e.parameter) || {};
  if (p.company_site) return json_({ ok: true });            // bot honeypot

  var email = String(p.email || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return json_({ ok: false, error: 'invalid' });
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(['Timestamp', 'Email', 'Source', 'Referrer', 'Page']);
    sheet.appendRow([new Date(), clean_(email), clean_(p.source), clean_(p.referrer), clean_(p.page)]);
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true });
}

// A visit to the URL in a browser shows this, so you can check the deployment is live.
function doGet() {
  return json_({ ok: true, service: 'gtm-guide-signups' });
}

// Cap length, and stop values being read as spreadsheet formulas.
function clean_(v) {
  v = String(v || '').slice(0, 300);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
