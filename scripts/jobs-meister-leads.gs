/**
 * Eifelohr — Bewerbungen „Hörakustik-Meister" (/jobs/meister)
 * Schreibt die Formulardaten in den Tab „Bewerbungen" dieses Google Sheets
 * und schickt eine E-Mail-Benachrichtigung.
 *
 * EINRICHTUNG (einmalig, im Sheet „eifelohr bewerbungen"):
 * 1. Erweiterungen → Apps Script. Diesen Code einfügen, speichern.
 * 2. Bereitstellen → Neue Bereitstellung → Typ „Web-App":
 *      Ausführen als: Ich
 *      Zugriff: „Jeder"
 *    Zugriff beim ersten Mal autorisieren. Danach die …/exec-URL kopieren
 *    und in /jobs/meister/index.html als WEBHOOK_URL eintragen.
 * 3. Nach jeder Code-Änderung: Bereitstellen → Bereitstellungen verwalten →
 *    Bearbeiten → Version „Neu" → Bereitstellen.
 */

var SHEET_TAB = 'Bewerbungen';
var NOTIFY_EMAIL = 'eifelohr.bewerbung@eifelohr.de';
var HEADERS = ['Zeitpunkt','Name','Telefon','E-Mail','Meisterbrief','Frühester Start',
               'Rückrufzeit','Variante','utm_source','utm_medium','utm_campaign',
               'utm_content','utm_term','Seite'];

function doPost(e) {
  try {
    var p = (e && e.parameter) ? e.parameter : {};

    // Honeypot: gefüllt => still verwerfen (als ok quittieren)
    if (p._gotcha) { return json_({ ok: true, skipped: 'honeypot' }); }

    var now = new Date();
    var row = [
      now,
      p.name || '', p.telefon || '', p.email || '',
      p.meisterbrief || '', p.start || '', p.rueckrufzeit || '',
      p.variante || '', p.utm_source || '', p.utm_medium || '',
      p.utm_campaign || '', p.utm_content || '', p.utm_term || '',
      p.seite || ''
    ];

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_TAB) || ss.insertSheet(SHEET_TAB);
    if (sheet.getLastRow() === 0) { sheet.appendRow(HEADERS); }
    sheet.appendRow(row);

    if (NOTIFY_EMAIL) {
      var body = 'Neue Bewerbung Hörakustik-Meister (/jobs/meister)\n\n' +
        'Name: ' + (p.name || '-') + '\n' +
        'Telefon: ' + (p.telefon || '-') + '\n' +
        'E-Mail: ' + (p.email || '-') + '\n' +
        'Meisterbrief: ' + (p.meisterbrief || '-') + '\n' +
        'Frühester Start: ' + (p.start || '-') + '\n' +
        'Beste Rückrufzeit: ' + (p.rueckrufzeit || '-') + '\n' +
        'Variante: ' + (p.variante || '-') + '\n' +
        'UTM: ' + [p.utm_source, p.utm_medium, p.utm_campaign, p.utm_content, p.utm_term].join(' / ') + '\n' +
        'Seite: ' + (p.seite || '-') + '\n';
      MailApp.sendEmail({ to: NOTIFY_EMAIL, subject: 'Neue Bewerbung: Hörakustik-Meister', body: body });
    }

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet() {
  return ContentService.createTextOutput('OK');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
