/* Eifelohr – Weihnachts-/Jahreswechsel-Hinweis
   Zeigt die Feiertags-Öffnungszeiten beim ersten Seitenaufruf einer Sitzung.
   - Nur einmal pro Browser-Sitzung (sessionStorage)
   - Läuft automatisch aus (nach dem 04.01.2027 nichts mehr)
   - Schließbar per X, Klick auf Hintergrund oder Esc-Taste
   Zum Entfernen nach der Saison: diese Datei-Einbindung aus den Seiten nehmen
   oder die Datei leeren. */
(function () {
  'use strict';

  // Nach Ablauf (ab 05.01.2027) nichts mehr anzeigen.
  var ABLAUF = new Date('2027-01-05T00:00:00+01:00');
  if (new Date() >= ABLAUF) return;

  // Nur einmal pro Sitzung.
  try { if (sessionStorage.getItem('eo_xmas_2026')) return; } catch (e) {}

  function init() {
    try { sessionStorage.setItem('eo_xmas_2026', '1'); } catch (e) {}

    if (!document.getElementById('eo-xmas-style')) {
      var style = document.createElement('style');
      style.id = 'eo-xmas-style';
      style.textContent =
        '.eo-xmas-overlay{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(15,31,46,.6);opacity:0;transition:opacity .2s ease;-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}' +
        '.eo-xmas-overlay.is-open{opacity:1}' +
        '.eo-xmas-box{position:relative;width:100%;max-width:560px;transform:scale(.96);transition:transform .2s ease}' +
        '.eo-xmas-overlay.is-open .eo-xmas-box{transform:scale(1)}' +
        '.eo-xmas-box img{width:100%;height:auto;display:block;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.35)}' +
        '.eo-xmas-close{position:absolute;top:-14px;right:-14px;width:40px;height:40px;border-radius:50%;border:none;background:#fff;color:#0F1F2E;font-size:26px;line-height:1;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;padding:0}' +
        '.eo-xmas-close:hover{background:#f2f2f2}' +
        '.eo-xmas-close:focus-visible{outline:3px solid #E2001A;outline-offset:2px}' +
        '@media (max-width:600px){.eo-xmas-overlay{padding:16px}.eo-xmas-close{top:-8px;right:-8px;width:36px;height:36px;font-size:22px}}';
      document.head.appendChild(style);
    }

    var overlay = document.createElement('div');
    overlay.className = 'eo-xmas-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Öffnungszeiten über Weihnachten und Jahreswechsel');
    overlay.innerHTML =
      '<div class="eo-xmas-box">' +
        '<button type="button" class="eo-xmas-close" aria-label="Schließen">\u00d7</button>' +
        '<img src="/images/weihnachten-2026.webp" ' +
          'alt="Feiertags-Öffnungszeiten vom Eifelohr: Montag und Dienstag, 21. und 22.12., 9 bis 18 Uhr; Montag bis Mittwoch, 28. bis 30.12., 9 bis 18 Uhr; ab Montag, 04.01.2027, wieder wie gewohnt. Frohe Festtage wünscht Ihr Eifelohr-Team." ' +
          'width="2000" height="1500">' +
      '</div>';

    var prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    function close() {
      overlay.classList.remove('is-open');
      document.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = prevOverflow;
      setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 220);
    }
    function onKey(e) { if (e.key === 'Escape' || e.keyCode === 27) close(); }

    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    overlay.querySelector('.eo-xmas-close').addEventListener('click', close);
    document.addEventListener('keydown', onKey);

    document.body.appendChild(overlay);
    requestAnimationFrame(function () { overlay.classList.add('is-open'); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
