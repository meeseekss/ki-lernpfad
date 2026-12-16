// iPhone Duo: läuft als normales Skript im <head>, noch bevor die App startet.
//
// Auf dem Duo stellt iOS die Statusleiste (Uhrzeit, Akku) zugeklappt und aufgeklappt im Querformat
// als eigene Spalte an den rechten Rand, direkt unter die Kamera. Mit dem Statusleisten-Stil
// „default“ schiebt iOS eine Web-App komplett links neben diese Spalte: Die Spalte bleibt leer, und
// die App kann dort nichts zeichnen. Nur mit „black-translucent“ reicht die App unter die Spalte,
// und env(safe-area-inset-right) meldet ihre Breite. Dann setzen wir unsere Tabs genau dort hinein,
// unter Uhrzeit und Akku – so wie Apple es für das Duo vorsieht.
//
// Wichtig: iOS liest den Stil nur beim „Zum Home-Bildschirm hinzufügen“. Nach einer Änderung muss
// die App vom Home-Bildschirm entfernt und neu hinzugefügt werden.
//
// Nur auf dem Duo: Auf normalen iPhones würde „black-translucent“ die Statusleiste über den Kopf
// der App legen. Das Duo meldet auf beiden Displays die Größe des Außendisplays (466 × 678 Punkte);
// zur Sicherheit erkennen wir auch das Innendisplay (626 × 890). Kein anderes iPhone hat diese Maße.
(function () {
  var masse = [screen.width, screen.height].sort(function (x, y) { return x - y; }).join('x');
  if (masse !== '466x678' && masse !== '626x890') return;

  var wurzel = document.documentElement;
  wurzel.classList.add('duo');

  var alt = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (alt) alt.remove();
  var meta = document.createElement('meta');
  meta.name = 'apple-mobile-web-app-status-bar-style';
  meta.content = 'black-translucent';
  document.head.appendChild(meta);

  // Liegt eine Statusspalte am Rand? Dann data-leiste="rechts" bzw. "links" an <html>.
  // Ohne Spalte (Safari-Tab, alte Home-Bildschirm-Verknüpfung, aufgeklappt hochkant) bleibt die
  // Leiste unten. Die Ränder kommen aus --rand-rechts/--rand-links (siehe app.css).
  function messen() {
    if (!document.body) return;
    var sonde = document.createElement('div');
    sonde.style.cssText =
      'position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;' +
      'padding-left:var(--rand-links);padding-right:var(--rand-rechts)';
    document.body.appendChild(sonde);
    var stil = getComputedStyle(sonde);
    var rechts = parseFloat(stil.paddingRight) || 0;
    var links = parseFloat(stil.paddingLeft) || 0;
    sonde.remove();

    var seite = rechts >= 40 ? 'rechts' : links >= 40 ? 'links' : '';
    if (seite) wurzel.setAttribute('data-leiste', seite);
    else wurzel.removeAttribute('data-leiste');
  }

  document.addEventListener('DOMContentLoaded', messen);
  window.addEventListener('resize', messen);
  window.addEventListener('orientationchange', function () { setTimeout(messen, 300); });
  // iOS liefert die Ränder nach dem Auf- und Zuklappen manchmal einen Moment später.
  window.addEventListener('pageshow', function () { setTimeout(messen, 300); });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) setTimeout(messen, 300);
  });
})();
