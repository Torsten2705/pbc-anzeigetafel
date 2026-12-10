// Erzeugt die App-Symbole „TM Scorer“ (blau) und „TM Scorer Offline“ (grün)
// als Android-Icons (adaptiv + klassisch) und als PNG für Download-Seite und Anleitungen.
// Aufruf aus dem Repo-Hauptordner: node android/werkzeuge/symbole.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const R = path.resolve(__dirname, '../..');
const font = fs.readFileSync(path.join(R, 'fonts/saira-condensed-latin-800-normal.woff2')).toString('base64');
const APPS = {
  tafel: { bg: '#156EBA', fg: '#FFFFFF', png: 'tm-scorer.png', res: 'android/app/src/tafel/res', word: 'SCORER' },
  // Offline-App (eigenes Projekt android-offline/): grün wie das Tuch, Schriftzug OFFLINE
  offline: { bg: '#0B5D3B', fg: '#FFFFFF', png: 'tm-scorer-offline.png', res: 'android-offline/app/src/main/res', word: 'OFFLINE' } };
// Schriftzug im 512er-Raster; scale<1 rückt ihn für die adaptive Ebene in die sichere Mitte
const mark = (fg, scale, word = 'SCORER') => `<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
<text x="256" y="300" text-anchor="middle" font-family="S" font-size="250" letter-spacing="-4" fill="${fg}">TM</text>
<rect x="120" y="338" width="272" height="10" rx="5" fill="#FFB020"/>
<text x="256" y="410" text-anchor="middle" font-family="S" font-size="58" letter-spacing="8" fill="${fg}">${word}</text></g>`;
const svg = (bg, body, round) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<style>@font-face{font-family:S;src:url(data:font/woff2;base64,${font})}</style>
${bg ? `<rect width="512" height="512" rx="${round}" fill="${bg}"/>` : ''}${body}</svg>`;
const SIZES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const shot = async (s, px, out) => {
    await p.setViewportSize({ width: px, height: px });
    await p.setContent(`<html><body style="margin:0;background:transparent">${s.replace('width="512" height="512"', `width="${px}" height="${px}"`)}</body></html>`);
    await p.evaluate(() => document.fonts.ready);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await p.screenshot({ path: out, omitBackground: true });
  };
  for (const [fl, a] of Object.entries(APPS)) {
    const res = path.join(R, a.res);
    for (const [d, f] of Object.entries(SIZES)) {
      await shot(svg(a.bg, mark(a.fg, 1, a.word), 96), Math.round(48 * f), path.join(res, `mipmap-${d}/ic_launcher.png`));
      await shot(svg(null, mark(a.fg, 0.8, a.word), 0), Math.round(108 * f), path.join(res, `mipmap-${d}/ic_launcher_fg.png`));
    }
    fs.mkdirSync(path.join(res, 'mipmap-anydpi-v26'), { recursive: true });
    fs.writeFileSync(path.join(res, 'mipmap-anydpi-v26/ic_launcher.xml'),
      `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/symbol_grund"/>\n    <foreground android:drawable="@mipmap/ic_launcher_fg"/>\n</adaptive-icon>\n`);
    fs.mkdirSync(path.join(res, 'values'), { recursive: true });
    fs.writeFileSync(path.join(res, 'values/symbol.xml'),
      `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="symbol_grund">${a.bg}</color>\n</resources>\n`);
    await shot(svg(a.bg, mark(a.fg, 1, a.word), 110), 192, path.join(R, 'server/public/apps', a.png));
  }
  await b.close();
})();
