// Firebase hələ qoşulmayıbsa: hər şey yalnız bu telefonda saxlanır (sınaq rejimi).
const K = 'nemes-local';
let d = { me: null, users: {}, trips: {} }, onT = null, onA = null;
try { d = JSON.parse(localStorage.getItem(K)) || d; } catch {}
const save = () => { try { localStorage.setItem(K, JSON.stringify(d)); } catch {} if (onT && d.me) onT(mine(), {}); };
const mine = () => Object.entries(d.trips).filter(([, t]) => t.phones.includes(d.me)).map(([id, t]) => ({ id, ...structuredClone(t) }));
const err = (code) => Object.assign(new Error(code), { code });
export const local = true;
export function auth(cb) { onA = cb; cb(d.me ? { phone: d.me, name: d.users[d.me].name, pic: d.users[d.me].pic } : null); }
export async function register(name, phone, pin) {
  if (d.users[phone]) throw err('auth/email-already-in-use');
  d.users[phone] = { name, pin }; d.me = phone; save(); onA({ phone, name });
}
export async function login(phone, pin) {
  if (!d.users[phone] || d.users[phone].pin !== pin) throw err('auth/invalid-credential');
  d.me = phone; save(); onA({ phone, name: d.users[phone].name });
}
export async function logout() { d.me = null; save(); onA(null); }
export async function getProfile(phone) { const u = d.users[phone]; return u ? { name: u.name, pic: u.pic || '' } : null; }
export async function saveProfile(p) { Object.assign(d.users[d.me], { name: p.name, pic: p.pic }); save(); }
export async function changePin(old, pin) { if (d.users[d.me].pin !== old) throw err('auth/invalid-credential'); d.users[d.me].pin = pin; save(); }
export function watch(cb) { onT = cb; cb(mine(), {}); return () => { onT = null; }; }
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export function createTrip(id, t) { d.trips[id] = t; save(); return Promise.resolve(); }
export function setItem(tid, id, it) { d.trips[tid].items[id] = it; save(); return Promise.resolve(); }
export function setPerson(tid, id, p, phone) { const t = d.trips[tid]; t.people[id] = p; if (phone && !t.phones.includes(phone)) t.phones.push(phone); save(); return Promise.resolve(); }
export function dropPerson(tid, id, p) { const t = d.trips[tid]; if (p) t.people[id] = p; else delete t.people[id]; t.phones = t.phones.filter((x) => x !== id); save(); return Promise.resolve(); }
export function setInfo(tid, o) { Object.assign(d.trips[tid], o); save(); return Promise.resolve(); }
const ph = {}, full = {}; let onP = null;
const tell = (tid) => onP && onP([...(ph[tid] || [])]);
export function watchPhotos(tid, cb) { onP = cb; tell(tid); return () => { onP = null; }; }
export async function addPhoto(tid, id, meta, blob) { (ph[tid] ||= []).unshift({ id, ...meta }); full[id] = blob; tell(tid); }
export async function getFull(tid, id) { return full[id] || null; }
export async function delPhoto(tid, id) { ph[tid] = ph[tid].filter((x) => x.id !== id); tell(tid); }
export function deleteTrip(tid) { delete d.trips[tid]; save(); return Promise.resolve(); }
export async function likePhoto(tid, id, on) { ph[tid] = ph[tid].map((x) => (x.id === id ? { ...x, likes: on ? [...(x.likes || []), d.me] : (x.likes || []).filter((y) => y !== d.me) } : x)); tell(tid); }
export function setNote(tid, id, n) { const t = d.trips[tid]; t.notes ||= {}; if (n) t.notes[id] = n; else delete t.notes[id]; save(); return Promise.resolve(); }
export async function addCheck(tid, id, blob) { full[id] = blob; }
export async function delCheck(tid, id) { delete full[id]; }
export const ping = async () => {};
export const tripStat = async () => {};
export const isBoss = async () => false;
export const loadStats = async () => ({ act: [], tr: [] });
