// Yeganə fayl ki, Firebase-i tanıyır. Sabah başqa serverə keçsək, yalnız bu fayl dəyişəcək.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, reauthenticateWithCredential, EmailAuthProvider, updatePassword } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, onSnapshot, arrayUnion, arrayRemove, deleteField, FieldPath, getDocs, orderBy, limit, writeBatch, Bytes, increment } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js';

const app = initializeApp(window.NEMES_CONFIG);
const au = getAuth(app);
const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
// Nömrə Firebase-də texniki ünvan kimi saxlanır. Bu ünvana məktub getmir.
const mail = (phone) => phone + '@nemes.mmdesign.az';
// Firebase ən azı 6 simvol istəyir, bizdə isə şifrə 4 rəqəmdir: qalanını özümüz əlavə edirik.
// Əvvəlki 6 rəqəmli şifrələr olduğu kimi işləyir.
const secret = (pin) => (pin.length === 4 ? pin + '-nemes' : pin);
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const trip = (id) => doc(db, 'trips', id);
let me = null;

export const local = false;
export function auth(cb) {
  onAuthStateChanged(au, async (u) => {
    if (!u) { me = null; cb(null); return; }
    me = u.email.split('@')[0];
    const phone = me, saved = ls.get('nemes-name-' + phone);
    if (saved) cb({ phone, name: saved });
    try {
      const s = await getDoc(doc(db, 'people', phone));
      if (me !== phone) return;
      if (s.exists()) { ls.set('nemes-name-' + phone, s.data().name); cb({ phone, name: s.data().name, pic: s.data().pic || '' }); }
      else if (saved) await setDoc(doc(db, 'people', phone), { name: saved });
      else cb({ phone, name: phone });
    } catch (e) { console.error(e); if (!saved && me === phone) cb({ phone, name: phone }); }
  });
}
export async function register(name, phone, pin) {
  const old = ls.get('nemes-name-' + phone);
  ls.set('nemes-name-' + phone, name);
  try { await createUserWithEmailAndPassword(au, mail(phone), secret(pin)); }
  catch (e) { if (old) ls.set('nemes-name-' + phone, old); else try { localStorage.removeItem('nemes-name-' + phone); } catch {} throw e; }
}
export const login = (phone, pin) => signInWithEmailAndPassword(au, mail(phone), secret(pin));
export const logout = () => signOut(au);
export async function getProfile(phone) { const s = await getDoc(doc(db, 'people', phone)); return s.exists() ? { name: s.data().name, pic: s.data().pic || '' } : null; }
export const saveProfile = (p) => { ls.set('nemes-name-' + me, p.name); return setDoc(doc(db, 'people', me), { name: p.name, pic: p.pic || '' }); };
export async function changePin(old, pin) {
  await reauthenticateWithCredential(au.currentUser, EmailAuthProvider.credential(mail(me), secret(old)));
  await updatePassword(au.currentUser, secret(pin));
}
export function watch(cb, fail) {
  return onSnapshot(query(collection(db, 'trips'), where('phones', 'array-contains', me)), { includeMetadataChanges: true },
    (s) => cb(s.docs.map((x) => ({ id: x.id, ...x.data() })), { pending: s.metadata.hasPendingWrites, cached: s.metadata.fromCache }), fail);
}
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const createTrip = (id, t) => setDoc(trip(id), t);
export const setItem = (tid, id, it) => updateDoc(trip(tid), new FieldPath('items', id), it, 'last', id);
export const setPerson = (tid, id, p, phone) => phone
  ? updateDoc(trip(tid), new FieldPath('people', id), p, 'phones', arrayUnion(phone))
  : updateDoc(trip(tid), new FieldPath('people', id), p);
// p verilsə adam hesabda qalır, sadəcə qrupdan çıxır. Verilməsə tam silinir.
export const dropPerson = (tid, id, p) => updateDoc(trip(tid), new FieldPath('people', id), p || deleteField(), 'phones', arrayRemove(id));
export const setInfo = (tid, o) => updateDoc(trip(tid), o);
const photos = (tid) => collection(db, 'trips', tid, 'photos');
const both = (tid, id) => [doc(db, 'trips', tid, 'photos', id), doc(db, 'trips', tid, 'full', id)];
export const watchPhotos = (tid, cb, fail) => onSnapshot(query(photos(tid), orderBy('at', 'desc'), limit(300)), (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), fail);
export async function addPhoto(tid, id, meta, blob) {
  const [a, b] = both(tid, id), w = writeBatch(db);
  w.set(a, meta); w.set(b, { by: meta.by, img: Bytes.fromUint8Array(new Uint8Array(await blob.arrayBuffer())) });
  return w.commit();
}
export async function getFull(tid, id) { const s = await getDoc(both(tid, id)[1]); return s.exists() ? new Blob([s.data().img.toUint8Array()], { type: 'image/jpeg' }) : null; }
export const delPhoto = (tid, id) => { const w = writeBatch(db); both(tid, id).forEach((r) => w.delete(r)); return w.commit(); };
export const likePhoto = (tid, id, on) => updateDoc(both(tid, id)[0], { likes: on ? arrayUnion(me) : arrayRemove(me) });
export const setNote = (tid, id, n) => updateDoc(trip(tid), new FieldPath('notes', id), n || deleteField(), 'last', id);
export const addCheck = async (tid, id, blob) => setDoc(both(tid, id)[1], { by: me, img: Bytes.fromUint8Array(new Uint8Array(await blob.arrayBuffer())) });
export const delCheck = (tid, id) => deleteDoc(both(tid, id)[1]);
export async function deleteTrip(tid, checks = []) {
  for (const id of checks) await delCheck(tid, id);
  for (;;) {
    const s = await getDocs(query(photos(tid), limit(100)));
    if (s.empty) break;
    const w = writeBatch(db); s.docs.forEach((d) => both(tid, d.id).forEach((r) => w.delete(r))); await w.commit();
  }
  return deleteDoc(trip(tid));
}
// Statistika: yalnız saylar və tarixlər. Ad, nömrə, məbləğ yazılmır.
export const ping = (v) => setDoc(doc(db, 'act', au.currentUser.uid), { first: Date.parse(au.currentUser.metadata.creationTime) || Date.now(), last: Date.now(), days: increment(1), v }, { merge: true });
export const tripStat = (tid, o) => setDoc(doc(db, 'tstat', tid), o, { merge: true });
// Kimin statistikaya baxa biləcəyi kodda yox, Firebase qaydalarında yazılıb.
export async function isBoss() { try { await getDoc(doc(db, 'boss', 'me')); return true; } catch { return false; } }
export async function loadStats() {
  const all = async (n) => (await getDocs(query(collection(db, n), limit(5000)))).docs.map((d) => d.data());
  const [act, tr] = await Promise.all([all('act'), all('tstat')]);
  return { act, tr };
}
