import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, updatePassword, deleteUser, reauthenticateWithCredential, EmailAuthProvider, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, collection, doc, getDocs, query, where, orderBy, limit, runTransaction, serverTimestamp, Timestamp, writeBatch, connectFirestoreEmulator } from 'firebase/firestore/lite';
export function start(cfg){
  const { emu, ...c } = cfg, app = initializeApp(c, 'patent'), auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] }), db = getFirestore(app);
  if (emu){ connectAuthEmulator(auth, 'http://' + emu + ':9099', { disableWarnings: true }); connectFirestoreEmulator(db, emu, 8080); }
  auth.languageCode = 'ko';
  // 같은 Firebase 프로젝트를 쓰는 앱: s=공인중개사, pat=변리사. 계정을 지울 때는 모두 지움
  const COL = 'pat', ALL = ['s', 'pat'], col = (u, c = COL) => collection(db, 'users', u, c), again = pw => reauthenticateWithCredential(auth.currentUser, EmailAuthProvider.credential(auth.currentUser.email, pw));
  return {
    onUser: cb => onAuthStateChanged(auth, cb), ready: async () => { await auth.authStateReady(); return !!auth.currentUser; }, uid: () => auth.currentUser?.uid,
    signUp: (e, p) => createUserWithEmailAndPassword(auth, e, p), signIn: (e, p) => signInWithEmailAndPassword(auth, e, p), signOut: () => signOut(auth), reset: e => sendPasswordResetEmail(auth, e),
    async changePw(o, n){ await again(o); await updatePassword(auth.currentUser, n); },
    async remove(pw){ await again(pw); const u = auth.currentUser.uid; for (const c of ALL) for (;;){ const s = await getDocs(query(col(u, c), limit(300))); if (s.empty) break; const b = writeBatch(db); s.docs.forEach(d => b.delete(d.ref)); await b.commit(); } await deleteUser(auth.currentUser); },
    async pull(u, cur){ let c = cur; const out = []; for (;;){ const q = c ? query(col(u), where('t', '>', new Timestamp(c[0], c[1])), orderBy('t'), limit(200)) : query(col(u), orderBy('t'), limit(200)); const s = await getDocs(q); s.docs.forEach(d => { const v = d.data(); out.push({ id: d.id, l: JSON.parse(v.j) }); c = [v.t.seconds, v.t.nanoseconds]; }); if (s.size < 200) break; } return { docs: out, cur: c }; },
    push: (u, id, f) => runTransaction(db, async tx => { const r = doc(db, 'users', u, COL, id), s = await tx.get(r), R = s.exists() ? JSON.parse(s.data().j) : {}, M = f(R), a = JSON.stringify(M); if (!s.exists() || a !== s.data().j) tx.set(r, { j: a, t: serverTimestamp() }); return M; })
  };
}
