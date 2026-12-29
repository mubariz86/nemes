// Firebase hələ qoşulmayıbsa: hər şey yalnız bu telefonda saxlanır (sınaq rejimi).
const K = 'nemes-local';
let d = { me: null, users: {}, trips: {} }, onT = null, onA = null;
try { d = JSON.parse(localStorage.getItem(K)) || d; } catch {}
const save = () => { try { localStorage.setItem(K, JSON.stringify(d)); } catch {} if (onT && d.me) onT(mine(), {}); };
const mine = () => Object.entries(d.trips).filter(([, t]) => t.phones.includes(d.me)).map(([id, t]) => ({ id, ...structuredClone(t) }));
const err = (code) => Object.assign(new Error(code), { code });
export const local = true;
export function auth(cb) { onA = cb; cb(d.me ? { phone: d.me, name: d.users[d.me].name } : null); }
export async function register(name, phone, pin) {
  if (d.users[phone]) throw err('auth/email-already-in-use');
  d.users[phone] = { name, pin }; d.me = phone; save(); onA({ phone, name });
}
export async function login(phone, pin) {
  if (!d.users[phone] || d.users[phone].pin !== pin) throw err('auth/invalid-credential');
  d.me = phone; save(); onA({ phone, name: d.users[phone].name });
}
export async function logout() { d.me = null; save(); onA(null); }
export async function lookup(phone) { return d.users[phone]?.name || null; }
export function watch(cb) { onT = cb; cb(mine(), {}); return () => { onT = null; }; }
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export function createTrip(id, t) { d.trips[id] = t; save(); return Promise.resolve(); }
export function setItem(tid, id, it) { d.trips[tid].items[id] = it; save(); return Promise.resolve(); }
export function setPerson(tid, id, p, phone) { const t = d.trips[tid]; t.people[id] = p; if (phone && !t.phones.includes(phone)) t.phones.push(phone); save(); return Promise.resolve(); }
export function dropPerson(tid, id) { const t = d.trips[tid]; delete t.people[id]; t.phones = t.phones.filter((x) => x !== id); save(); return Promise.resolve(); }
export function deleteTrip(tid) { delete d.trips[tid]; save(); return Promise.resolve(); }
