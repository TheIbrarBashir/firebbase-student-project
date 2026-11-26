// =====================================================================
//  Firebase Student Lab – app.js
//  Every function below is a small, self-contained example of one
//  Firebase feature. Read it side by side with the lesson in index.html.
// =====================================================================

// ---------- 1. Import the Firebase SDK (modular v10, from Google's CDN) ----------
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
  signInAnonymously, EmailAuthProvider, linkWithCredential
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, collection, doc,
  addDoc, setDoc, getDoc, getDocs, updateDoc, deleteDoc,
  query, where, orderBy, limit, onSnapshot,
  serverTimestamp, increment, arrayUnion, deleteField,
  Timestamp, GeoPoint, DocumentReference
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import { firebaseConfig } from "./firebase-config.js";

// ---------- small DOM helpers ----------
const $ = (id) => document.getElementById(id);
const show = (id, value) => { $(id).textContent = typeof value === "string" ? value : JSON.stringify(value, null, 2); };

// ---------- the on-screen "Firebase Console Log" ----------
function log(type, message, code) {
  const entry = document.createElement("div");
  entry.className = `log-entry ${type}`;
  const time = document.createElement("span");
  time.className = "time";
  time.textContent = new Date().toLocaleTimeString();
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = type === "ok" ? "✔ SUCCESS" : type === "err" ? "✖ ERROR" : "ℹ INFO";
  entry.append(time, tag, document.createTextNode(message));
  if (code) {
    const pre = document.createElement("pre");
    pre.textContent = code;
    entry.appendChild(pre);
  }
  $("log").prepend(entry);
}

// Friendly explanations for the most common error codes students hit.
const ERROR_HINTS = {
  "auth/operation-not-allowed": "This sign-in method is disabled. Enable it in Firebase Console → Authentication → Sign-in method.",
  "auth/admin-restricted-operation": "Anonymous sign-in is disabled. Enable 'Anonymous' in Firebase Console → Authentication → Sign-in method.",
  "auth/email-already-in-use": "An account with this email already exists. Use 'Sign in' instead.",
  "auth/invalid-email": "That email address is not valid.",
  "auth/weak-password": "Password must be at least 6 characters.",
  "auth/invalid-credential": "Wrong email or password.",
  "auth/credential-already-in-use": "That email is already linked to a different account.",
  "auth/configuration-not-found": "Authentication isn't set up. Open Firebase Console → Authentication → Get started.",
  "permission-denied": "Blocked by Firestore Security Rules (see Lesson 11).",
  "failed-precondition": "This query needs a composite index – open the link in the error message to create it.",
  "not-found": "The document does not exist (updateDoc only works on existing documents).",
  "unavailable": "Can't reach Firestore. Check your internet connection and that the database is created."
};

function explainError(err) {
  const hint = ERROR_HINTS[err.code] ? `\n💡 ${ERROR_HINTS[err.code]}` : "";
  return `${err.code || "error"}: ${err.message}${hint}`;
}

/** Runs an async action, logs the code + result, and catches errors. */
async function run(label, code, fn, outId) {
  try {
    const result = await fn();
    log("ok", label, code);
    if (outId && result !== undefined) show(outId, result);
    return result;
  } catch (err) {
    console.error(err);
    log("err", `${label} → ${explainError(err)}`, code);
    if (outId) show(outId, "❌ " + explainError(err));
  }
}

// ---------- 2. Initialise Firebase ----------
const configured = firebaseConfig && firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("YOUR_");
let app, auth, db;

if (configured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  $("connStatus").textContent = `✅ Connected to project "${firebaseConfig.projectId}"`;
  $("connStatus").classList.add("ok");
  log("info", `initializeApp() → project "${firebaseConfig.projectId}"`,
    "const app = initializeApp(firebaseConfig);\nconst auth = getAuth(app);\nconst db = getFirestore(app);");
} else {
  $("configWarning").classList.remove("hidden");
  $("connStatus").textContent = "❌ Not configured – edit firebase-config.js";
  $("connStatus").classList.add("err");
  log("err", "firebase-config.js still has placeholder values.");
}

let currentUser = null;
let unsubscribeNotes = null;
let unsubscribeCourses = null;

function requireUser() {
  if (!configured) throw { code: "config", message: "Firebase is not configured." };
  if (!currentUser) throw { code: "not-signed-in", message: "Please sign in first (Lesson 5 or 6)." };
  return currentUser;
}

// =====================================================================
//  LESSON 3 – paths (pure JavaScript, no network)
// =====================================================================
$("btnPath").onclick = () => {
  const parts = $("pathInput").value.split("/").map(s => s.trim()).filter(Boolean);
  if (!parts.length) return show("pathResult", "Type a path first.");
  const kind = parts.length % 2 === 1 ? "📁 COLLECTION" : "📄 DOCUMENT";
  const desc = parts.map((p, i) => (i % 2 === 0 ? `📁${p}` : `📄${p}`)).join(" → ");
  const fn = parts.length % 2 === 1 ? "collection" : "doc";
  show("pathResult", `${parts.length} segment(s) → ${kind}\n${desc}\nCode: ${fn}(db, ${parts.map(p => `"${p}"`).join(", ")})`);
};

// =====================================================================
//  LESSON 5 & 6 – Authentication
// =====================================================================
const emailVal = () => $("email").value.trim();
const passVal = () => $("password").value;

$("btnSignUp").onclick = () => run(
  "createUserWithEmailAndPassword()",
  `await createUserWithEmailAndPassword(auth, "${emailVal()}", "••••••");`,
  async () => { await createUserWithEmailAndPassword(auth, emailVal(), passVal()); }
);

$("btnSignIn").onclick = () => run(
  "signInWithEmailAndPassword()",
  `await signInWithEmailAndPassword(auth, "${emailVal()}", "••••••");`,
  async () => { await signInWithEmailAndPassword(auth, emailVal(), passVal()); }
);

$("btnSignOut").onclick = () => run(
  "signOut()",
  "await signOut(auth);",
  async () => { requireUser(); await signOut(auth); }
);

$("btnAnon").onclick = () => run(
  "signInAnonymously()",
  "const cred = await signInAnonymously(auth);",
  async () => {
    if (!configured) requireUser();
    const cred = await signInAnonymously(auth);
    log("info", `Anonymous uid = ${cred.user.uid}, isAnonymous = ${cred.user.isAnonymous}`);
  }
);

$("btnLink").onclick = () => run(
  "linkWithCredential() – upgrade guest to email account",
  `const emailCred = EmailAuthProvider.credential("${emailVal()}", "••••••");\nawait linkWithCredential(auth.currentUser, emailCred);`,
  async () => {
    const user = requireUser();
    if (!user.isAnonymous) throw { code: "not-anonymous", message: "You are not a guest – sign in anonymously first." };
    const before = user.uid;
    const emailCred = EmailAuthProvider.credential(emailVal(), passVal());
    const result = await linkWithCredential(user, emailCred);
    log("info", `uid before: ${before} | uid after: ${result.user.uid} → same uid, data kept!`);
    await saveStudentProfile(result.user); // update isAnonymous/email in Firestore
    renderUser(result.user);
  }
);

/** Store/refresh the student's profile in students/{uid}. merge:true keeps other fields. */
async function saveStudentProfile(user) {
  await setDoc(doc(db, "students", user.uid), {
    uid: user.uid,
    email: user.email,               // null for anonymous users
    isAnonymous: user.isAnonymous,
    name: user.email ? user.email.split("@")[0] : "Guest",
    accountCreated: user.metadata.creationTime,
    lastLogin: serverTimestamp()
  }, { merge: true });
  log("ok", `Profile saved to students/${user.uid}`,
    `await setDoc(doc(db, "students", "${user.uid}"), { ...profile }, { merge: true });`);
}

function renderUser(user) {
  const badge = $("authBadge");
  if (!user) {
    badge.textContent = "Not signed in";
    badge.className = "auth-badge signed-out";
    show("userOut", "No user signed in.");
    return;
  }
  badge.textContent = user.isAnonymous ? `👤 Guest · ${user.uid.slice(0, 8)}…` : `✉️ ${user.email}`;
  badge.className = `auth-badge ${user.isAnonymous ? "anon" : "email"}`;
  // Show the most important properties of the Firebase User object
  show("userOut", {
    uid: user.uid,
    isAnonymous: user.isAnonymous,
    email: user.email,
    emailVerified: user.emailVerified,
    providerData: user.providerData.map(p => p.providerId),
    metadata: { creationTime: user.metadata.creationTime, lastSignInTime: user.metadata.lastSignInTime }
  });
}

// The single source of truth for "who is signed in"
if (configured) {
  onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    renderUser(user);
    document.querySelectorAll("[data-auth]").forEach(b => (b.title = user ? "" : "Sign in first"));
    if (user) {
      log("info", `onAuthStateChanged → signed in (uid ${user.uid}${user.isAnonymous ? ", anonymous" : ""})`);
      try { await saveStudentProfile(user); } catch (e) { log("err", "Saving profile → " + explainError(e)); }
      listenToCourses(user.uid);
    } else {
      log("info", "onAuthStateChanged → signed out (user = null)");
      stopListening();
      if (unsubscribeCourses) { unsubscribeCourses(); unsubscribeCourses = null; }
      $("courseList").innerHTML = '<li class="hint">Sign in to see your courses.</li>';
    }
  });
}

// =====================================================================
//  LESSON 4 – Data types
// =====================================================================
function typeName(v) {
  if (v === null) return "null";
  if (v instanceof Timestamp) return "Timestamp";
  if (v instanceof GeoPoint) return "GeoPoint";
  if (v instanceof DocumentReference) return "Reference";
  if (Array.isArray(v)) return "Array";
  if (typeof v === "object") return "Map";
  return typeof v; // string, number, boolean
}

function printable(v) {
  if (v instanceof Timestamp) return v.toDate().toLocaleString();
  if (v instanceof GeoPoint) return `(${v.latitude}, ${v.longitude})`;
  if (v instanceof DocumentReference) return v.path;
  return JSON.stringify(v);
}

$("btnTypes").onclick = () => run(
  "setDoc() + getDoc() with every data type",
  'await setDoc(doc(db, "students", uid, "playground", "types"), { ... });\nconst snap = await getDoc(ref);',
  async () => {
    const user = requireUser();
    const ref = doc(db, "students", user.uid, "playground", "types");
    await setDoc(ref, {
      aString: "Hello Firestore",
      aNumber: 42,
      aBoolean: true,
      aNull: null,
      aTimestamp: serverTimestamp(),
      aGeoPoint: new GeoPoint(33.6844, 73.0479),
      anArray: ["db", "nosql", 2026],
      aMap: { city: "Islamabad", zip: 44000 },
      aReference: doc(db, "students", user.uid)
    });
    const snap = await getDoc(ref);
    const data = snap.data();
    return `Path: ${ref.path}\n\n` + Object.keys(data).sort()
      .map(k => `${k.padEnd(12)} ${typeName(data[k]).padEnd(10)} ${printable(data[k])}`).join("\n");
  },
  "typesOut"
);

// =====================================================================
//  LESSON 7 – CRUD
// =====================================================================
function noteFromForm() {
  const user = requireUser();
  const title = $("noteTitle").value.trim();
  if (!title) throw { code: "validation", message: "Please type a title." };
  return {
    title,
    body: $("noteBody").value.trim(),
    tags: $("noteTags").value.split(",").map(t => t.trim().toLowerCase()).filter(Boolean),
    likes: 0,
    ownerUid: user.uid,
    ownerName: user.isAnonymous ? "Guest" : user.email.split("@")[0],
    createdAt: serverTimestamp()
  };
}

function clearNoteForm() { ["noteTitle", "noteBody", "noteTags", "noteCustomId"].forEach(id => ($(id).value = "")); }

$("btnAddDoc").onclick = () => run(
  "addDoc() – created note with auto ID",
  'const ref = await addDoc(collection(db, "notes"), note);',
  async () => {
    const ref = await addDoc(collection(db, "notes"), noteFromForm());
    clearNoteForm();
    $("readId").value = ref.id;
    return `Created document with auto-generated ID:\n${ref.id}\nFull path: ${ref.path}`;
  },
  "crudOut"
);

$("btnSetDoc").onclick = () => run(
  "setDoc() – created/overwrote note with custom ID",
  `await setDoc(doc(db, "notes", "${$("noteCustomId").value.trim()}"), note);`,
  async () => {
    const id = $("noteCustomId").value.trim();
    if (!id) throw { code: "validation", message: "Type a custom document ID." };
    if (id.includes("/")) throw { code: "validation", message: "IDs cannot contain '/'." };
    await setDoc(doc(db, "notes", id), noteFromForm());
    clearNoteForm();
    $("readId").value = id;
    return `Wrote document notes/${id}\n(If it already existed it was completely overwritten.)`;
  },
  "crudOut"
);

$("btnGetDoc").onclick = () => run(
  "getDoc() – read one document",
  `const snap = await getDoc(doc(db, "notes", "${$("readId").value.trim()}"));`,
  async () => {
    requireUser();
    const id = $("readId").value.trim();
    if (!id) throw { code: "validation", message: "Type a document ID." };
    const snap = await getDoc(doc(db, "notes", id));
    if (!snap.exists()) return `snap.exists() === false\nNo document notes/${id}`;
    return { id: snap.id, exists: true, data: toPlain(snap.data()) };
  },
  "crudOut"
);

$("btnGetDocs").onclick = () => run(
  "getDocs() – read whole collection",
  'const all = await getDocs(collection(db, "notes"));',
  async () => {
    requireUser();
    const all = await getDocs(collection(db, "notes"));
    return `${all.size} document(s) in "notes":\n\n` + all.docs.map(d => `• ${d.id}  →  ${d.data().title}`).join("\n");
  },
  "crudOut"
);

/** Convert Firestore special types to readable values for display. */
function toPlain(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) out[k] = v instanceof Timestamp ? v.toDate().toLocaleString() : v;
  return out;
}

// Update / delete helpers used by buttons on each note card
async function likeNote(id) {
  await run("updateDoc() with increment(1)", `await updateDoc(doc(db, "notes", "${id}"), { likes: increment(1) });`,
    () => updateDoc(doc(db, "notes", id), { likes: increment(1) }));
}
async function editNote(id, oldTitle) {
  const title = prompt("New title:", oldTitle);
  if (title === null || !title.trim()) return;
  await run("updateDoc() – change title", `await updateDoc(doc(db, "notes", "${id}"), { title: "${title.trim()}" });`,
    () => updateDoc(doc(db, "notes", id), { title: title.trim() }));
}
async function tagNote(id) {
  await run("updateDoc() with arrayUnion", `await updateDoc(doc(db, "notes", "${id}"), { tags: arrayUnion("exam") });`,
    () => updateDoc(doc(db, "notes", id), { tags: arrayUnion("exam") }));
}
async function removeBody(id) {
  await run("updateDoc() with deleteField", `await updateDoc(doc(db, "notes", "${id}"), { body: deleteField() });`,
    () => updateDoc(doc(db, "notes", id), { body: deleteField() }));
}
async function removeNote(id) {
  if (!confirm(`Delete notes/${id}?`)) return;
  await run("deleteDoc()", `await deleteDoc(doc(db, "notes", "${id}"));`, () => deleteDoc(doc(db, "notes", id)));
}

// =====================================================================
//  LESSON 8 – Queries
// =====================================================================
function formatResults(snap) {
  if (snap.empty) return "0 documents matched.";
  return `${snap.size} document(s):\n\n` + snap.docs.map(d => {
    const n = d.data();
    return `• ${n.title}  [likes: ${n.likes ?? 0}]  tags: ${(n.tags || []).join(", ") || "-"}\n  id: ${d.id}`;
  }).join("\n");
}

$("btnQMine").onclick = () => run(
  "query(where ownerUid ==)",
  'const q = query(collection(db, "notes"), where("ownerUid", "==", uid));\nawait getDocs(q);',
  async () => {
    const user = requireUser();
    const q = query(collection(db, "notes"), where("ownerUid", "==", user.uid));
    return formatResults(await getDocs(q));
  },
  "queryOut"
);

$("btnQTop").onclick = () => run(
  "query(orderBy likes desc, limit 3)",
  'const q = query(collection(db, "notes"), orderBy("likes", "desc"), limit(3));\nawait getDocs(q);',
  async () => {
    requireUser();
    const q = query(collection(db, "notes"), orderBy("likes", "desc"), limit(3));
    return formatResults(await getDocs(q));
  },
  "queryOut"
);

$("btnQTag").onclick = () => run(
  "query(where tags array-contains)",
  `const q = query(collection(db, "notes"), where("tags", "array-contains", "${$("qTag").value.trim().toLowerCase()}"));`,
  async () => {
    requireUser();
    const tag = $("qTag").value.trim().toLowerCase();
    if (!tag) throw { code: "validation", message: "Type a tag." };
    const q = query(collection(db, "notes"), where("tags", "array-contains", tag));
    return formatResults(await getDocs(q));
  },
  "queryOut"
);

// =====================================================================
//  LESSON 9 – Realtime listener
// =====================================================================
$("btnListen").onclick = () => {
  try { requireUser(); } catch (e) { return log("err", explainError(e)); }
  if (unsubscribeNotes) return log("info", "Already listening.");

  const q = query(collection(db, "notes"), orderBy("createdAt", "desc"), limit(20));
  const events = [];

  unsubscribeNotes = onSnapshot(q, (snapshot) => {
    // docChanges() tells you exactly WHAT changed since the last snapshot
    snapshot.docChanges().forEach(change => {
      events.unshift(`${new Date().toLocaleTimeString()}  ${change.type.toUpperCase().padEnd(8)} ${change.doc.id}  "${change.doc.data().title}"` +
        (snapshot.metadata.hasPendingWrites ? "   (local – not yet on server)" : ""));
    });
    show("changesOut", events.slice(0, 30).join("\n") || "(no changes yet)");
    renderBoard(snapshot.docs, snapshot.docChanges());
  }, (err) => {
    log("err", "onSnapshot → " + explainError(err));
    stopListening();
  });

  $("listenState").textContent = "listening live";
  $("listenState").className = "pill on";
  log("ok", "onSnapshot() – listening to notes", 'const unsubscribe = onSnapshot(query(collection(db, "notes"), orderBy("createdAt", "desc"), limit(20)), callback);');
};

function stopListening() {
  if (unsubscribeNotes) {
    unsubscribeNotes();
    unsubscribeNotes = null;
    log("info", "unsubscribe() – stopped listening", "unsubscribe();");
  }
  $("listenState").textContent = "not listening";
  $("listenState").className = "pill off";
}
$("btnUnlisten").onclick = stopListening;

function renderBoard(docs, changes) {
  const board = $("board");
  board.innerHTML = "";
  if (!docs.length) {
    board.innerHTML = '<p class="hint">No notes yet – add one in Lesson 7.</p>';
    return;
  }
  const changedIds = new Set(changes.filter(c => c.type !== "removed").map(c => c.doc.id));

  docs.forEach(d => {
    const n = d.data();
    const mine = currentUser && n.ownerUid === currentUser.uid;
    const card = document.createElement("div");
    card.className = "note-card" + (mine ? " mine" : "") + (changedIds.has(d.id) ? " flash" : "");

    const h = document.createElement("h4");
    h.textContent = n.title;
    const p = document.createElement("p");
    p.textContent = n.body ?? "(body field deleted)";
    const tags = document.createElement("div");
    tags.className = "tags";
    (n.tags || []).forEach(t => { const s = document.createElement("span"); s.textContent = "#" + t; tags.appendChild(s); });
    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = `by ${n.ownerName || "?"}${mine ? " (you)" : ""} · ❤️ ${n.likes ?? 0} · id: ${d.id}`;

    const actions = document.createElement("div");
    actions.className = "actions";
    const btn = (label, fn, cls = "") => {
      const b = document.createElement("button");
      b.className = "mini " + cls;
      b.textContent = label;
      b.onclick = fn;
      actions.appendChild(b);
    };
    btn("❤️ Like", () => likeNote(d.id));
    if (mine) {
      btn("✏️ Edit", () => editNote(d.id, n.title));
      btn("+#exam", () => tagNote(d.id));
      btn("✂ body", () => removeBody(d.id));
      btn("🗑 Delete", () => removeNote(d.id), "danger");
    } else {
      btn("🗑 Try delete", () => removeNote(d.id), "secondary"); // will be denied by the rules
    }

    card.append(h, p, tags, meta, actions);
    board.appendChild(card);
    if (changedIds.has(d.id)) setTimeout(() => card.classList.remove("flash"), 1200);
  });
}

// =====================================================================
//  LESSON 10 – Subcollections: students/{uid}/courses/{code}
// =====================================================================
$("btnAddCourse").onclick = () => run(
  "setDoc() in subcollection students/{uid}/courses",
  `await setDoc(doc(db, "students", uid, "courses", "${$("courseCode").value.trim()}"), { title, credits });`,
  async () => {
    const user = requireUser();
    const code = $("courseCode").value.trim().toUpperCase();
    const title = $("courseTitle").value.trim();
    const credits = Number($("courseCredits").value) || 0;
    if (!code || !title) throw { code: "validation", message: "Enter a course code and title." };
    if (code.includes("/")) throw { code: "validation", message: "Codes cannot contain '/'." };
    await setDoc(doc(db, "students", user.uid, "courses", code), { title, credits, addedAt: serverTimestamp() });
    ["courseCode", "courseTitle", "courseCredits"].forEach(id => ($(id).value = ""));
  }
);

function listenToCourses(uid) {
  if (unsubscribeCourses) unsubscribeCourses();
  unsubscribeCourses = onSnapshot(collection(db, "students", uid, "courses"), (snap) => {
    const list = $("courseList");
    list.innerHTML = "";
    if (snap.empty) { list.innerHTML = '<li class="hint">No courses yet.</li>'; return; }
    let total = 0;
    snap.forEach(d => {
      const c = d.data();
      total += c.credits || 0;
      const li = document.createElement("li");
      li.textContent = `📄 students/${uid.slice(0, 6)}…/courses/${d.id} → ${c.title} (${c.credits} cr) `;
      const del = document.createElement("button");
      del.className = "mini danger";
      del.textContent = "delete";
      del.onclick = () => run("deleteDoc() in subcollection", `await deleteDoc(doc(db, "students", uid, "courses", "${d.id}"));`,
        () => deleteDoc(doc(db, "students", uid, "courses", d.id)));
      li.appendChild(del);
      list.appendChild(li);
    });
    const sum = document.createElement("li");
    sum.innerHTML = `<strong>Total credits: ${total}</strong> (computed in the browser – Firestore has no SUM in onSnapshot)`;
    list.appendChild(sum);
  }, (err) => log("err", "courses listener → " + explainError(err)));
}

// =====================================================================
//  LESSON 11 – Security rules in action (these SHOULD fail)
// =====================================================================
$("btnHackProfile").onclick = () => run(
  "Write to another student's profile",
  'await setDoc(doc(db, "students", "someone-else-uid"), { name: "hacked" });',
  async () => {
    requireUser();
    await setDoc(doc(db, "students", "someone-else-uid"), { name: "hacked" });
    return "⚠️ The write SUCCEEDED – your rules are too open! Publish firestore.rules.";
  },
  "rulesOut"
);

$("btnHackNote").onclick = () => run(
  "Create note pretending to be another user",
  'await addDoc(collection(db, "notes"), { title: "fake", ownerUid: "someone-else-uid" });',
  async () => {
    requireUser();
    await addDoc(collection(db, "notes"), { title: "fake", ownerUid: "someone-else-uid", likes: 0, createdAt: serverTimestamp() });
    return "⚠️ The write SUCCEEDED – your rules are too open! Publish firestore.rules.";
  },
  "rulesOut"
);

$("btnHackSignedOut").onclick = () => run(
  "Read notes while signed out",
  'await getDocs(collection(db, "notes")); // with auth.currentUser === null',
  async () => {
    if (!configured) requireUser();
    if (currentUser) throw { code: "signed-in", message: "Sign out first (Lesson 5), then try again." };
    const snap = await getDocs(collection(db, "notes"));
    return `⚠️ Read ${snap.size} docs while signed out – your rules are too open!`;
  },
  "rulesOut"
);

// =====================================================================
//  Log panel controls
// =====================================================================
$("btnClearLog").onclick = () => ($("log").innerHTML = "");
$("btnToggleLog").onclick = () => {
  const panel = $("logPanel");
  panel.classList.toggle("collapsed");
  $("btnToggleLog").textContent = panel.classList.contains("collapsed") ? "Show" : "Hide";
};
