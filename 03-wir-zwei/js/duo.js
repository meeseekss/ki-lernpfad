// Duo-Modus fürs iPhone Duo: klassisches Skript mit „defer“ im <head>. Es blockiert das Laden nicht
// und läuft trotzdem noch vor der App (Skripte mit defer und Module laufen in ihrer Reihenfolge).
// Ein- und ausschalten in den Einstellungen (oder per Adresse ?duo=an / ?duo=aus).
//
// Auf dem Duo stellt iOS die Statusleiste (Uhrzeit, Akku) zugeklappt und aufgeklappt im Querformat
// als eigene Spalte an den rechten Rand, unter die Kamera. Im Duo-Modus stehen Zahnrad und Tabs
// senkrecht am rechten Rand (data-leiste="rechts" an <html>), aufgeklappt hochkant bleibt die
// Leiste unten.
//
// Damit die Leiste IN der Statusspalte unter Uhrzeit und Akku sitzt (statt daneben), muss die App
// unter die Spalte reichen. Das geht nur mit dem Statusleisten-Stil „black-translucent“, und den
// liest iOS nur beim „Zum Home-Bildschirm hinzufügen“. Deshalb: Duo-Modus in Safari einschalten
// (z. B. über ?duo=an), dann zum Home-Bildschirm hinzufügen. Meldet iOS die Spalte über
// env(safe-area-inset-*), nimmt die Leiste genau deren Breite, sonst 84 Punkte.
(function () {
  var SCHLUESSEL = 'wir-zwei-duo';
  var wurzel = document.documentElement;

  function lesen() {
    try { return localStorage.getItem(SCHLUESSEL) === 'an'; } catch (e) { return false; }
  }
  function speichern(an) {
    try {
      if (an) localStorage.setItem(SCHLUESSEL, 'an');
      else localStorage.removeItem(SCHLUESSEL);
    } catch (e) { /* privater Modus: gilt dann nur bis zum Neuladen */ }
  }

  var wunsch = new URLSearchParams(location.search).get('duo');
  if (wunsch === 'an' || wunsch === 'aus') speichern(wunsch === 'an');
  var an = lesen();

  function statusleiste(stil) {
    var alt = document.querySelectorAll('meta[name="apple-mobile-web-app-status-bar-style"]');
    for (var i = 0; i < alt.length; i++) alt[i].remove();
    var meta = document.createElement('meta');
    meta.name = 'apple-mobile-web-app-status-bar-style';
    meta.content = stil;
    document.head.appendChild(meta);
  }

  // Wo kommt die Leiste hin? Ränder kommen aus --rand-rechts/--rand-links (siehe app.css).
  function messen() {
    if (!an) {
      wurzel.removeAttribute('data-leiste');
      wurzel.removeAttribute('data-unter-statusspalte');
      wurzel.style.removeProperty('--leiste-breite');
      return;
    }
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

    var seite = '';
    var breite = 84;
    var unterSpalte = rechts >= 40 || links >= 40;
    if (rechts >= 40) { seite = 'rechts'; breite = rechts; }
    else if (links >= 40) { seite = 'links'; breite = links; }
    // Ohne gemeldete Spalte: zugeklappt (schmal) und quer trotzdem rechts, aufgeklappt hochkant unten.
    else if (innerWidth < 600 || innerWidth > innerHeight) seite = 'rechts';

    // Liegt die App unter der Statusspalte, schreibt iOS dort weiß – app.css legt eine Kappe dahinter.
    if (unterSpalte) wurzel.setAttribute('data-unter-statusspalte', '');
    else wurzel.removeAttribute('data-unter-statusspalte');
    if (seite) {
      wurzel.setAttribute('data-leiste', seite);
      wurzel.style.setProperty('--leiste-breite', breite + 'px');
    } else {
      wurzel.removeAttribute('data-leiste');
      wurzel.style.removeProperty('--leiste-breite');
    }
  }

  function anwenden() {
    wurzel.classList.toggle('duo', an);
    statusleiste(an ? 'black-translucent' : 'default');
    messen();
  }

  // Für den Schalter in den Einstellungen (js/app.js)
  window.duoModus = {
    an: function () { return an; },
    setzen: function (neu) { an = !!neu; speichern(an); anwenden(); },
  };

  if (an) anwenden();
  document.addEventListener('DOMContentLoaded', messen);
  window.addEventListener('resize', messen);
  window.addEventListener('orientationchange', function () { setTimeout(messen, 300); });
  // iOS liefert die Ränder nach dem Auf- und Zuklappen manchmal einen Moment später.
  window.addEventListener('pageshow', function () { setTimeout(messen, 300); });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) setTimeout(messen, 300);
  });
})();
