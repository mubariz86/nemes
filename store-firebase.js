// Yeganə fayl ki, Firebase-i tanıyır. Sabah başqa serverə keçsək, yalnız bu fayl dəyişəcək.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, onSnapshot, arrayUnion, arrayRemove, deleteField, FieldPath } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js';

const app = initializeApp(window.NEMES_CONFIG);
const au = getAuth(app);
const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
// Nömrə Firebase-də texniki ünvan kimi saxlanır. Bu ünvana məktub getmir.
const mail = (phone) => phone + '@nemes.mmdesign.az';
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
      if (s.exists()) { ls.set('nemes-name-' + phone, s.data().name); if (s.data().name !== saved) cb({ phone, name: s.data().name }); }
      else if (saved) await setDoc(doc(db, 'people', phone), { name: saved });
      else cb({ phone, name: phone });
    } catch (e) { console.error(e); if (!saved && me === phone) cb({ phone, name: phone }); }
  });
}
export async function register(name, phone, pin) {
  const old = ls.get('nemes-name-' + phone);
  ls.set('nemes-name-' + phone, name);
  try { await createUserWithEmailAndPassword(au, mail(phone), pin); }
  catch (e) { if (old) ls.set('nemes-name-' + phone, old); else try { localStorage.removeItem('nemes-name-' + phone); } catch {} throw e; }
}
export const login = (phone, pin) => signInWithEmailAndPassword(au, mail(phone), pin);
export const logout = () => signOut(au);
export async function lookup(phone) { const s = await getDoc(doc(db, 'people', phone)); return s.exists() ? s.data().name : null; }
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
export const dropPerson = (tid, id) => updateDoc(trip(tid), new FieldPath('people', id), deleteField(), 'phones', arrayRemove(id));
export const deleteTrip = (tid) => deleteDoc(trip(tid));
