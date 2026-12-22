import { test, expect } from '@playwright/test';

// Alle Tests laufen im Demo-Modus (?demo in der Adresse), egal was in js/konfig.js steht.
// Jeder Test bekommt einen frischen Browser-Speicher und damit eine frische Demo.

test.beforeEach(async ({ page }) => {
  await page.goto('/?demo');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
});

test('Stimmung wählen bleibt nach dem Neuladen markiert', async ({ page }) => {
  const platt = page.getByRole('button', { name: 'Platt' });
  await platt.click();
  await expect(platt).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Platt' })).toHaveAttribute('aria-pressed', 'true');
});

test('Umarmung schicken zeigt die Bestätigung', async ({ page }) => {
  await page.getByRole('button', { name: 'Umarmung schicken' }).click();
  await expect(page.getByRole('button', { name: 'Umarmung ist unterwegs' })).toBeDisabled();
});

test('Frage des Tages: Antwort deckt beide auf und ist danach fest', async ({ page }) => {
  await page.getByRole('link', { name: /Fragen/ }).first().click();
  const karte = page.getByRole('region', { name: 'Frage von Sie' });
  await expect(karte.getByText('Versteckt, bis du geantwortet hast')).toBeVisible();
  await expect(karte.getByText('Ramen')).toHaveCount(0);

  await karte.getByLabel('Deine Antwort').fill('Lasagne: schwer, aber gut.');
  await karte.getByRole('button', { name: 'Antworten und aufdecken' }).click();

  await expect(karte.getByText('Lasagne: schwer, aber gut.')).toBeVisible();
  await expect(karte.getByText(/Ramen/)).toBeVisible();
  await expect(karte.getByLabel('Deine Antwort')).toHaveCount(0); // kein Ändern mehr möglich
});

test('Eigene Frage stellen: Partnerin antwortet in der Demo', async ({ page }) => {
  await page.goto('/?demo#fragen');
  await page.getByLabel('Deine Frage').first().fill('Welche Superkraft hättest du gern?');
  await page.getByRole('button', { name: 'Frage stellen' }).click();

  const karte = page.getByRole('region', { name: 'Deine Frage' });
  await expect(karte.getByText('Welche Superkraft hättest du gern?')).toBeVisible();
  await karte.getByLabel('Deine Antwort').fill('Teleportieren!');
  await karte.getByRole('button', { name: 'Antworten und aufdecken' }).click();
  await expect(karte.getByText('Aufgedeckt', { exact: true })).toBeVisible({ timeout: 6000 });

  // Danach wartet die Karte für morgen
  await expect(page.getByRole('heading', { name: 'Deine Frage für morgen' })).toBeVisible();
});

test('Was würdest du eher: Wahl zeigt Ergebnis und lässt sich nicht ändern', async ({ page }) => {
  await page.goto('/?demo#eher');
  const optionen = page.locator('.option');
  await optionen.first().click();
  await expect(optionen.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/^(Match!|Uneinig)$/)).toBeVisible();

  await expect(optionen.nth(1)).toHaveAttribute('aria-disabled', 'true');
  await optionen.nth(1).click({ force: true }); // trotzdem klicken: darf nichts ändern
  await expect(optionen.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(optionen.nth(1)).toHaveAttribute('aria-pressed', 'false');
});

test('Archiv zeigt die Fragen der letzten Tage', async ({ page }) => {
  await page.getByRole('link', { name: 'Archiv' }).click();
  await expect(page.getByText('Wenn du ein Tier wärst, welches wärst du?')).toBeVisible();
  await expect(page.getByText(/tagsüber faul/)).toBeVisible();
});

test('Foto des Tages: Kamera-Ablauf, Posten und Tauschen', async ({ page }) => {
  await page.getByRole('link', { name: /Foto des Tages/ }).first().click();
  // Das Foto der Partnerin ist sofort sichtbar
  const ihres = page.getByRole('region', { name: 'Foto von Sie' });
  await expect(ihres.locator('.foto-gross')).toBeVisible();

  await page.getByRole('button', { name: 'Foto machen' }).click();
  const kamera = page.getByRole('dialog', { name: 'Foto des Tages aufnehmen' });
  await expect(kamera.getByRole('button', { name: 'Foto aufnehmen' })).toBeEnabled();
  await kamera.getByRole('button', { name: 'Foto aufnehmen' }).click();
  // Nach Countdown kommt die Vorschau
  await expect(kamera.getByRole('button', { name: 'Posten' })).toBeVisible({ timeout: 10000 });
  await kamera.getByRole('button', { name: 'Posten' }).click();

  const meins = page.getByRole('region', { name: 'Dein Foto' });
  await expect(meins.locator('.foto-gross')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Foto machen' })).toHaveCount(0); // nur ein Foto pro Tag

  // Antippen des kleinen Bildes tauscht groß und klein
  const vorher = await meins.locator('.foto-gross').getAttribute('src');
  await meins.getByRole('button', { name: 'Bilder tauschen' }).click();
  await expect(meins.locator('.foto-gross')).not.toHaveAttribute('src', vorher);
});

test('Foto des Tages: Abbrechen schließt die Kamera ohne zu posten', async ({ page }) => {
  await page.goto('/?demo#foto');
  await page.getByRole('button', { name: 'Foto machen' }).click();
  await page.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(page.getByRole('dialog', { name: 'Foto des Tages aufnehmen' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Foto machen' })).toBeVisible();
});

test('Zeile „Seit … zusammen“ unter Heute und Datum ändern', async ({ page }) => {
  await expect(page.getByText(/^Seit .* zusammen$/)).toBeVisible();
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  // Heute als Datum → „erster gemeinsamer Tag“
  const heute = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date());
  await page.getByLabel('Zusammen seit').fill(heute);
  await page.locator('form[data-form="zusammen"]').getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('Heute ist euer erster gemeinsamer Tag 💞')).toBeVisible();
});

test('Sicherheitsregeln (CSP): Supabase kommt aus dem eigenen Repo, fremde Skripte sind gesperrt', async ({ page }) => {
  const verstoesse = await page.evaluate(async () => {
    const liste: string[] = [];
    document.addEventListener('securitypolicyviolation', (ev) => liste.push(ev.violatedDirective));
    const modul = await import('./js/vendor/supabase-2.45.4.js');
    if (typeof modul.createClient !== 'function') liste.push('createClient fehlt');
    // Ein fremdes Skript muss geblockt werden
    await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm').catch(() => {});
    return liste;
  });
  expect(verstoesse).toEqual(['script-src-elem']);
});

test('Neue Stimmungen Krank und Neutral bleiben nach dem Neuladen markiert', async ({ page }) => {
  for (const name of ['Krank', 'Neutral']) {
    await page.getByRole('button', { name }).click();
    await expect(page.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await expect(page.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
  }
});

test('Ist der Partner krank, gibt es die Genesungsumarmung statt der normalen', async ({ page }) => {
  await page.evaluate(() => {
    const stand = JSON.parse(localStorage.getItem('wir-zwei-demo')!);
    stand.partner.stimmung = 'krank';
    localStorage.setItem('wir-zwei-demo', JSON.stringify(stand));
  });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Umarmung schicken', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Genesungsumarmung schicken' }).click();
  await expect(page.getByRole('button', { name: 'Genesungsumarmung ist unterwegs' })).toBeDisabled();
});

// iPhone Duo: zugeklappt einspaltig, aufgeklappt zweispaltig (Größen aus Apples Pixelangaben, Faktor 3)
test.describe('iPhone Duo', () => {
  const nebeneinander = async (page, a, b) => {
    const [ka, kb] = [await page.locator(a).first().boundingBox(), await page.locator(b).first().boundingBox()];
    return Math.abs(ka!.y - kb!.y) < 2 && kb!.x > ka!.x + ka!.width;
  };
  const statusleiste = (page) => page.locator('meta[name="apple-mobile-web-app-status-bar-style"]').getAttribute('content');
  // Täuscht die Ränder vor, die iOS mit „black-translucent“ meldet (im Browser sonst immer 0).
  const raender = async (page, r: { oben?: number; rechts?: number }) => {
    await page.addStyleTag({ content: `:root { --rand-oben: ${r.oben ?? 0}px !important; --rand-rechts: ${r.rechts ?? 0}px !important; }` });
    await page.evaluate(() => dispatchEvent(new Event('resize')));
  };

  test('ohne Duo-Modus bleibt alles wie auf einem normalen iPhone', async ({ page }) => {
    await page.setViewportSize({ width: 466, height: 678 });
    await page.goto('/?demo');
    expect(await statusleiste(page)).toBe('default');
    const leiste = (await page.locator('nav.tabs').boundingBox())!;
    expect(leiste.width).toBeGreaterThan(400);
    expect(await nebeneinander(page, '.partner-karte', '.pflanze-karte')).toBe(false);
  });

  test('Schalter in den Einstellungen: Tabs rechts unter der Kamera, bleibt nach Neuladen, wieder aus', async ({ page }) => {
    await page.setViewportSize({ width: 466, height: 678 });
    await page.goto('/?demo');
    await page.locator('.kopf .rund-knopf[data-aktion="einstellungen"]').click();
    await page.getByRole('button', { name: 'Duo-Modus einschalten' }).click();
    expect(await statusleiste(page)).toBe('black-translucent');
    let leiste = (await page.locator('nav.tabs').boundingBox())!;
    expect(leiste.width).toBeCloseTo(84, 0);
    expect(leiste.x + leiste.width).toBeCloseTo(466, 0);
    // Ohne gemeldete Statusspalte schreibt iOS selbst – dann keine Kappe
    expect(await page.locator('html').getAttribute('data-unter-statusspalte')).toBeNull();
    await page.reload();
    leiste = (await page.locator('nav.tabs').boundingBox())!;
    expect(leiste.width).toBeCloseTo(84, 0);
    const zahnrad = (await page.locator('nav.tabs .tab-einstellungen').boundingBox())!;
    expect(zahnrad.y).toBeGreaterThanOrEqual(152);
    const letzter = (await page.locator('nav.tabs .tab').last().boundingBox())!;
    expect(letzter.y + letzter.height).toBeLessThanOrEqual(678);
    const karte = (await page.locator('.partner-karte').boundingBox())!;
    expect(karte.x + karte.width).toBeLessThanOrEqual(466 - 84);
    await expect(page.locator('.kopf .rund-knopf')).toBeHidden();
    await page.locator('nav.tabs').getByRole('button', { name: 'Einstellungen' }).click();
    await expect(page.getByRole('dialog', { name: 'Einstellungen' })).toBeVisible();
    await page.getByRole('button', { name: 'Duo-Modus ausschalten' }).click();
    expect(await statusleiste(page)).toBe('default');
    leiste = (await page.locator('nav.tabs').boundingBox())!;
    expect(leiste.width).toBeGreaterThan(400);
  });

  test('Duo-Modus mit gemeldeter Statusspalte: Leiste genau so breit wie die Spalte', async ({ page }) => {
    await page.setViewportSize({ width: 466, height: 678 });
    await page.goto('/?demo&duo=an');
    await raender(page, { rechts: 90 });
    const leiste = (await page.locator('nav.tabs').boundingBox())!;
    expect(leiste.width).toBeCloseTo(90, 0);
    expect(leiste.x + leiste.width).toBeCloseTo(466, 0);
    // Leiste in den App-Farben, schwarze Kappe nur hinter Uhrzeit und Akku
    const farben = await page.evaluate(() => ({
      leiste: getComputedStyle(document.querySelector('nav.tabs')!).backgroundColor,
      kappe: getComputedStyle(document.querySelector('nav.tabs')!, '::before').backgroundColor,
    }));
    expect(farben.leiste).not.toBe('rgb(0, 0, 0)');
    expect(farben.kappe).toBe('rgb(0, 0, 0)');
  });

  test('Duo-Modus aufgeklappt hochkant: zweispaltig, Leiste unten, schwarzes Band unter der Statusleiste', async ({ page }) => {
    await page.setViewportSize({ width: 626, height: 890 });
    await page.goto('/?demo&duo=an');
    await raender(page, { oben: 82 });
    expect(await nebeneinander(page, '.partner-karte', '.pflanze-karte')).toBe(true);
    const leiste = (await page.locator('nav.tabs').boundingBox())!;
    expect(leiste.width).toBeGreaterThan(500);
    const band = await page.evaluate(() => {
      const s = getComputedStyle(document.body, '::before');
      return { hoehe: s.height, farbe: s.backgroundColor };
    });
    expect(band).toEqual({ hoehe: '82px', farbe: 'rgb(0, 0, 0)' });
    await page.goto('/?demo#foto');
    expect(await nebeneinander(page, '.foto-aufruf', '.foto-karte')).toBe(true);
    const breite = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(breite).toBeLessThanOrEqual(0);
  });

  test('Duo-Modus aufgeklappt quer: zweispaltig, Tabs rechts, nichts steht über', async ({ page }) => {
    await page.setViewportSize({ width: 890, height: 626 });
    await page.goto('/?demo&duo=an');
    expect(await nebeneinander(page, '.partner-karte', '.pflanze-karte')).toBe(true);
    const leiste = (await page.locator('nav.tabs').boundingBox())!;
    expect(leiste.width).toBeCloseTo(84, 0);
    const pflanze = (await page.locator('.pflanze-karte').boundingBox())!;
    expect(pflanze.x + pflanze.width).toBeLessThanOrEqual(890 - 84);
    const breite = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(breite).toBeLessThanOrEqual(0);
  });

  test('Auf- und Zuklappen wechselt das Layout sofort, ohne Neuladen', async ({ page }) => {
    await page.setViewportSize({ width: 466, height: 678 });
    await page.goto('/?demo&duo=an');
    await page.getByRole('button', { name: 'Platt' }).click();
    await page.setViewportSize({ width: 626, height: 890 });
    expect(await nebeneinander(page, '.partner-karte', '.pflanze-karte')).toBe(true);
    const leiste = (await page.locator('nav.tabs').boundingBox())!;
    expect(leiste.width).toBeGreaterThan(500);
    await page.setViewportSize({ width: 466, height: 678 });
    // Das resize-Ereignis kommt einen Moment nach der Größenänderung
    await expect.poll(async () => Math.round((await page.locator('nav.tabs').boundingBox())!.width)).toBe(84);
    await expect(page.getByRole('button', { name: 'Platt' })).toHaveAttribute('aria-pressed', 'true');
  });
});

test.describe('normales iPhone', () => {
  test('ohne Duo-Modus: Statusleiste „default“, Leiste unten, auch quer', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto('/?demo');
    expect(await page.locator('meta[name="apple-mobile-web-app-status-bar-style"]').getAttribute('content')).toBe('default');
    const leiste = (await page.locator('nav.tabs').boundingBox())!;
    expect(leiste.width).toBeGreaterThan(300);
    await expect(page.locator('nav.tabs').getByRole('button', { name: 'Einstellungen' })).toBeHidden();
    await page.setViewportSize({ width: 852, height: 393 });
    await page.addStyleTag({ content: ':root { --rand-rechts: 59px !important; }' });
    await page.evaluate(() => dispatchEvent(new Event('resize')));
    expect(await page.locator('html').getAttribute('data-leiste')).toBeNull();
  });
});
