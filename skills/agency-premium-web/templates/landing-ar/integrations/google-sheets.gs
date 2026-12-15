/** Saves leads into a Google Sheet.
 * 1. In the Sheet: Extensions > Apps Script, paste this file.
 * 2. Project Settings > Script properties: add SECRET with a long random value.
 * 3. Deploy > New deployment > Web app > Execute as: Me, Who has access: Anyone. Copy the /exec URL.
 * 4. Put the URL in LEADS_WEBHOOK_URL and the same value in LEADS_WEBHOOK_SECRET.
 */
function doPost(e) {
  var out = function (o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); };
  var lock = LockService.getScriptLock();
  try {
    var b = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || b.secret !== secret) return out({ ok: false });
    lock.waitLock(10000);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName('Leads') || ss.insertSheet('Leads');
    if (!sh.getLastRow()) sh.appendRow(['التاريخ', 'الاسم', 'الجوال', 'الاحتياج', 'المصدر', 'الحالة']);
    // visitors' text must never run as a formula
    var safe = function (v) { v = String(v || ''); return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; };
    sh.appendRow([b.at, safe(b.name), "'" + b.phone, safe(b.need), safe(b.source), 'جديد']);
    return out({ ok: true });
  } catch (err) { return out({ ok: false }); } finally { lock.releaseLock(); }
}
