// Pul həmişə qəpiklə (tam ədəd) saxlanır ki, yuvarlaqlaşdırma itməsin.
export const money = (q) => (q % 100 === 0 ? String(q / 100) : (q / 100).toFixed(2).replace('.', ',')) + ' ₼';
export function parseMoney(s) {
  const m = String(s).replace(/\s/g, '').replace(',', '.');
  return /^\d+(\.\d{0,2})?$/.test(m) ? Math.round(parseFloat(m) * 100) : 0;
}
export function split(amt, who, people) {
  const ps = people.filter((p) => who.includes(p.id));
  const sum = ps.reduce((a, p) => a + p.share, 0), out = {};
  if (!sum) return out;
  let left = amt;
  ps.forEach((p) => { out[p.id] = Math.floor((amt * p.share) / sum); left -= out[p.id]; });
  for (let k = 0; left > 0; k++, left--) out[ps[k % ps.length].id] += 1;
  return out;
}
export function view(t) {
  const people = Object.entries(t.people || {}).map(([id, p]) => ({ id, name: p.name, share: p.share || 1, o: p.o || 0, out: !!p.out }))
    .sort((a, b) => a.o - b.o || (a.id < b.id ? -1 : 1));
  const items = Object.entries(t.items || {}).map(([id, x]) => ({ id, ...x })).sort((a, b) => b.at - a.at || (a.id < b.id ? 1 : -1));
  const need = new Set();
  items.forEach((x) => (x.k === 't' ? [x.from, x.to] : [x.by, ...(x.who || [])]).forEach((id) => need.add(id)));
  need.forEach((id) => { if (!people.some((p) => p.id === id)) people.push({ id, name: 'Çıxarılmış adam', share: 1, o: 9e15, out: true }); });
  return { ...t, people, items };
}
// off: admin bu xərci hesaba almayıb.
export const live = (x) => x.k === 'x' && !x.del && !x.off;
export function calc(v) {
  const zero = () => Object.fromEntries(v.people.map((p) => [p.id, 0]));
  const paid = zero(), owed = zero(), bal = zero(), exp = v.items.filter(live);
  const every = v.items.filter((x) => x.k === 't' && !x.del);
  // Kassaya qoyulan pul (dep) və kassirin dəyişməsi (mv) yalnız təsdiqdən sonra sayılır.
  const tr = every.filter((x) => (!x.dep && !x.mv) || x.ok);
  const dep = zero(), own = zero(), put = zero();
  let total = 0;
  exp.forEach((x) => {
    total += x.amt; paid[x.by] += x.amt; if (x.src !== 'k') own[x.by] += x.amt;
    const s = split(x.amt, x.who, v.people);
    for (const id in s) owed[id] += s[id];
  });
  v.people.forEach((p) => { bal[p.id] = paid[p.id] - owed[p.id]; });
  const spent = exp.filter((x) => x.src === 'k').reduce((a, x) => a + x.amt, 0);
  tr.forEach((x) => { if (x.dep) dep[x.from] += x.amt; });
  const got = v.people.reduce((a, p) => a + dep[p.id], 0), left = got - spent;
  const back = Math.min(Math.max(0, left), tr.filter((x) => x.ok && !x.dep && !x.mv && x.from === v.bank).reduce((a, x) => a + x.amt, 0));
  v.people.forEach((p) => { put[p.id] = dep[p.id] + own[p.id]; });
  if (left < 0 && v.bank in put) { put[v.bank] -= left; own[v.bank] -= left; }
  const all = { ...bal };
  tr.forEach((x) => { all[x.from] += x.amt; all[x.to] -= x.amt; if (x.ok) { bal[x.from] += x.amt; bal[x.to] -= x.amt; } });
  const side = (sg) => v.people.map((p) => ({ id: p.id, v: sg * all[p.id] })).filter((p) => p.v > 0).sort((a, b) => b.v - a.v || (a.id < b.id ? -1 : 1));
  const minus = side(-1), plus = side(1), debts = [];
  let i = 0, j = 0;
  while (i < minus.length && j < plus.length) {
    const m = Math.min(minus[i].v, plus[j].v);
    debts.push({ from: minus[i].id, to: plus[j].id, amt: m });
    minus[i].v -= m; plus[j].v -= m;
    if (!minus[i].v) i++;
    if (!plus[j].v) j++;
  }
  const pays = tr.filter((x) => !x.dep && !x.mv), moves = every.filter((x) => x.dep || x.mv);
  return { paid, owed, bal, debts, total, dep, own, put, waiting: pays.filter((x) => !x.ok), done: pays.filter((x) => x.ok),
    kassa: { got, spent, left, back, now: left - back, moves, wait: moves.filter((x) => !x.ok) } };
}
export function normPhone(s) {
  const raw = String(s).trim(), d = raw.replace(/\D/g, '');
  if (!/^[\d\s+()\-.]+$/.test(raw)) return '';
  if (/^994\d{9}$/.test(d)) return d;
  if (raw.startsWith('+') && d.length >= 9 && d.length <= 15 && !d.startsWith('994')) return d;
  if (raw.startsWith('00') && d.length >= 11 && d.length <= 17 && !d.startsWith('00994')) return d.slice(2);
  if (/^00994\d{9}$/.test(d)) return d.slice(2);
  if (/^0[1-9]\d{8}$/.test(d)) return '994' + d.slice(1);
  if (/^[1-9]\d{8}$/.test(d)) return '994' + d;
  return '';
}
export const showPhone = (p) => /^994\d{9}$/.test(p) ? '0' + p.slice(3, 5) + ' ' + p.slice(5, 8) + ' ' + p.slice(8, 10) + ' ' + p.slice(10) : '+' + p;
export const isPhone = (id) => /^\d+$/.test(id);
