/**
 * Eifelohr — Bewerber-Leads „Hörakustik-Meister" (/jobs/meister)
 * Google Apps Script Web-App: speichert Formulardaten im Tab „Leads",
 * schickt eine E-Mail-Benachrichtigung und meldet das Conversion-Event
 * serverseitig an die Meta Conversions API (dedupliziert über event_id).
 *
 * ────────────────────────────────────────────────────────────────────
 * EINRICHTUNG (einmalig)
 * 1. Neues Google Sheet anlegen. Einen Tab exakt „Leads" nennen.
 *    Erste Zeile als Kopfzeile (Script legt sie sonst automatisch an):
 *    Zeitpunkt | Name | Telefon | E-Mail | Meisterbrief | Frühester Start |
 *    Rückrufzeit | Variante | utm_source | utm_medium | utm_campaign |
 *    utm_content | utm_term | Seite | event_id
 * 2. Erweiterungen → Apps Script. Diesen Code einfügen.
 * 3. Projekteinstellungen → Skripteigenschaften (Script Properties) setzen:
 *      WEBHOOK_KEY          = derselbe Wert wie in /jobs/meister (WEBHOOK_KEY)
 *      NOTIFY_EMAIL         = Adresse für die Benachrichtigung (z. B. hi@eifelohr.de)
 *      META_PIXEL_ID        = (optional) Meta-Pixel-ID — nur wenn CAPI genutzt wird
 *      META_CAPI_TOKEN      = (optional) Meta Conversions-API Access-Token
 *    (Die Meta-Werte leer lassen, wenn zunächst nur Sheet + E-Mail genutzt werden.)
 * 4. Bereitstellen → Neue Bereitstellung → Typ „Web-App":
 *      Ausführen als: Ich
 *      Zugriff: „Jeder" (anonym)
 *    Danach die …/exec-URL kopieren und in /jobs/meister/index.html als
 *    WEBHOOK_URL eintragen.
 * 5. Nach jeder Code-Änderung eine NEUE Version bereitstellen (sonst bleibt
 *    die alte Web-App aktiv).
 * ────────────────────────────────────────────────────────────────────
 */

var SHEET_TAB = 'Leads';
var HEADERS = ['Zeitpunkt','Name','Telefon','E-Mail','Meisterbrief','Frühester Start',
               'Rückrufzeit','Variante','utm_source','utm_medium','utm_campaign',
               'utm_content','utm_term','Seite','event_id'];

function doPost(e) {
  try {
    var p = (e && e.parameter) ? e.parameter : {};
    var props = PropertiesService.getScriptProperties();

    // 1) Webhook-Key zeichengenau prüfen
    var expected = props.getProperty('WEBHOOK_KEY') || '';
    if (!expected || String(p.key || '') !== expected) {
      return json_({ ok: false, error: 'unauthorized' });
    }

    // 2) Honeypot: gefüllt => still verwerfen (als ok quittieren)
    if (p._gotcha) { return json_({ ok: true, skipped: 'honeypot' }); }

    var now = new Date();
    var row = [
      now,
      p.name || '', p.telefon || '', p.email || '',
      p.meisterbrief || '', p.start || '', p.rueckrufzeit || '',
      p.variante || '', p.utm_source || '', p.utm_medium || '',
      p.utm_campaign || '', p.utm_content || '', p.utm_term || '',
      p.seite || '', p.event_id || ''
    ];

    // 3) In „Leads" schreiben (Tab + Kopfzeile bei Bedarf anlegen)
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_TAB) || ss.insertSheet(SHEET_TAB);
    if (sheet.getLastRow() === 0) { sheet.appendRow(HEADERS); }
    sheet.appendRow(row);

    // 4) E-Mail-Benachrichtigung
    var notify = props.getProperty('NOTIFY_EMAIL');
    if (notify) {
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
      MailApp.sendEmail({ to: notify, subject: 'Neue Bewerbung: Hörakustik-Meister', body: body });
    }

    // 5) Meta Conversions API (serverseitig, dedupliziert über event_id)
    try { sendMetaCapi_(p, props); } catch (capiErr) { /* CAPI darf das Speichern nie blockieren */ }

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet() {
  return ContentService.createTextOutput('OK');
}

/** Meta Conversions API: Event „SubmitApplication" mit demselben event_id wie der Pixel. */
function sendMetaCapi_(p, props) {
  var pixel = props.getProperty('META_PIXEL_ID');
  var token = props.getProperty('META_CAPI_TOKEN');
  if (!pixel || !token) return;              // CAPI nicht konfiguriert -> überspringen

  var userData = {};
  if (p.email)   userData.em = [sha256_(normalize_(p.email))];
  if (p.telefon) userData.ph = [sha256_(p.telefon.replace(/[^0-9]/g, ''))];

  var payload = {
    data: [{
      event_name: 'SubmitApplication',
      event_time: Math.floor(Date.now() / 1000),
      event_id: p.event_id || '',           // Dedup mit dem Browser-Pixel
      action_source: 'website',
      event_source_url: p.seite || 'https://www.eifelohr.de/jobs/meister',
      user_data: userData
    }]
  };

  UrlFetchApp.fetch(
    'https://graph.facebook.com/v19.0/' + pixel + '/events?access_token=' + encodeURIComponent(token),
    { method: 'post', contentType: 'application/json', payload: JSON.stringify(payload), muteHttpExceptions: true }
  );
}

function normalize_(s) { return String(s).trim().toLowerCase(); }

function sha256_(s) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
