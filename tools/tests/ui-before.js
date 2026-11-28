// Fejkat prisnät för UI-testerna och skärmbilderna (laddas före appen av ui-run.js). Inget riktigt nät: fetch() av data/prices/SEx/ÅÅÅÅ-MM.json
// svarar med genererade, deterministiska priser t.o.m. idag (och imorgon efter kl. 13). Allt annat → 404.
(() => {
  const BASE = { SE1: 3000, SE2: 3500, SE3: 8000, SE4: 11000 };
  const curve = (h) => 0.55 + 0.35 * Math.exp(-((h - 8) ** 2) / 3) + 0.6 * Math.exp(-((h - 18.5) ** 2) / 4) - 0.25 * Math.exp(-((h - 3) ** 2) / 4);
  const p2 = (n) => String(n).padStart(2, '0');
  function day(zone, y, m, d) {
    const t0 = new Date(y, m - 1, d).getTime(), t1 = new Date(y, m - 1, d + 1).getTime(), n = Math.round((t1 - t0) / 900000);
    const f = 0.7 + 0.6 * Math.abs(Math.sin(d * 1.7 + m));
    return Array.from({ length: n }, (_, i) => { const h = new Date(t0 + i * 900000).getHours() + (i % 4) / 4; return Math.round(BASE[zone] * f * curve(h) + ((i * 37 + d * 11) % 13) * 20); });
  }
  self.__fakeMonth = (zone, ym, until) => {
    const [y, m] = ym.split('-').map(Number), len = new Date(y, m, 0).getDate(), out = {};
    for (let d = 1; d <= len; d++) { const k = `${ym}-${p2(d)}`; if (k <= until) out[p2(d)] = day(zone, y, m, d); }
    return out;
  };
  self.__fetchLog = [];
  const real = self.fetch;
  self.fetch = async (url, opt) => {
    const m = /data\/prices\/(SE[1-4])\/(\d{4}-\d\d)\.json$/.exec(String(url));
    self.__fetchLog.push(String(url));
    if (!m) return real ? real(url, opt) : new Response('', { status: 404 });
    const now = new Date(), key = (dt) => `${dt.getFullYear()}-${p2(dt.getMonth() + 1)}-${p2(dt.getDate())}`;
    const tm = new Date(now); tm.setDate(tm.getDate() + 1);
    const until = now.getHours() >= 13 ? key(tm) : key(now);
    if (m[2] > until.slice(0, 7)) return new Response('', { status: 404 });
    return new Response(JSON.stringify(self.__fakeMonth(m[1], m[2], until)), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
})();
