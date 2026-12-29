import { money, parseMoney, split, view, calc, normPhone, showPhone, isPhone } from './calc.js';

const $ = document.getElementById('app'), T = document.getElementById('toast');
const S = { user: undefined, trips: null, meta: {}, mode: 'reg', a: { name: '', phone: '', pin: '' }, err: '', busy: false, newTrip: '', q: '', qName: '', found: undefined, form: null, install: null };
let store, stop = null, dirty = false, tt;
const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = (m) => { T.textContent = m; T.className = 'on'; clearTimeout(tt); tt = setTimeout(() => { T.className = ''; }, 3500); };
const MON = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avq', 'sen', 'okt', 'noy', 'dek'], z = (n) => String(n).padStart(2, '0');
const when = (ms) => { const d = new Date(ms); return d.getDate() + ' ' + MON[d.getMonth()] + ', ' + z(d.getHours()) + ':' + z(d.getMinutes()); };
const appUrl = () => location.origin + location.pathname;
const wa = (text, phone) => window.open('https://wa.me/' + (phone || '') + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
const word = (v) => (v > 0 ? money(v) + ' alır' : v < 0 ? money(-v) + ' verir' : 'Hesab bağlıdır');
const color = (v) => (v > 0 ? '#1746C7' : v < 0 ? '#A8430B' : '#55617A');
const BACK = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg>';
const LOGO = '<svg width="60" height="60" viewBox="0 0 64 64" aria-hidden="true"><path d="M30 34V6A28 28 0 0 0 2 34Z" fill="#fff"/><path d="M30 34H2a28 28 0 0 0 28 28Z" fill="#A9C0FF"/><path d="M30 34v28a28 28 0 0 0 28-28Z" fill="#fff"/><path d="M35 29V1a28 28 0 0 1 28 28Z" fill="#FFB36B"/></svg>';
const ERR = {
  'auth/email-already-in-use': 'Bu nömrə artıq qeydiyyatdadır. “Daxil ol” seçin.',
  'auth/invalid-credential': 'Nömrə və ya PIN səhvdir.', 'auth/wrong-password': 'Nömrə və ya PIN səhvdir.', 'auth/user-not-found': 'Nömrə və ya PIN səhvdir.',
  'auth/network-request-failed': 'İnternet yoxdur. Yenidən yoxlayın.', 'auth/too-many-requests': 'Çox cəhd oldu. Bir az sonra yoxlayın.',
  'auth/operation-not-allowed': 'Firebase-də Email/Password girişi açılmayıb.', 'auth/configuration-not-found': 'Firebase-də Authentication açılmayıb.',
  'permission-denied': 'Server icazə vermədi. Firebase qaydalarını yoxlayın.'
};
const say = (e) => ERR[e && e.code] || 'Alınmadı: ' + ((e && (e.code || e.message)) || 'naməlum səhv');
const write = (p) => p.catch((e) => { console.error(e); toast(say(e)); });

const route = () => { const [a, id, tab, x] = location.hash.replace(/^#\/?/, '').split('/'); return a === 't' && id ? { id, tab: tab || 'xercler', x } : { tab: 'list' }; };
const go = (hash, replace) => { S.err = ''; if (location.hash === hash) return render(); replace ? location.replace(hash) : (location.hash = hash); };
const cur = () => { const t = (S.trips || []).find((x) => x.id === route().id); return t && view(t); };
const nm = (v, id) => (v.people.find((p) => p.id === id) || {}).name || '?';
const heads = (v) => v.people.reduce((a, p) => a + p.share, 0);

function login() {
  const r = S.mode === 'reg';
  return `<div class="scr pad login"><div>${LOGO}<h1>Nemes</h1><p>Birlikdə xərcləyin, hesabı Nemes bölsün.</p></div>${note()}
<div class="seg"><button data-act="mode" data-v="reg" aria-pressed="${r}">Qeydiyyat</button><button data-act="mode" data-v="in" aria-pressed="${!r}">Daxil ol</button></div>
<form data-act="auth">${r ? `<label>Adınız<input id="i-name" data-in="a.name" value="${h(S.a.name)}" maxlength="40" autocomplete="name"></label>` : ''}
<label>Mobil nömrə<input id="i-phone" data-in="a.phone" type="tel" value="${h(S.a.phone)}" placeholder="050 000 00 00" autocomplete="tel"></label>
<label>${r ? '6 rəqəmli PIN seçin, yadda saxlayın' : 'PIN'}<input id="i-pin" data-in="a.pin" type="${r ? 'text' : 'password'}" inputmode="numeric" maxlength="6" value="${h(S.a.pin)}" autocomplete="${r ? 'off' : 'current-password'}"></label>
<p class="err" role="alert">${h(S.err)}</p><button class="btn or" ${S.busy ? 'disabled' : ''}>${S.busy ? 'Gözləyin…' : r ? 'Başla' : 'Daxil ol'}</button></form></div>`;
}
function note() {
  let o = '';
  if (store.local) o += '<div class="note">Sınaq rejimi: yazılanlar yalnız bu telefondadır.</div>';
  else if (S.user && S.meta.pending) o += '<div class="note">Göndərilməyib. Yazılanlar telefondadır, internet gələndə özü gedəcək.</div>';
  else if (S.user && !navigator.onLine) o += '<div class="note">İnternet yoxdur. Yazmağa davam edə bilərsiniz.</div>';
  const alone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (!alone && route().tab === 'list') {
    if (S.install) o += '<div class="note"><span>Nemes-i telefona qurun.</span><button class="btn sm" data-act="install">Qur</button></div>';
    else if (/iPhone|iPad/.test(navigator.userAgent)) o += '<div class="note">iPhone: əvvəlcə “Paylaş” düyməsi, sonra “Ana ekrana əlavə et”. Qeydiyyatı ikondan açıb edin.</div>';
  }
  return o;
}
function list() {
  const cards = (S.trips || []).map(view).sort((a, b) => b.created - a.created).map((v) => {
    const c = calc(v), b = c.bal[S.user.phone] || 0;
    return `<button class="card trip" data-act="open" data-v="${h(v.id)}"><span class="row"><span>${h(v.name)}</span><span>${money(c.total)}</span></span><span class="row m"><span>${heads(v)} nəfər</span><b style="font-size:15px;color:${color(b)}">${b > 0 ? 'Siz ' + money(b) + ' alırsınız' : b < 0 ? 'Siz ' + money(-b) + ' verirsiniz' : 'Hesab bağlıdır'}</b></span></button>`;
  }).join('');
  return `<div class="scr pad"><div class="bar"><h1 class="big">Səfərlərim</h1><button class="txt" data-act="logout">Çıxış</button></div><p class="m">${h(S.user.name)}, ${showPhone(S.user.phone)}</p>${note()}
<div class="grow">${S.trips === null ? '<p class="empty">Yüklənir…</p>' : cards || '<p class="empty">Hələ səfər yoxdur. Aşağıda adını yazıb yaradın.</p>'}</div>
<form data-act="create" style="display:flex;flex-direction:column;gap:10px"><label>Yeni səfərin adı<input id="i-trip" data-in="newTrip" value="${h(S.newTrip)}" maxlength="60" placeholder="Məsələn, Qəbələ"></label><button class="btn">Səfər yarat</button></form></div>`;
}
function tripScr(v, tab) {
  const c = calc(v), me = S.user.phone;
  let body;
  if (tab === 'hesab') {
    const max = Math.max(1, ...v.people.map((p) => Math.max(c.paid[p.id], c.owed[p.id])));
    const name = (id) => h(nm(v, id));
    body = `<div class="grow in"><h2>Kim kimə verir</h2>${!c.debts.length && !c.waiting.length ? '<div class="card"><b>Heç kimin borcu yoxdur.</b></div>' : ''}
${c.debts.map((d) => `<div class="card"><span class="col"><b>${name(d.from)} → ${name(d.to)}</b><span style="font-size:22px;font-weight:800">${money(d.amt)}</span></span><button class="btn sm" data-act="pay" data-f="${h(d.from)}" data-t="${h(d.to)}" data-m="${d.amt}">Pul verildi</button></div>`).join('')}
${c.waiting.map((x) => `<div class="card"><span class="col"><b>${name(x.from)} → ${name(x.to)}: ${money(x.amt)}</b><span class="m">${name(x.to)} təsdiqləməlidir</span></span><span style="display:flex;flex-shrink:0">${x.to === me || v.owner === me ? `<button class="btn sm" data-act="got" data-v="${h(x.id)}">${x.to === me ? 'Aldım' : 'Alıb'}</button>` : ''}${x.author === me ? `<button class="txt red" data-act="undo" data-v="${h(x.id)}">Ləğv et</button>` : ''}</span></div>`).join('')}
${c.done.map((x) => `<div class="card del"><span class="m">${name(x.from)} → ${name(x.to)}: ${money(x.amt)}, bağlandı</span>${x.author === me ? `<button class="txt" data-act="undo" data-v="${h(x.id)}">Geri al</button>` : ''}</div>`).join('')}
<h2 style="margin-top:12px">Kim nə qədər xərcləyib</h2><p class="m">Tünd xətt həmin adamın payını göstərir.</p>
${v.people.map((p) => `<div class="per"><div class="row"><span><b>${h(p.name)}</b> ${money(c.paid[p.id])}</span><b style="color:${color(c.bal[p.id])}">${word(c.bal[p.id])}</b></div><div class="pb" aria-hidden="true"><i style="width:${(c.paid[p.id] / max) * 100}%;background:${color(c.bal[p.id])}"></i><u style="left:calc(${(c.owed[p.id] / max) * 100}% - 3px)"></u></div></div>`).join('')}
<button class="btn" style="margin-top:14px" data-act="share">Hesabı WhatsApp-a göndər</button></div>`;
  } else {
    const ex = v.items.filter((x) => x.k === 'x');
    body = `<div class="grow in">${ex.length ? '' : '<p class="empty">Hələ xərc yoxdur. İlk xərci aşağıdakı düymə ilə yazın.</p>'}${ex.map((x) => `<button class="card ${x.del ? 'del' : ''}" data-act="edit" data-v="${h(x.id)}"><span class="col"><b>${h(x.what)}</b><span class="m">${h(nm(v, x.by))} · ${when(x.at)}${!x.del && x.who.length < v.people.length ? ' · ' + x.who.length + ' adama' : ''}${x.del ? ' · silinib' : x.ed ? ' · düzəldilib' : ''}</span></span><span class="amt">${money(x.amt)}</span></button>`).join('')}</div><div class="foot"><button class="btn or" data-act="new">+ Xərc yaz</button></div>`;
  }
  return `<div class="scr"><div class="top"><div class="bar"><button class="back" data-act="home" aria-label="Səfərlərə qayıt">${BACK}</button><h1>${h(v.name)}</h1><button class="pill" data-act="people">${heads(v)} nəfər +</button></div>
<div class="row" style="align-items:flex-end"><span><span class="m">Ümumi xərc</span><br><span class="tot">${money(c.total)}</span></span><span style="text-align:right"><span class="m">Sizin payınız</span><br><b style="font-size:22px">${money(c.owed[me] || 0)}</b></span></div>
<div class="seg"><button data-act="tab" data-v="xercler" aria-pressed="${tab !== 'hesab'}">Xərclər</button><button data-act="tab" data-v="hesab" aria-pressed="${tab === 'hesab'}">Hesab</button></div></div>${note() ? `<div style="padding:12px 20px 0">${note()}</div>` : ''}${body}</div>`;
}
function splitText(v) {
  const f = S.form, amt = parseMoney(f.amt), ps = v.people.filter((p) => f.who.includes(p.id)), n = ps.reduce((a, p) => a + p.share, 0);
  return !n ? 'Ən azı bir nəfər seçin.' : !amt ? n + ' paya bölünəcək.' : n + ' pay, bir pay təxminən ' + money(Math.round(amt / n));
}
function formScr(v) {
  const f = S.form, chip = (p, on, a) => `<button type="button" data-act="${a}" data-v="${h(p.id)}" aria-pressed="${on}">${a === 'who' && on ? '✓ ' : ''}${h(p.name)}</button>`;
  return `<form class="scr pad" data-act="save"><div class="bar"><button type="button" class="back" data-act="tab" data-v="xercler" aria-label="Geri">${BACK}</button><h1>${f.id ? 'Xərci düzəlt' : 'Yeni xərc'}</h1>${f.id ? '<button type="button" class="txt red" data-act="del">Sil</button>' : ''}</div>
<div class="grow" style="gap:18px"><label>Məbləğ, ₼<input class="sum" id="i-amt" data-in="form.amt" inputmode="decimal" value="${h(f.amt)}" placeholder="0" autocomplete="off"></label>
<label>Nəyə xərcləndi<input id="i-what" data-in="form.what" value="${h(f.what)}" maxlength="80" placeholder="Məsələn, yanacaq" autocomplete="off"></label>
<div><p class="lab" style="margin-bottom:8px">Pulu kim verdi</p><div class="chips">${v.people.map((p) => chip(p, f.by === p.id, 'by')).join('')}</div></div>
<div><p class="lab" style="margin-bottom:8px">Kimlərə bölünür</p><div class="chips">${v.people.map((p) => chip(p, f.who.includes(p.id), 'who')).join('')}</div><p class="m" id="split" style="margin-top:8px">${splitText(v)}</p></div></div>
<p class="err" role="alert">${h(S.err)}</p><button class="btn or">Yadda saxla</button></form>`;
}
function findBox(v) {
  const q = S.q.trim(), ph = normPhone(q);
  if (!q) return '<p class="m">Dostunuz qeydiyyatdan keçibsə, nömrəsi ilə tapılacaq. Telefonu olmayanın adını yazın.</p>';
  if (ph) {
    if (v.people.some((p) => p.id === ph)) return '<p class="m">Bu adam artıq siyahıdadır.</p>';
    if (S.found === undefined) return '<p class="m">Axtarılır…</p>';
    if (S.found) return `<button class="btn" data-act="add">${h(S.found)} tapıldı, əlavə et</button>`;
    return `<p class="m">Bu nömrə hələ Nemes-də yoxdur. Adını yazıb dəvət edin.</p><label>Adı<input id="i-qn" data-in="qName" value="${h(S.qName)}" maxlength="40"></label><button class="btn" data-act="add">Əlavə et və WhatsApp-da dəvət et</button>`;
  }
  if (/^[\d\s+()\-.]+$/.test(q)) return '<p class="m">Nömrəni tam yazın.</p>';
  if (v.people.some((p) => p.name.toLowerCase() === q.toLowerCase())) return '<p class="m">Bu ad artıq siyahıdadır.</p>';
  return `<button class="btn" data-act="add">“${h(q)}” adını əlavə et</button>`;
}
function peopleScr(v) {
  const used = new Set(); v.items.forEach((x) => (x.k === 't' ? [x.from, x.to] : [x.by, ...x.who]).forEach((i) => used.add(i)));
  const own = v.owner === S.user.phone;
  return `<div class="scr pad"><div class="bar"><button class="back" data-act="tab" data-v="xercler" aria-label="Geri">${BACK}</button><h1>Kimlər gedir</h1>${own ? '<button class="txt red" data-act="deltrip">Səfəri sil</button>' : ''}</div>
<label>Nömrə və ya ad yazın<input id="i-q" data-in="q" value="${h(S.q)}" maxlength="40" placeholder="055 000 00 00" autocomplete="off"></label><div id="find" style="display:flex;flex-direction:column;gap:10px">${findBox(v)}</div>
<div class="grow" style="gap:8px">${v.people.filter((p) => v.people && p.o < 9e15).map((p) => `<div class="card" style="padding:8px 8px 8px 16px"><span class="col"><b>${h(p.name)}</b>${isPhone(p.id) ? `<span class="m">${showPhone(p.id)}</span>` : ''}${own && p.id !== S.user.phone && !used.has(p.id) ? `<button class="txt red" style="padding:0;text-align:left" data-act="drop" data-v="${h(p.id)}">Çıxar</button>` : ''}</span><span class="step"><button data-act="less" data-v="${h(p.id)}" aria-label="${h(p.name)}: payı azalt">−</button><span>${p.share} pay</span><button data-act="more" data-v="${h(p.id)}" aria-label="${h(p.name)}: payı artır">+</button></span></div>`).join('')}
<p class="m">3 nəfərlik ailə gəlirsə, bir adam yazıb 3 pay seçin. Pay dəyişəndə səfərin bütün xərcləri yenidən hesablanır.</p></div><button class="btn" data-act="tab" data-v="xercler">Hazırdır</button></div>`;
}
function render() {
  dirty = false;
  const a = document.activeElement, keep = a && a.id && $.contains(a) ? [a.id, a.selectionStart, a.selectionEnd] : null;
  const sc = $.querySelector('.grow')?.scrollTop, r = route(), key = r.id + r.tab;
  let out;
  if (S.user === undefined) return;
  if (!S.user) out = login();
  else if (r.tab === 'list') out = list();
  else if (S.trips === null) out = '<p class="wait">Yüklənir…</p>';
  else {
    const v = cur();
    if (!v) { out = '<div class="scr pad"><p class="empty">Bu səfər tapılmadı və ya silinib.</p><button class="btn" data-act="home">Səfərlərim</button></div>'; }
    else if (r.tab === 'xerc') {
      if (!S.form || S.form.key !== (r.x || 'yeni')) openForm(v, r.x);
      out = S.form ? formScr(v) : tripScr(v, 'xercler');
    } else { S.form = null; out = r.tab === 'adamlar' ? peopleScr(v) : tripScr(v, r.tab); }
  }
  $.innerHTML = out;
  if (render.key === key && sc) { const g = $.querySelector('.grow'); if (g) g.scrollTop = sc; }
  render.key = key;
  if (keep) { const e = document.getElementById(keep[0]); if (e) { e.focus({ preventScroll: true }); try { e.setSelectionRange(keep[1], keep[2]); } catch {} } }
}
// Kimsə yazarkən başqasının xərci gəlsə, klaviatura bağlanmasın.
const soft = () => { if (document.activeElement?.tagName === 'INPUT') dirty = true; else render(); };
document.addEventListener('focusout', () => setTimeout(() => { if (dirty && document.activeElement?.tagName !== 'INPUT') render(); }, 350));

function openForm(v, id) {
  const me = S.user.phone;
  if (!id || id === 'yeni') { S.form = { key: 'yeni', id: null, amt: '', what: '', by: me, who: v.people.filter((p) => p.o < 9e15).map((p) => p.id) }; return; }
  const x = v.items.find((i) => i.id === id);
  S.form = x && !x.del && x.author === me ? { key: id, id, amt: String(x.amt / 100).replace('.', ','), what: x.what, by: x.by, who: [...x.who] } : null;
}
let lookN = 0, lookT;
function look() {
  const ph = normPhone(S.q); S.found = undefined; clearTimeout(lookT); const n = ++lookN;
  if (!ph) return;
  lookT = setTimeout(async () => {
    let r = null; try { r = await store.lookup(ph); } catch {}
    if (n === lookN) { S.found = r; const b = document.getElementById('find'), v = cur(); if (b && v) b.innerHTML = findBox(v); }
  }, 350);
}
const strip = ({ id, ...x }) => x;
const act = {
  mode: (d) => { S.mode = d.v; S.err = ''; render(); },
  async auth() {
    if (S.busy) return;
    const name = S.a.name.trim(), ph = normPhone(S.a.phone), reg = S.mode === 'reg';
    S.err = reg && !name ? 'Adınızı yazın.' : !ph ? 'Nömrəni tam yazın, məsələn 050 123 45 67.' : !/^\d{6}$/.test(S.a.pin) ? 'PIN 6 rəqəm olmalıdır.' : '';
    if (S.err) return render();
    S.busy = true; render();
    try { reg ? await store.register(name, ph, S.a.pin) : await store.login(ph, S.a.pin); S.a.pin = ''; } catch (e) { console.error(e); S.err = say(e); }
    S.busy = false; render();
  },
  async logout() { if (S.meta.pending && !confirm('Göndərilməmiş xərclər var. Yenə də çıxılsın?')) return; if (!S.meta.pending && !confirm('Hesabdan çıxılsın?')) return; await store.logout(); location.replace('#/'); },
  async install() { const p = S.install; S.install = null; await p.prompt(); render(); },
  open: (d) => go('#/t/' + d.v), home: () => go('#/'),
  tab: (d) => go('#/t/' + route().id + '/' + d.v, true), people: () => { S.q = ''; go('#/t/' + route().id + '/adamlar'); },
  create() {
    const name = S.newTrip.trim(); if (!name) return toast('Səfərin adını yazın.');
    const id = store.newId(), me = S.user.phone, at = Date.now();
    write(store.createTrip(id, { name, owner: me, created: at, phones: [me], people: { [me]: { name: S.user.name, share: 1, o: at } }, items: {}, last: '' }));
    S.newTrip = ''; S.q = ''; go('#/t/' + id + '/adamlar');
  },
  new: () => { S.form = null; go('#/t/' + route().id + '/xerc/yeni'); },
  edit(d) {
    const v = cur(), x = v.items.find((i) => i.id === d.v); if (x.del) return toast('Bu xərc silinib.');
    if (x.author !== S.user.phone) return toast('Bu xərci yalnız yazan adam düzəldə bilər: ' + nm(v, x.author) + '.');
    S.form = null; go('#/t/' + v.id + '/xerc/' + d.v);
  },
  by: (d) => { S.form.by = d.v; render(); },
  who: (d) => { const w = S.form.who; S.form.who = w.includes(d.v) ? w.filter((x) => x !== d.v) : [...w, d.v]; render(); },
  save() {
    const v = cur(), f = S.form, amt = parseMoney(f.amt);
    S.err = !amt ? 'Məbləği düzgün yazın, məsələn 25 və ya 25,50.' : amt > 1e8 ? 'Məbləğ çox böyükdür.' : !f.who.length ? 'Ən azı bir nəfər seçin.' : '';
    if (S.err) return render();
    const old = f.id && v.items.find((i) => i.id === f.id);
    const x = { k: 'x', what: f.what.trim() || 'Xərc', amt, by: f.by, who: f.who, at: old ? old.at : Date.now(), author: S.user.phone };
    if (old) x.ed = Date.now();
    write(store.setItem(v.id, f.id || store.newId(), x)); go('#/t/' + v.id, true); toast('Yazıldı.');
  },
  del() { if (!confirm('Bu xərc silinsin?')) return; const v = cur(), x = v.items.find((i) => i.id === S.form.id); write(store.setItem(v.id, x.id, { ...strip(x), del: true })); go('#/t/' + v.id, true); },
  pay(d) {
    const v = cur(), me = S.user.phone, ok = d.t === me || !isPhone(d.t);
    write(store.setItem(v.id, store.newId(), { k: 't', from: d.f, to: d.t, amt: +d.m, ok, at: Date.now(), author: me }));
    toast(ok ? 'Borc bağlandı.' : nm(v, d.t) + ' təsdiqləyəndə bağlanacaq.');
  },
  got(d) { const v = cur(), x = v.items.find((i) => i.id === d.v); write(store.setItem(v.id, x.id, { ...strip(x), ok: true })); },
  undo(d) { const v = cur(), x = v.items.find((i) => i.id === d.v); write(store.setItem(v.id, x.id, { ...strip(x), del: true })); },
  add() {
    const v = cur(), ph = normPhone(S.q), at = Date.now(), nw = ph && !S.found, name = (ph ? S.found || S.qName : S.q).trim();
    if (!name) return toast('Adını yazın.');
    write(store.setPerson(v.id, ph || 'n' + store.newId(), { name: name.slice(0, 40), share: 1, o: at }, ph));
    if (nw) wa('Salam! “' + v.name + '” səfərinin xərclərini Nemes-də yazırıq. Bu nömrə ilə qeydiyyatdan keç: ' + appUrl(), ph);
    S.q = ''; S.qName = ''; S.found = undefined; if (document.activeElement) document.activeElement.blur(); render();
  },
  step(d, k) { const v = cur(), p = v.people.find((x) => x.id === d.v), share = Math.max(1, Math.min(9, p.share + k)); if (share !== p.share) write(store.setPerson(v.id, p.id, { name: p.name, share, o: p.o })); },
  less: (d) => act.step(d, -1), more: (d) => act.step(d, 1),
  drop: (d) => { const v = cur(); if (confirm(nm(v, d.v) + ' səfərdən çıxarılsın?')) write(store.dropPerson(v.id, d.v)); },
  deltrip() { const v = cur(); if (!confirm('“' + v.name + '” səfəri bütün xərcləri ilə HAMI üçün silinsin? Geri qaytarmaq olmur.')) return; go('#/', true); write(store.deleteTrip(v.id)); },
  share() {
    const v = cur(), c = calc(v);
    wa([v.name + ': ' + money(c.total), ...v.people.map((p) => p.name + ' ' + money(c.paid[p.id]) + ' xərcləyib'), '', ...(c.debts.length || c.waiting.length ? [...c.debts, ...c.waiting].map((d) => nm(v, d.from) + ' → ' + nm(v, d.to) + ': ' + money(d.amt)) : ['Heç kimin borcu yoxdur.'])].join('\n'));
  }
};
const run = (e, el) => { e.preventDefault(); act[el.dataset.act](el.dataset); };
$.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el && el.tagName !== 'FORM') run(e, el); });
$.addEventListener('submit', (e) => run(e, e.target));
$.addEventListener('input', (e) => {
  const p = e.target.dataset.in; if (!p) return; const [a, b] = p.split('.');
  b ? (S[a][b] = e.target.value) : (S[a] = e.target.value);
  if (p === 'q') { look(); document.getElementById('find').innerHTML = findBox(cur()); }
  if (p === 'form.amt') document.getElementById('split').textContent = splitText(cur());
});
addEventListener('hashchange', () => { S.err = ''; render(); });
addEventListener('online', soft); addEventListener('offline', soft);
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.install = e; soft(); });

(async () => {
  try { store = await import(window.NEMES_CONFIG ? './store-firebase.js' : './store-local.js'); }
  catch (e) { console.error(e); $.innerHTML = '<p class="wait">Açılmadı. İnterneti yoxlayıb yenidən açın.</p>'; return; }
  store.auth((u) => {
    const same = S.user && u && S.user.phone === u.phone; S.user = u;
    if (same) return soft();
    if (stop) { stop(); stop = null; }
    S.trips = null; S.meta = {};
    if (u) stop = store.watch((t, m) => {
      S.trips = !t.length && m.cached && navigator.onLine ? S.trips : t; S.meta = m; soft();
    }, (e) => { console.error(e); S.trips = S.trips || []; toast(say(e)); render(); });
    render();
    setTimeout(() => { if (S.user && S.trips === null) { S.trips = []; soft(); } }, 10000);
  });
})();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
