#!/usr/bin/env node
/*
 Balance-Simulation für Executive Skies.

 Bots spielen mehrere Spielmonate und geben Angebote ab. Geprüft werden:
  - keine JavaScript-Fehler
  - keine Überschneidungen im Umlauf und lückenlose Orte
  - Monatsergebnis, Blockstunden und Aufträge je Strategie

 Aufruf im Hauptordner (Webserver muss laufen):
   python3 -m http.server 8765 &
   npm i puppeteer-core            # einmalig, außerhalb des Repos oder mit node_modules in .gitignore
   CHROME=/usr/bin/google-chrome node tools/simulation.js [--monate 4] [--modus realistisch|spiel] [--url http://localhost:8765/index.html]

 Strategien:
   1 Jet  · Preis 94 %   aggressiv, ein Jet
   1 Jet  · Preis 100 %  Marktpreis, ein Jet
   2 Jets · Preis 94 %   aggressiv, zweiter Jet (Phenom 300E) dazu
   1 Jet + legacy-650    Startjet plus gebrauchte Legacy 650 (großer Jet im Early-Game)
 Der Bot plant Checks automatisch (mxAuto) und stellt bei Freelance-Kosten einen dritten Piloten ein.
 Meldungen (z. B. Ausfälle) laufen auf ihre Voreinstellung: eigener Ersatzjet bzw. Subcharter.
 Zielwerte stehen in CLAUDE.md unter „Balance“.
*/
const puppeteer = require('puppeteer-core');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const MONTHS = +arg('monate', 6), URL = arg('url', 'http://localhost:8765/index.html');
const MODUS = arg('modus', 'realistisch'); // realistisch | spiel
const STRATS = [[false, .94], [false, 1], [true, .94], ['legacy-650', 1]];
const W = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  let bad = 0;
  for (const [two, agg] of STRATS) {
    await p.goto(URL); await W(300); await p.evaluate(() => localStorage.clear()); await p.reload(); await W(400);
    await p.evaluate(m => { const t = document.querySelector('#sTut'); if (t) t.checked = false; const b = document.querySelector('[data-m=' + (m === 'spiel' ? 'game' : 'real') + ']'); if (b) b.click(); }, MODUS);
    await p.click('#sGo'); await W(200);
    const r = await p.evaluate((two, agg, months) => {
      const J = window.__jet, S = J.S;
      document.querySelector('[data-a=speed][data-s="0"]').click();
      if (two) S.jets.push({ ...JSON.parse(JSON.stringify(S.jets[0])), id: 999, reg: 'D-CTST', f: two === true ? 'phenom-300' : two, v: two === true ? 1 : 0, year: two === true ? 2020 : 2013, legs: [], loc: S.home, home: S.home }); if (two && J.jetVal) S.jets[1].bv = J.jetVal(S.jets[1]); if (two && J.crewForJet) S.crew.push(...J.crewForJet(S.jets[1]));
      let overlap = 0;
      for (let h = 0; h < 24 * 30.5 * months; h++) {
        J.advance(1);
        if (h % 24 === 0 && J.mxAuto) for (const j of S.jets) { const st = J.mxState(j); if (st.aSoon) J.mxAuto(j, 'a'); if (st.cSoon) J.mxAuto(j, 'c'); }
        for (const r of S.reqs) {
          if (r.q) continue; let best = null;
          for (const j of S.jets) { const pl = J.plan(j, r); const m = (pl.mkt || r.mkt) * agg; if (pl.ok && pl.cost + pl.fix < m * .97 && (!best || m - pl.cost > best[2])) best = [j, pl, m - pl.cost]; }
          if (best) J.sendQuote(r, best[0], Math.round((best[1].mkt || r.mkt) * agg / 50) * 50);
        }
        // wie ein echter Spieler: fehlt Crew (Freelance im Vormonat), passenden Piloten vom Personalmarkt einstellen
        if (h % 24 === 12 && J.ACT) { const last = S.pl[S.pl.length - 1]; for (const j of S.jets) { const P = S.crew.filter(c => c.jet === j.id && c.role !== 'fa').length; if (P < 3 && last && last.free > 8000) { const c = S.pool.find(c => c.role !== 'fa' && (c.tr.includes(j.f) || J.trKind(c, j.f) === 'diff')); if (c) { J.ACT.hire({ c: c.id }); const m = S.crew.find(x => x.id === c.id); if (m) { m.jet = j.id; if (!m.tr.includes(j.f)) m.tr.push(j.f); } } } } }
        for (const j of S.jets) { const L = j.legs; for (let i = 1; i < L.length; i++) { if (L[i].dep < L[i - 1].arr - 1e-6) overlap++; if (L[i].from !== L[i - 1].to) overlap++; } }
      }
      const res = m => J.result(m);
      const rows = S.pl.map(m => ({ m: m.m, res: Math.round(res(m) / 1000), bh: Math.round(m.bh), won: m.won || 0 }));
      return { overlap, rows, avg: Math.round(rows.reduce((a, x) => a + x.res, 0) / Math.max(1, rows.length)), rivals: S.rivals.map(r => r.id + ':' + r.fleet.length) };
    }, two, agg, MONTHS);
    bad += r.overlap;
    console.log(`${two === true ? '2 Jets' : two ? '1 Jet + ' + two : '1 Jet '} · Preis ${Math.round(agg * 100)} % · Schnitt ${r.avg}k/Monat · ` + r.rows.map(x => `${x.m} ${x.res}k (${x.bh} h, ${x.won} Aufträge)`).join(' | ') + ` · Konkurrenz ${r.rivals.join(' ')}`);
    if (r.overlap) console.log('  FEHLER: ' + r.overlap + ' Überschneidungen im Umlauf');
  }
  console.log(errs.length ? 'JavaScript-Fehler: ' + errs.join(' / ') : 'Keine JavaScript-Fehler');
  await b.close();
  process.exit(errs.length || bad ? 1 : 0);
})();
