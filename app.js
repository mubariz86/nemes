import { avatar, shrink, toData, COUNT } from './icons.js';
import { money, parseMoney, split, view as rawView, calc, normPhone, showPhone, isPhone } from './calc.js';

const $ = document.getElementById('app'), T = document.getElementById('toast');
const S = { user: undefined, trips: null, meta: {}, mode: 'reg', a: { name: '', phone: '', pin: '' }, err: '', busy: false, newTrip: '', q: '', qName: '', found: undefined, form: null, install: null, pf: null, ph: null, up: '', show: {}, note: '', chk: '' };
let store, stop = null, dirty = false, tt;
const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = (m) => { T.textContent = m; T.className = 'on'; clearTimeout(tt); tt = setTimeout(() => { T.className = ''; }, 3500); };
const MON = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avq', 'sen', 'okt', 'noy', 'dek'], z = (n) => String(n).padStart(2, '0');
const when = (ms) => { const d = new Date(ms); return d.getDate() + ' ' + MON[d.getMonth()] + ', ' + z(d.getHours()) + ':' + z(d.getMinutes()); };
const appUrl = () => location.origin + location.pathname;
const wa = (text, phone) => window.open('https://wa.me/' + (phone || '') + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
const word = (v) => (v > 0 ? money(v) + ' alacaq' : v < 0 ? money(-v) + ' ödəyəcək' : 'Hesab bağlıdır');
const color = (v) => (v > 0 ? '#1746C7' : v < 0 ? '#A8430B' : '#55617A');
const BACK = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg>';
const LOGO = '<svg width="60" height="60" viewBox="0 0 64 64" aria-hidden="true"><path d="M30 34V6A28 28 0 0 0 2 34Z" fill="#fff"/><path d="M30 34H2a28 28 0 0 0 28 28Z" fill="#A9C0FF"/><path d="M30 34v28a28 28 0 0 0 28-28Z" fill="#fff"/><path d="M35 29V1a28 28 0 0 1 28 28Z" fill="#FFB36B"/></svg>';
const ERR = {
  'auth/email-already-in-use': 'Bu nömrə artıq qeydiyyatdadır. “Daxil ol” seçin.',
  'auth/invalid-credential': 'Nömrə və ya şifrə səhvdir.', 'auth/wrong-password': 'Nömrə və ya şifrə səhvdir.', 'auth/user-not-found': 'Nömrə və ya şifrə səhvdir.',
  'auth/network-request-failed': 'İnternet yoxdur. Yenidən yoxlayın.', 'auth/too-many-requests': 'Çox cəhd oldu. Bir az sonra yoxlayın.',
  'auth/operation-not-allowed': 'Firebase-də Email/Password girişi açılmayıb.', 'auth/configuration-not-found': 'Firebase-də Authentication açılmayıb.',
  'permission-denied': 'Server icazə vermədi. Firebase qaydalarını yoxlayın.'
};
const say = (e) => ERR[e && e.code] || 'Alınmadı: ' + ((e && (e.code || e.message)) || 'naməlum səhv');
const write = (p) => p.catch((e) => { console.error(e); toast(say(e)); });

const route = () => { const [a, id, tab, x] = location.hash.replace(/^#\/?/, '').split('/'); return a === 'profil' ? { tab: 'profil' } : a === 't' && id ? { id, tab: tab || 'xercler', x } : { tab: 'list' }; };
const go = (hash, replace) => { S.err = ''; if (location.hash === hash) return render(); replace ? location.replace(hash) : (location.hash = hash); };
const cur = () => { const t = (S.trips || []).find((x) => x.id === route().id); return t && view(t); };
// Ad və profil şəkli hər adamın öz profilindən gəlir. Hər açılışda bir dəfə soruşulur.
let P = {}; const asked = new Set();
try { P = JSON.parse(localStorage.getItem('nemes-profiles')) || {}; } catch {}
function profile(id) {
  if (S.user && id === S.user.phone) return S.user;
  if (isPhone(id) && !asked.has(id)) {
    asked.add(id);
    store.getProfile(id).then((r) => { if (!r) return; P[id] = r; try { localStorage.setItem('nemes-profiles', JSON.stringify(P)); } catch {} soft(); }).catch(() => asked.delete(id));
  }
  return P[id];
}
const view = (t) => { const v = rawView(t); v.people.forEach((p) => { const r = profile(p.id); if (r) { p.name = r.name || p.name; p.pic = r.pic; p.reg = true; } p.raw = p.name; });
  // Eyni adlılar qarışmasın: Mubariz (22). Bazaya həmişə əsl ad (raw) yazılır.
  v.people.forEach((p) => {
    const tw = v.people.filter((x) => x !== p && x.raw.toLowerCase() === p.raw.toLowerCase());
    if (tw.length && isPhone(p.id)) p.name = p.raw + ' (' + p.id.slice(tw.some((x) => x.id.slice(-2) === p.id.slice(-2)) ? -4 : -2) + ')';
  });
  return v; };
const nm = (v, id) => (v.people.find((p) => p.id === id) || {}).name || '?';
const heads = (v) => v.people.filter((p) => !p.out).reduce((a, p) => a + p.share, 0);

const EYE = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="cut" d="M4 4l16 16"/></svg>';
const pinField = (id, path, val, text, auto) => `<div class="pin"><label for="${id}">${text}</label><div><input id="${id}" data-in="${path}" type="${S.show[id] ? 'text' : 'password'}" inputmode="numeric" maxlength="6" value="${h(val)}" autocomplete="${auto}"><button type="button" data-act="eye" data-v="${id}" aria-pressed="${!!S.show[id]}" aria-label="Şifrəni göstər">${EYE}</button></div></div>`;
function login() {
  const r = S.mode === 'reg';
  return `<div class="scr pad login"><div>${LOGO}<h1>Nemes</h1><p>Birlikdə xərcləyin, hesabı Nemes bölsün.</p></div>${note()}
<div class="seg"><button data-act="mode" data-v="reg" aria-pressed="${r}">Qeydiyyat</button><button data-act="mode" data-v="in" aria-pressed="${!r}">Daxil ol</button></div>
<form data-act="auth">${r ? `<label>Adınız<input id="i-name" data-in="a.name" value="${h(S.a.name)}" maxlength="40" autocomplete="name"></label>` : ''}
<label>Mobil nömrə<input id="i-phone" data-in="a.phone" type="tel" value="${h(S.a.phone)}" placeholder="050 000 00 00" autocomplete="tel"></label>
${pinField('i-pin', 'a.pin', S.a.pin, r ? '4 rəqəmli şifrə seçin, yadda saxlayın' : 'Şifrə', r ? 'off' : 'current-password')}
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
  const cards = (S.trips || []).map(view).sort((a, b) => !!a.closed - !!b.closed || b.created - a.created).map((v) => {
    const c = calc(v), b = c.bal[S.user.phone] || 0;
    return `<button class="card trip" data-act="open" data-v="${h(v.id)}"><span class="row"><span>${h(v.name)}${v.closed ? '<span class="tag">bağlanıb</span>' : ''}</span><span>${money(c.total)}</span></span><span class="row m"><span>${heads(v)} nəfər</span><b style="font-size:15px;color:${color(b)}">${b > 0 ? 'Siz ' + money(b) + ' alacaqsınız' : b < 0 ? 'Siz ' + money(-b) + ' ödəyəcəksiniz' : 'Hesab bağlıdır'}</b></span></button>`;
  }).join('');
  return `<div class="scr pad"><div class="bar"><h1 class="big">Səfərlərim</h1><button class="me" data-act="profil" aria-label="Profilim">${avatar(S.user.pic, S.user.name, 44)}<span>${h(S.user.name)}</span></button></div>${note()}
<div class="grow">${S.trips === null ? '<p class="empty">Yüklənir…</p>' : cards || '<p class="empty">Hələ səfər yoxdur. Aşağıda adını yazıb yaradın.</p>'}</div>
<form data-act="create" style="display:flex;flex-direction:column;gap:10px"><label>Yeni səfərin adı<input id="i-trip" data-in="newTrip" value="${h(S.newTrip)}" maxlength="60" placeholder="Məsələn, Qəbələ"></label><button class="btn">Səfər yarat</button></form></div>`;
}
function tripScr(v, tab) {
  const c = calc(v), me = S.user.phone;
  let body;
  if (tab === 'qalereya') body = gallery(v);
  else if (tab === 'hesab') {
    const max = Math.max(1, ...v.people.map((p) => Math.max(c.paid[p.id], c.owed[p.id])));
    const name = (id) => h(nm(v, id));
    body = `<div class="grow in"><h2>Kim kimə ödəyəcək</h2>${!c.debts.length && !c.waiting.length ? '<div class="card"><b>Heç kimin borcu yoxdur.</b></div>' : ''}
${c.debts.map((d) => `<div class="card"><span class="col"><b>${name(d.from)} → ${name(d.to)}</b><span style="font-size:22px;font-weight:800">${money(d.amt)}</span></span><button class="btn sm" data-act="pay" data-f="${h(d.from)}" data-t="${h(d.to)}" data-m="${d.amt}">Ödənildi</button></div>`).join('')}
${c.waiting.map((x) => `<div class="card"><span class="col"><b>${name(x.from)} → ${name(x.to)}: ${money(x.amt)}</b><span class="m">${name(x.to)} təsdiqləməlidir</span></span><span style="display:flex;flex-shrink:0">${x.to === me || v.owner === me ? `<button class="btn sm" data-act="got" data-v="${h(x.id)}">${x.to === me ? 'Aldım' : 'Alıb'}</button>` : ''}${x.author === me ? `<button class="txt red" data-act="undo" data-v="${h(x.id)}">Ləğv et</button>` : ''}</span></div>`).join('')}
${c.done.map((x) => `<div class="card del"><span class="m">${name(x.from)} → ${name(x.to)}: ${money(x.amt)}, bağlandı</span>${x.author === me ? `<button class="txt" data-act="undo" data-v="${h(x.id)}">Geri al</button>` : ''}</div>`).join('')}
<h2 style="margin-top:12px">Kim nə qədər xərcləyib</h2><p class="m">Tünd xətt həmin adamın payını göstərir.</p>
${v.people.map((p) => `<div class="per"><div class="row"><span><b>${h(p.name)}</b> ${money(c.paid[p.id])}</span><b style="color:${color(c.bal[p.id])}">${word(c.bal[p.id])}</b></div><div class="pb" aria-hidden="true"><i style="width:${(c.paid[p.id] / max) * 100}%;background:${color(c.bal[p.id])}"></i><u style="left:calc(${(c.owed[p.id] / max) * 100}% - 3px)"></u></div></div>`).join('')}
<button class="btn or" style="margin-top:14px" data-act="yekun">Səfərin yekunu</button><button class="btn" data-act="share">Hesabı WhatsApp-a göndər</button></div>`;
  } else {
    const ex = v.items.filter((x) => x.k === 'x');
    body = `<div class="grow in">${ex.length ? '' : '<p class="empty">Hələ xərc yoxdur. İlk xərci aşağıdakı düymə ilə yazın.</p>'}${ex.map((x) => `<button class="card ${x.del ? 'del' : ''}" data-act="edit" data-v="${h(x.id)}"><span class="who">${avatar((v.people.find((p) => p.id === x.by) || {}).pic, nm(v, x.by), 38)}<span class="col"><b>${h(x.what)}</b><span class="m">${h(nm(v, x.by))} · ${when(x.at)}${!x.del && x.who.length < v.people.filter((p) => !p.out).length ? ' · ' + x.who.length + ' adama' : ''}${x.del ? ' · silinib' : x.ed ? ' · düzəldilib' : ''}</span>${x.chk || notesOf(v, x.id).length ? `<span class="m" style="color:var(--blue);font-weight:600">${[x.chk ? 'çek var' : '', notesOf(v, x.id).length ? notesOf(v, x.id).length + ' şərh' : ''].filter(Boolean).join(' · ')}</span>` : ''}</span></span><span class="amt">${money(x.amt)}</span></button>`).join('')}</div><div class="foot">${v.closed ? '<p class="note">Səfər bağlanıb. Yeni xərc yazmaq olmur, ödənişləri qeyd etmək olar.</p>' : '<button class="btn or" data-act="new">+ Xərc yaz</button>'}</div>`;
  }
  return `<div class="scr"><div class="top"><div class="bar"><button class="back" data-act="home" aria-label="Səfərlərə qayıt">${BACK}</button><div class="ttl"><h1>${h(v.name)}</h1><span class="m">Admin: ${h((v.people.find((p) => p.id === v.owner) || {}).raw)}, ${showPhone(v.owner)}</span></div><button class="pill" data-act="people">${heads(v)} nəfər</button></div>
<div class="row" style="align-items:flex-end"><span><span class="m">Ümumi xərc</span><br><span class="tot">${money(c.total)}</span></span><span style="text-align:right"><span class="m">Sizin payınız</span><br><b style="font-size:22px">${money(c.owed[me] || 0)}</b></span></div>
<div class="seg s3"><button data-act="tab" data-v="xercler" aria-pressed="${tab !== 'hesab' && tab !== 'qalereya'}">Xərclər</button><button data-act="tab" data-v="hesab" aria-pressed="${tab === 'hesab'}">Hesab</button><button data-act="tab" data-v="qalereya" aria-pressed="${tab === 'qalereya'}">Qalereya</button></div></div>${note() ? `<div style="padding:12px 20px 0">${note()}</div>` : ''}${body}</div>`;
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
<div><p class="lab" style="margin-bottom:8px">Növü</p><div class="chips cats">${CATS.map((c) => `<button type="button" data-act="cat" data-v="${c[0]}" aria-pressed="${f.cat === c[0]}">${c[1]}</button>`).join('')}</div></div>
<div><p class="lab" style="margin-bottom:8px">Kim ödəyib</p><div class="chips">${v.people.filter((p) => !p.out || f.by === p.id).map((p) => chip(p, f.by === p.id, 'by')).join('')}</div></div>
<div><p class="lab" style="margin-bottom:8px">Kimlərə bölünür</p><div class="chips">${v.people.filter((p) => !p.out || f.who.includes(p.id)).map((p) => chip(p, f.who.includes(p.id), 'who')).join('')}</div><p class="m" id="split" style="margin-top:8px">${splitText(v)}</p></div>
<div>${f.blob || f.chk ? `<div class="card" style="border:1px solid var(--line)"><span class="who">${f.blob ? `<img src="${f.blob.u}" alt="" style="width:48px;height:48px;object-fit:cover;border-radius:8px">` : ''}<b>Çek əlavə olunub</b></span><button type="button" class="txt red" data-act="nochk">Çıxar</button></div>` : `<label class="file plain">+ Çek şəkli (istəyə görə)<input type="file" id="i-chk" accept="image/*" data-file="chk"></label>`}</div></div>
<p class="err" role="alert">${h(S.err)}</p><button class="btn or">Yadda saxla</button></form>`;
}
function findBox(v) {
  const q = S.q.trim(), ph = normPhone(q);
  if (!q) return '<p class="m">Dostunuz qeydiyyatdan keçibsə, nömrəsi ilə tapılacaq. Telefonu olmayanın adını yazın.</p>';
  if (ph) {
    if (v.people.some((p) => p.id === ph && !p.out)) return '<p class="m">Bu adam artıq siyahıdadır.</p>';
    if (S.found === undefined) return '<p class="m">Axtarılır…</p>';
    if (S.found) return `<button class="btn" data-act="add">${h(S.found)} tapıldı, əlavə et</button>`;
    return `<p class="m">Bu nömrə hələ Nemes-də yoxdur. Adını yazıb dəvət edin.</p><label>Adı<input id="i-qn" data-in="qName" value="${h(S.qName)}" maxlength="40"></label><button class="btn" data-act="add">Əlavə et və WhatsApp-da dəvət et</button>`;
  }
  if (/^[\d\s+()\-.]+$/.test(q)) return '<p class="m">Nömrəni tam yazın.</p>';
  if (v.people.some((p) => !p.out && p.raw.toLowerCase() === q.toLowerCase())) return '<p class="m">Bu ad artıq siyahıdadır.</p>';
  return `<button class="btn" data-act="add">“${h(q)}” adını əlavə et</button>`;
}
const usedIds = (v) => { const u = new Set(); v.items.forEach((x) => (x.k === 't' ? [x.from, x.to] : [x.by, ...x.who]).forEach((i) => u.add(i))); return u; };
function peopleScr(v) {
  const me = S.user.phone, own = v.owner === me, on = v.people.filter((p) => !p.out), off = v.people.filter((p) => p.out && p.o < 9e15);
  return `<div class="scr pad"><div class="bar"><button class="back" data-act="tab" data-v="xercler" aria-label="Geri">${BACK}</button><h1>Qrup</h1>${own ? '<button class="txt" data-act="rename">Adını dəyiş</button>' : ''}</div>
${own ? `<label>Adam əlavə et: nömrə və ya ad<input id="i-q" data-in="q" value="${h(S.q)}" maxlength="40" placeholder="055 000 00 00" autocomplete="off"></label><div id="find" style="display:flex;flex-direction:column;gap:10px">${findBox(v)}</div>` : `<p class="m">Qrupun admini: ${h(nm(v, v.owner))}, ${showPhone(v.owner)}. Adam əlavə etmək, çıxarmaq və qrupu silmək ona aiddir.</p>`}
<div class="grow" style="gap:8px">${on.map((p) => `<div class="card gcard" style="padding:10px 8px 6px 12px;align-items:flex-start"><span class="who" style="align-items:flex-start">${avatar(p.pic, p.name, 44)}<span class="col"><span><b>${h(p.name)}</b>${p.id === v.owner ? '<span class="tag">admin</span>' : ''}</span>${isPhone(p.id) ? `<span class="m">${showPhone(p.id)}${p.reg ? '' : ' · hələ qoşulmayıb'}</span>` : ''}</span></span>${own ? `<span class="step"><button data-act="less" data-v="${h(p.id)}" aria-label="${h(p.name)}: payı azalt">−</button><span>${p.share} pay</span><button data-act="more" data-v="${h(p.id)}" aria-label="${h(p.name)}: payı artır">+</button></span>` : `<span class="m" style="padding:10px 8px 0 0;white-space:nowrap">${p.share} pay</span>`}${own && p.id !== me ? `<span class="acts"><button class="txt red" data-act="drop" data-v="${h(p.id)}">Çıxar</button>${isPhone(p.id) && p.reg ? `<button class="txt" data-act="boss" data-v="${h(p.id)}">Admin et</button>` : ''}</span>` : ''}</div>`).join('')}
${off.length ? `<p class="m">Qrupdan çıxıb, köhnə xərcləri hesabda qalır: ${off.map((p) => h(p.name)).join(', ')}</p>` : ''}
${own ? `<p class="m">3 nəfərlik ailə gəlirsə, bir adam yazıb 3 pay seçin. Pay dəyişəndə səfərin bütün xərcləri yenidən hesablanır.</p><button class="btn" data-act="close">${v.closed ? 'Səfəri yenidən aç' : 'Səfəri bağla'}</button><p class="m">${v.closed ? 'Açılsa, yenidən xərc yazmaq olacaq.' : 'Səfər bitəndə bağlayın: yeni xərc yazılmayacaq, ödənişlər qalacaq.'}</p><button class="btn danger" data-act="deltrip">Qrupu sil</button>` : '<button class="txt red" data-act="leave">Qrupdan çıx</button>'}</div><button class="btn" data-act="tab" data-v="xercler">Hazırdır</button></div>`;
}
function gallery(v) {
  const l = S.ph && S.ph.list, own = v.owner === S.user.phone, link = /^https:\/\/\S+$/.test(v.album || '') ? v.album : '';
  return `<div class="grow in">${link ? `<a class="btn" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="${h(link)}" target="_blank" rel="noopener noreferrer">Video albomunu aç</a>` : ''}
${own ? `<button class="txt" data-act="album">${link ? 'Video albomunun linkini dəyiş' : 'Video albomu qoş (Google Foto)'}</button>` : ''}${own && !link ? '<p class="m" style="text-align:center">Google Foto-da ortaq albom açın, linkini bura qoyun. Videolar həmin albomda olacaq.</p>' : ''}
${!l ? '<p class="empty">Yüklənir…</p>' : l.length ? `<div class="gal">${l.map((p, i) => `<button data-act="foto" data-v="${h(p.id)}" aria-label="Şəkil ${i + 1}, ${h(nm(v, p.by))}">${/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.th) ? `<img src="${p.th}" alt="">` : ''}${(p.likes || []).length ? `<span class="lk">${HEART}${p.likes.length}</span>` : ''}</button>`).join('')}</div>` : '<p class="empty">Hələ şəkil yoxdur. İlk şəkli siz qoyun.</p>'}</div>
<div class="foot"><label class="btn or file">${S.up ? h(S.up) : '+ Şəkil yüklə'}<input type="file" id="i-photos" accept="image/*" multiple data-file="photos" ${S.up ? 'disabled' : ''}></label></div>`;
}
const HEART = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20S3.5 14.8 3.5 8.9A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8.5 2.5C20.5 14.8 12 20 12 20Z"/></svg>';
const urls = {};
function full(tid, id) {
  if (!urls[id]) { urls[id] = 'wait'; store.getFull(tid, id).then((b) => { if (b) { urls[id] = { b, u: URL.createObjectURL(b) }; soft(); } else { delete urls[id]; toast('Şəkil tapılmadı.'); } }).catch(() => { delete urls[id]; toast('Böyük şəkil açılmadı. İnterneti yoxlayın.'); }); }
  return urls[id] && urls[id].u;
}
function expScr(v, id) {
  const x = v.items.find((i) => i.id === id && i.k === 'x'), me = S.user.phone;
  if (!x) return tripScr(v, 'xercler');
  const s = split(x.amt, x.who, v.people), ns = notesOf(v, id), pic = x.chk && S.chk === x.chk ? full(v.id, x.chk) : '', per = (i) => v.people.find((p) => p.id === i) || {};
  return `<div class="scr pad"><div class="bar"><button class="back" data-act="tab" data-v="xercler" aria-label="Geri">${BACK}</button><h1>${h(x.what)}</h1>${x.author === me && !x.del && !v.closed ? `<button class="txt" data-act="fix" data-v="${h(id)}">Düzəlt</button>` : ''}</div>
<div class="grow"><div class="card" style="flex-direction:column;align-items:stretch;gap:10px"><span class="tot" style="${x.del ? 'text-decoration:line-through;color:var(--mut)' : ''}">${money(x.amt)}</span>
<span class="who">${avatar(per(x.by).pic, nm(v, x.by), 38)}<span class="col"><b>${h(nm(v, x.by))} ödəyib</b><span class="m">${when(x.at)} · ${CATS.find((c) => c[0] === catOf(x))[1]}${x.del ? ' · silinib' : x.ed ? ' · düzəldilib' : ''}</span></span></span>
<span class="m">${x.who.map((i) => h(nm(v, i)) + ': ' + money(s[i] || 0)).join(', ')}</span>${x.author !== x.by ? `<span class="m">Yazan: ${h(nm(v, x.author))}</span>` : ''}
${x.chk ? (S.chk === x.chk ? (pic ? `<img src="${pic}" alt="Çek" style="width:100%;border-radius:10px">` : '<span class="m">Çek yüklənir…</span>') : `<button class="btn sm" data-act="chk" data-v="${h(x.chk)}">Çekə bax</button>`) : ''}</div>
<h2 style="margin-top:8px">Şərhlər</h2>${ns.length ? ns.map((n) => `<div class="cm">${avatar(per(n.by).pic, nm(v, n.by), 34)}<div><b>${h(nm(v, n.by))}</b> <span class="m">${when(n.at)}</span><p>${h(n.t)}</p></div>${n.by === me || v.owner === me ? `<button class="txt red" data-act="delnote" data-v="${h(n.id)}">Sil</button>` : ''}</div>`).join('') : '<p class="m">Hələ şərh yoxdur.</p>'}</div>
<form data-act="note" class="say"><label class="hid" for="i-note">Şərh</label><input id="i-note" data-in="note" value="${h(S.note)}" maxlength="300" placeholder="Şərh yazın" autocomplete="off"><button class="btn sm">Göndər</button></form></div>`;
}
function sumScr(v) {
  const c = calc(v), ex = v.items.filter((x) => x.k === 'x' && !x.del), top = v.people.slice().sort((a, b) => c.paid[b.id] - c.paid[a.id])[0], big = ex.slice().sort((a, b) => b.amt - a.amt)[0];
  const cs = CATS.map(([k, n, col]) => ({ n, col, sum: ex.filter((x) => catOf(x) === k).reduce((a, x) => a + x.amt, 0) })).filter((x) => x.sum).sort((a, b) => b.sum - a.sum);
  const days = new Set(ex.map((x) => new Date(x.at).toDateString())).size, n = heads(v);
  const box = (t, a, b) => `<div class="card"><span class="col"><span class="m">${t}</span><b>${a}</b></span><span class="amt">${b}</span></div>`;
  return `<div class="scr pad"><div class="bar"><button class="back" data-act="tab" data-v="hesab" aria-label="Geri">${BACK}</button><h1>Səfərin yekunu</h1></div>
<div class="grow"><div class="card" style="background:var(--blue);color:#fff;flex-direction:column;align-items:flex-start;gap:4px;padding:18px"><b style="font-size:20px">${h(v.name)}</b><span class="tot">${money(c.total)}</span><span style="font-size:15px">${n} nəfər · ${days} gün · ${ex.length} xərc</span></div>
${ex.length ? box('Ən çox xərcləyən', `<span class="who">${avatar(top.pic, top.name, 38)}${h(top.name)}</span>`, money(c.paid[top.id])) + box('Ən böyük xərc', h(big.what), money(big.amt)) + `<h2 style="margin-top:8px">Pul nəyə gedib</h2>` + cs.map((x) => `<div class="per"><div class="row"><b>${x.n}</b><span>${money(x.sum)} · ${Math.round((x.sum / c.total) * 100)}%</span></div><div class="pb" aria-hidden="true"><i style="width:${(x.sum / c.total) * 100}%;background:${x.col}"></i></div></div>`).join('') : '<p class="empty">Hələ xərc yoxdur.</p>'}</div>
${ex.length ? '<button class="btn" data-act="sharesum">Yekunu WhatsApp-a göndər</button>' : ''}</div>`;
}
function viewer(v, id) {
  const l = (S.ph && S.ph.list) || [], i = l.findIndex((p) => p.id === id), p = l[i];
  if (!S.ph || !S.ph.list) return '<div class="scr view"><p class="empty">Yüklənir…</p></div>';
  if (!p) return tripScr(v, 'qalereya');
  const f = full(v.id, id), lk = p.likes || [], mine = lk.includes(S.user.phone);
  return `<div class="scr pad view"><div class="bar"><button class="back" data-act="tab" data-v="qalereya" aria-label="Qalereyaya qayıt">${BACK}</button><h1 style="font-size:17px">${h(nm(v, p.by))}<br><span class="m">${when(p.at)}</span></h1>${p.by === S.user.phone || v.owner === S.user.phone ? `<button class="txt" data-act="delfoto" data-v="${h(id)}">Sil</button>` : ''}</div>
<div class="pic"><img src="${f || p.th}" alt="${h(nm(v, p.by))} yükləyib"></div>
<div class="who"><button class="txt heart" data-act="like" data-v="${h(id)}" aria-pressed="${mine}" aria-label="Bəyən">${HEART}<span>${lk.length || 'Bəyən'}</span></button><span class="m">${lk.map((i) => h(nm(v, i))).join(', ')}</span></div>
<div class="row"><button class="txt" data-act="foto1" data-v="${i > 0 ? h(l[i - 1].id) : ''}" ${i > 0 ? '' : 'disabled'}>Əvvəlki</button><button class="txt" data-act="savefoto" data-v="${h(id)}" ${f ? '' : 'disabled'}>Telefona yüklə</button><button class="txt" data-act="foto1" data-v="${i < l.length - 1 ? h(l[i + 1].id) : ''}" ${i < l.length - 1 ? '' : 'disabled'}>Növbəti</button></div></div>`;
}
function profScr() {
  const f = S.pf ||= { name: S.user.name, pic: S.user.pic || '', old: '', pin: '', err: '' };
  return `<div class="scr pad"><div class="bar"><button class="back" data-act="home" aria-label="Geri">${BACK}</button><h1>Profilim</h1><button class="txt red" data-act="logout">Çıxış</button></div>
<div class="grow" style="gap:18px"><div class="who">${avatar(f.pic, f.name, 84)}<span class="col"><b style="font-size:20px">${h(S.user.name)}</b><span class="m">${showPhone(S.user.phone)}</span></span></div>
<form data-act="saveprof" style="display:flex;flex-direction:column;gap:14px"><label>Adınız<input id="i-pname" data-in="pf.name" value="${h(f.name)}" maxlength="40" autocomplete="name"></label>
<div><p class="lab" style="margin-bottom:8px">Profil şəkli: ikon seçin</p><div class="icons">${Array.from({ length: COUNT }, (_, i) => `<button type="button" data-act="pic" data-v="i:${i}" aria-label="İkon ${i + 1}" aria-pressed="${f.pic === 'i:' + i}">${avatar('i:' + i, '', 48)}</button>`).join('')}</div></div>
<label class="file" style="min-height:48px;border:1px solid var(--line);border-radius:12px;background:#fff;font-size:16px;color:var(--blue)">Və ya öz şəklinizi yükləyin<input type="file" id="i-pic" accept="image/*" data-file="pic"></label>
<button class="btn">Yadda saxla</button></form>
<form data-act="savepin" style="display:flex;flex-direction:column;gap:12px;margin-top:6px"><h2>Şifrəni dəyiş</h2>${pinField('i-old', 'pf.old', f.old, 'İndiki şifrə', 'current-password')}${pinField('i-new', 'pf.pin', f.pin, 'Yeni 4 rəqəmli şifrə', 'off')}<p class="err" role="alert">${h(f.err)}</p><button class="btn" ${S.busy ? 'disabled' : ''}>Şifrəni dəyiş</button></form></div></div>`;
}
function watchPh(tid) {
  if ((S.ph && S.ph.tid) === tid) return;
  if (S.ph) S.ph.stop();
  S.ph = null;
  if (!tid) return;
  const o = S.ph = { tid, list: null, stop: () => {} };
  o.stop = store.watchPhotos(tid, (l) => { o.list = l; if (S.ph === o || !S.ph) soft(); }, (e) => { console.error(e); if (S.ph === o) { o.list = o.list || []; if (cur()) toast(say(e)); soft(); } });
}
function render() {
  dirty = false;
  const a = document.activeElement, keep = a && a.id && $.contains(a) ? [a.id, a.selectionStart, a.selectionEnd] : null;
  const sc = $.querySelector('.grow')?.scrollTop, r = route(), key = r.id + r.tab;
  let out;
  if (S.user === undefined) return;
  if (r.tab !== 'profil') S.pf = null;
  const gal = r.tab === 'qalereya' || r.tab === 'foto';
  watchPh(S.user && S.trips && gal && S.trips.some((t) => t.id === r.id) ? r.id : null);
  if (!S.user) out = login();
  else if (r.tab === 'list') out = list();
  else if (r.tab === 'profil') out = profScr();
  else if (S.trips === null) out = '<p class="wait">Yüklənir…</p>';
  else {
    const v = cur();
    if (!v) { out = '<div class="scr pad"><p class="empty">Bu səfər tapılmadı: ya silinib, ya da siz qrupdan çıxmısınız.</p><button class="btn" data-act="home">Səfərlərim</button></div>'; }
    else if (r.tab === 'xerc') {
      if (!S.form || S.form.key !== (r.x || 'yeni')) openForm(v, r.x);
      out = S.form ? formScr(v) : tripScr(v, 'xercler');
    } else { S.form = null; out = r.tab === 'adamlar' ? peopleScr(v) : r.tab === 'foto' ? viewer(v, r.x) : r.tab === 'x' ? expScr(v, r.x) : r.tab === 'yekun' ? sumScr(v) : tripScr(v, r.tab); }
  }
  $.innerHTML = out;
  if (render.key === key && sc) { const g = $.querySelector('.grow'); if (g) g.scrollTop = sc; }
  render.key = key;
  if (keep) { const e = document.getElementById(keep[0]); if (e) { e.focus({ preventScroll: true }); try { e.setSelectionRange(keep[1], keep[2]); } catch {} } }
}
// Kimsə yazarkən başqasının xərci gəlsə, klaviatura bağlanmasın.
const typing = () => document.activeElement?.tagName === 'INPUT' && document.activeElement.type !== 'file';
let down = false; // barmaq düymənin üstündədirsə, səhifəni dəyişmirik ki, basma itməsin
const lift = () => { down = false; setTimeout(() => { if (dirty && !down && !typing()) render(); }, 60); };
document.addEventListener('pointerdown', () => { down = true; }, true);
document.addEventListener('pointerup', lift, true); document.addEventListener('pointercancel', lift, true);
const soft = () => { if (down || typing()) dirty = true; else render(); };
document.addEventListener('focusout', () => setTimeout(() => { if (dirty && !typing()) render(); }, 350));

const CATS = [['yemek', 'Yemək', '#1746C7'], ['yol', 'Yol, yanacaq', '#A8430B'], ['otel', 'Ev, otel', '#0F6B5C'], ['eylence', 'Əyləncə', '#6A3FA0'], ['diger', 'Digər', '#55617A']];
const WORDS = {
  yemek: 'yemək ət toyuq balıq manqal kabab restoran kafe çay su çörək market bazar meyvə nahar şam səhər içki pivə qəhvə dondurma şirniyyat ərzaq'.split(' '),
  yol: 'yanacaq benzin dizel qaz taksi yol avtobus qatar parking parkovka dayanacaq maşın'.split(' '),
  otel: 'otel hotel ev kirayə villa hostel kottec gecələmə'.split(' '),
  eylence: 'bilet muzey əyləncə attraksion kanat at kino hamam hovuz'.split(' ')
};
const guess = (t) => { const w = String(t).toLocaleLowerCase('az').split(/[^\p{L}]+/u); for (const k in WORDS) if (w.some((x) => WORDS[k].includes(x))) return k; return 'diger'; };
const catOf = (x) => (CATS.some((c) => c[0] === x.cat) ? x.cat : guess(x.what));
const notesOf = (v, id) => Object.entries(v.notes || {}).map(([k, n]) => ({ id: k, ...n })).filter((n) => n.x === id).sort((a, b) => a.at - b.at);
function openForm(v, id) {
  const me = S.user.phone;
  if (v.closed) { S.form = null; return; }
  if (!id || id === 'yeni') { S.form = { key: 'yeni', id: null, amt: '', what: '', cat: 'diger', pick: false, chk: '', blob: null, by: me, who: v.people.filter((p) => !p.out).map((p) => p.id) }; return; }
  const x = v.items.find((i) => i.id === id);
  S.form = x && !x.del && x.author === me ? { key: id, id, amt: String(x.amt / 100).replace('.', ','), what: x.what, cat: catOf(x), pick: !!x.cat, chk: x.chk || '', blob: null, by: x.by, who: [...x.who] } : null;
}
let lookN = 0, lookT;
function look() {
  const ph = normPhone(S.q); S.found = undefined; clearTimeout(lookT); const n = ++lookN;
  if (!ph) return;
  lookT = setTimeout(async () => {
    let r = null; try { const u = await store.getProfile(ph); if (u) { r = u.name; P[ph] = u; } } catch {}
    if (n === lookN) { S.found = r; const b = document.getElementById('find'), v = cur(); if (b && v) b.innerHTML = findBox(v); }
  }, 350);
}
// Xərci olan adam hesabda qalır, xərci olmayan tam silinir.
const out = (v, id) => { const p = v.people.find((x) => x.id === id); write(store.dropPerson(v.id, id, usedIds(v).has(id) ? { name: p.raw, share: p.share, o: p.o, out: true } : null)); };
async function files(kind, list) {
  if (kind === 'pic') {
    try { const d = await toData(await shrink(list[0], 160, 14000, true)); if (S.pf) { S.pf.pic = d; render(); } } catch (e) { toast('Alınmadı: ' + e.message); }
    return;
  }
  if (kind === 'chk') {
    try { const b = await shrink(list[0], 1400, 350000); if (S.form) { S.form.blob = { b, u: URL.createObjectURL(b) }; render(); } } catch (e) { toast('Alınmadı: ' + e.message); }
    return;
  }
  const tid = route().id, me = S.user.phone, all = [...list].slice(0, 30); let bad = 0, n = 0;
  for (const f of all) {
    S.up = 'Hazırlanır: ' + ++n + ' / ' + all.length; soft();
    if (!f.type.startsWith('image/')) { bad++; continue; }
    try {
      const [th, img] = [await toData(await shrink(f, 260, 18000, true)), await shrink(f, 1400, 350000)];
      write(store.addPhoto(tid, store.newId(), { by: me, at: Date.now(), th }, img));
    } catch (e) { console.error(e); bad++; }
  }
  S.up = ''; render();
  toast(bad ? bad + ' fayl açılmadı. Yalnız şəkil olmalıdır.' : list.length > 30 ? 'Bir dəfəyə 30 şəkil olur. İlk 30-u götürüldü.' : 'Şəkillər göndərilir.');
}
const strip = ({ id, ...x }) => x;
const act = {
  eye(d) { const on = S.show[d.v] = !S.show[d.v], i = document.getElementById(d.v), b = i.nextElementSibling; i.type = on ? 'text' : 'password'; b.setAttribute('aria-pressed', on); },
  mode: (d) => { S.mode = d.v; S.err = ''; render(); },
  async auth() {
    if (S.busy) return;
    const name = S.a.name.trim(), ph = normPhone(S.a.phone), reg = S.mode === 'reg';
    S.err = reg && !name ? 'Adınızı yazın.' : !ph ? 'Nömrəni tam yazın, məsələn 050 123 45 67.' : !(reg ? /^\d{4}$/ : /^(\d{4}|\d{6})$/).test(S.a.pin) ? 'Şifrə 4 rəqəm olmalıdır.' : '';
    if (S.err) return render();
    S.busy = true; render();
    try { reg ? await store.register(name, ph, S.a.pin) : await store.login(ph, S.a.pin); S.a.pin = ''; } catch (e) { console.error(e); S.err = say(e); }
    S.busy = false; render();
  },
  async logout() { if (S.meta.pending && !confirm('Göndərilməmiş xərclər var. Yenə də çıxılsın?')) return; if (!S.meta.pending && !confirm('Hesabdan çıxılsın?')) return; await store.logout(); location.replace('#/'); },
  profil: () => go('#/profil'),
  pic: (d) => { S.pf.pic = d.v; render(); },
  saveprof() {
    const name = S.pf.name.trim(); if (!name) return toast('Adınızı yazın.');
    const o = { name, pic: S.pf.pic }; S.user = { ...S.user, ...o }; write(store.saveProfile(o)); document.activeElement?.blur(); toast('Profil yadda saxlandı.'); render();
  },
  async savepin() {
    const f = S.pf; if (S.busy) return;
    f.err = !/^(\d{4}|\d{6})$/.test(f.old) ? 'İndiki şifrəni tam yazın.' : !/^\d{4}$/.test(f.pin) ? 'Yeni şifrə 4 rəqəm olmalıdır.' : f.old === f.pin ? 'Yeni şifrə köhnə ilə eynidir.' : '';
    if (f.err) return render();
    S.busy = true; render();
    try { await store.changePin(f.old, f.pin); f.old = f.pin = ''; toast('Şifrə dəyişdi. Yenisini yadda saxlayın.'); }
    catch (e) { console.error(e); f.err = /credential|password/.test(e.code || '') ? 'İndiki şifrə səhvdir.' : say(e); }
    S.busy = false; render();
  },
  rename() { const v = cur(), n = (prompt('Səfərin yeni adı:', v.name) || '').trim().slice(0, 60); if (n && n !== v.name) write(store.setInfo(v.id, { name: n })); },
  boss(d) { const v = cur(); if (confirm(nm(v, d.v) + ' qrupun admini olsun? Siz artıq admin olmayacaqsınız.')) write(store.setInfo(v.id, { owner: d.v })); },
  leave() {
    const v = cur(), me = S.user.phone, b = calc(v).bal[me] || 0;
    if (!confirm((b ? 'Hesabınız bağlı deyil: ' + word(b) + '. ' : '') + 'Qrupdan çıxsanız, bu səfəri görməyəcəksiniz. Çıxılsın?')) return;
    go('#/', true); out(v, me);
  },
  album() {
    const v = cur(), n = prompt('Google Foto albomunun linkini yapışdırın:', v.album || ''); if (n === null) return;
    const u = n.trim(); if (u && !/^https:\/\/\S+$/.test(u) || u.length > 500) return toast('Link https:// ilə başlamalıdır.');
    write(store.setInfo(v.id, { album: u }));
  },
  foto: (d) => go('#/t/' + route().id + '/foto/' + d.v), foto1: (d) => d.v && go('#/t/' + route().id + '/foto/' + d.v, true),
  delfoto(d) { if (!confirm('Bu şəkil hamı üçün silinsin?')) return; const id = route().id; go('#/t/' + id + '/qalereya', true); write(store.delPhoto(id, d.v)); },
  async savefoto(d) {
    const x = urls[d.v]; if (!x || !x.u) return;
    const f = new File([x.b], 'nemes-' + d.v + '.jpg', { type: 'image/jpeg' });
    if (/iPhone|iPad|Android/.test(navigator.userAgent) && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch {} return; }
    const a = document.createElement('a'); a.href = x.u; a.download = f.name; a.click();
  },
  async install() { const p = S.install; S.install = null; await p.prompt(); render(); },
  open: (d) => go('#/t/' + d.v), home: () => go('#/'),
  tab: (d) => go('#/t/' + route().id + '/' + d.v, true), people: () => { S.q = ''; cur().people.forEach((p) => { if (!p.reg) asked.delete(p.id); }); go('#/t/' + route().id + '/adamlar'); },
  create() {
    const name = S.newTrip.trim(); if (!name) return toast('Səfərin adını yazın.');
    const id = store.newId(), me = S.user.phone, at = Date.now();
    write(store.createTrip(id, { name, owner: me, created: at, phones: [me], people: { [me]: { name: S.user.name, share: 1, o: at } }, items: {}, last: '' }));
    S.newTrip = ''; S.q = ''; go('#/t/' + id + '/adamlar');
  },
  new: () => { S.form = null; go('#/t/' + route().id + '/xerc/yeni'); },
  edit(d) { S.note = ''; S.chk = ''; go('#/t/' + route().id + '/x/' + d.v); },
  fix(d) { S.form = null; go('#/t/' + route().id + '/xerc/' + d.v, true); },
  yekun: () => go('#/t/' + route().id + '/yekun'),
  chk: (d) => { S.chk = d.v; render(); },
  cat: (d) => { S.form.cat = d.v; S.form.pick = true; render(); },
  nochk: () => { S.form.blob = null; S.form.chk = ''; render(); },
  note() {
    const t = S.note.trim(), r = route(); if (!t) return;
    S.note = ''; const i = document.getElementById('i-note'); if (i) i.value = '';
    write(store.setNote(r.id, store.newId(), { x: r.x, by: S.user.phone, at: Date.now(), t })); dirty = true; if (i) i.blur();
  },
  delnote(d) { if (confirm('Şərh silinsin?')) write(store.setNote(route().id, d.v, null)); },
  like(d) { const p = S.ph.list.find((x) => x.id === d.v); if (p) write(store.likePhoto(route().id, d.v, !(p.likes || []).includes(S.user.phone))); },
  close() {
    const v = cur(); if (!confirm(v.closed ? 'Səfər yenidən açılsın?' : 'Səfər bağlansın? Yeni xərc yazmaq olmayacaq, ödənişləri qeyd etmək olacaq.')) return;
    write(store.setInfo(v.id, { closed: !v.closed })); toast(v.closed ? 'Səfər açıldı.' : 'Səfər bağlandı.');
  },
  sharesum() {
    const v = cur(), c = calc(v), ex = v.items.filter((x) => x.k === 'x' && !x.del), top = v.people.slice().sort((a, b) => c.paid[b.id] - c.paid[a.id])[0], big = ex.slice().sort((a, b) => b.amt - a.amt)[0];
    wa([v.name + ' səfərinin yekunu', 'Cəmi: ' + money(c.total) + ', ' + heads(v) + ' nəfər', 'Ən çox xərcləyən: ' + top.name + ', ' + money(c.paid[top.id]), 'Ən böyük xərc: ' + big.what + ', ' + money(big.amt), '',
      ...CATS.map(([k, n]) => [n, ex.filter((x) => catOf(x) === k).reduce((a, x) => a + x.amt, 0)]).filter((x) => x[1]).map((x) => x[0] + ': ' + money(x[1]))].join('\n'));
  },
  by: (d) => { S.form.by = d.v; render(); },
  who: (d) => { const w = S.form.who; S.form.who = w.includes(d.v) ? w.filter((x) => x !== d.v) : [...w, d.v]; render(); },
  save() {
    const v = cur(), f = S.form, amt = parseMoney(f.amt);
    S.err = !amt ? 'Məbləği düzgün yazın, məsələn 25 və ya 25,50.' : amt > 1e8 ? 'Məbləğ çox böyükdür.' : !f.who.length ? 'Ən azı bir nəfər seçin.' : '';
    if (S.err) return render();
    const old = f.id && v.items.find((i) => i.id === f.id);
    const x = { k: 'x', what: f.what.trim() || 'Xərc', amt, by: f.by, who: f.who, at: old ? old.at : Date.now(), author: S.user.phone };
    x.cat = f.cat;
    if (old) x.ed = Date.now();
    if (f.blob) { x.chk = store.newId(); write(store.addCheck(v.id, x.chk, f.blob.b)); } else if (f.chk) x.chk = f.chk;
    if (old && old.chk && old.chk !== x.chk) write(store.delCheck(v.id, old.chk));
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
    const v = cur(), ph = normPhone(S.q), was = ph && v.people.find((p) => p.id === ph), at = was ? was.o : Date.now(), nw = ph && !S.found, name = (ph ? S.found || S.qName : S.q).trim();
    if (!name) return toast('Adını yazın.');
    write(store.setPerson(v.id, ph || 'n' + store.newId(), { name: name.slice(0, 40), share: was ? was.share : 1, o: at }, ph));
    if (nw) wa('Salam! “' + v.name + '” səfərinin xərclərini Nemes-də yazırıq. Bu nömrə ilə qeydiyyatdan keç: ' + appUrl(), ph);
    S.q = ''; S.qName = ''; S.found = undefined; if (document.activeElement) document.activeElement.blur(); render();
  },
  step(d, k) { const v = cur(), p = v.people.find((x) => x.id === d.v), share = Math.max(1, Math.min(9, p.share + k)); if (share !== p.share) write(store.setPerson(v.id, p.id, { name: p.raw, share, o: p.o })); },
  less: (d) => act.step(d, -1), more: (d) => act.step(d, 1),
  drop(d) { const v = cur(); if (confirm(nm(v, d.v) + ' qrupdan çıxarılsın?' + (usedIds(v).has(d.v) ? ' Köhnə xərcləri hesabda qalacaq.' : ''))) out(v, d.v); },
  async deltrip() {
    const v = cur(); if (!navigator.onLine) return toast('Qrupu silmək üçün internet lazımdır.');
    if (!confirm('“' + v.name + '” qrupu bütün xərcləri və şəkilləri ilə HAMI üçün silinsin? Geri qaytarmaq olmur.')) return;
    go('#/', true); write(store.deleteTrip(v.id, v.items.map((x) => x.chk).filter(Boolean)));
  },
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
  if (p === 'form.what' && !S.form.pick) { S.form.cat = guess(S.form.what); $.querySelectorAll('.cats button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.v === S.form.cat)); }
  if (p === 'form.amt') document.getElementById('split').textContent = splitText(cur());
});
$.addEventListener('change', (e) => { const k = e.target.dataset.file; if (k && e.target.files.length) { const l = [...e.target.files]; e.target.blur(); files(k, l); } });
addEventListener('hashchange', () => { S.err = ''; render(); });
addEventListener('online', soft); addEventListener('offline', soft);
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.install = e; soft(); });

(async () => {
  try { store = await import(window.NEMES_CONFIG ? './store-firebase.js' : './store-local.js'); }
  catch (e) { console.error(e); $.innerHTML = '<p class="wait">Açılmadı. İnterneti yoxlayıb yenidən açın.</p>'; return; }
  store.auth((u) => {
    const same = S.user && u && S.user.phone === u.phone; S.user = u && same ? { ...S.user, ...u } : u;
    if (same) return soft();
    S.busy = false;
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
