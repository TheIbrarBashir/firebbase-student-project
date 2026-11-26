# 🔥 Firebase Student Lab

An interactive, single-page web tutorial that teaches students **Firebase**,
**Cloud Firestore**, **Authentication** and **Anonymous sign-in** by doing.

It is written in plain **HTML + CSS + JavaScript**. There is no npm, no build step
and no framework. Every lesson has three parts:

1. **Explanation**: what the concept is and why it exists.
2. **Code**: the exact Firebase code, explained line by line.
3. **▶ Try it box**: buttons that run that code against a real Firebase project.

At the bottom of the screen a **Firebase Console Log** prints every call the page
makes: the code that ran and whether it succeeded or failed. If it failed, it also shows a plain-English hint.

---

## Table of contents

1. [Quick start](#1-quick-start)
2. [Folder structure](#2-folder-structure)
3. [What each file does](#3-what-each-file-does)
4. [Firebase Console setup (one time)](#4-firebase-console-setup-one-time)
5. [How to run](#5-how-to-run)
6. [The lessons](#6-the-lessons)
7. [The database structure](#7-the-database-structure)
8. [Security rules explained](#8-security-rules-explained)
9. [How the code works](#9-how-the-code-works)
10. [Using a different Firebase project](#10-using-a-different-firebase-project)
11. [Troubleshooting](#11-troubleshooting)
12. [Classroom tips](#12-classroom-tips)
13. [Glossary](#13-glossary)

---

## 1. Quick start

```bash
cd firebase-student-lab
python3 -m http.server 5500
```

Open **http://localhost:5500** in Chrome, Edge, Firefox or Safari.

> The page is already connected to the Firebase project **`dbms-4th`**.
> If the "Try it" buttons fail, finish the [Firebase Console setup](#4-firebase-console-setup-one-time) first.

---

## 2. Folder structure

```
firebase-student-lab/
│
├── index.html           ← The page: all 12 lessons, explanations, code samples and "Try it" boxes
├── style.css            ← All the styling (layout, colours, code blocks, notes board, log panel)
├── app.js               ← All the Firebase logic: one small function per concept
├── firebase-config.js   ← Your Firebase project's connection settings
├── firestore.rules      ← Security rules to paste into Firebase Console → Firestore → Rules
└── README.md            ← This file
```

There are only 6 files. Nothing needs to be installed except a way to serve the folder
(Python, which ships with macOS and Linux, or the VS Code Live Server extension).

---

## 3. What each file does

### `index.html`: the lessons
- **Top bar**: the title, plus a badge showing who is signed in (`Not signed in`, `👤 Guest`, or `✉️ email`).
- **Config warning**: a yellow banner that appears only if `firebase-config.js` still has placeholder values.
- **Sidebar**: links that jump to each lesson.
- **12 `<section class="lesson">` blocks**: one per lesson (see [section 6](#6-the-lessons)).
- **Log panel** (`<aside id="logPanel">`): the black console fixed to the bottom of the screen.
- Loads `app.js` as an **ES module** (`<script type="module">`). This is why the folder must be served over `http://` and not opened with a double-click.

Every button has an `id` (e.g. `btnAddDoc`), and `app.js` attaches the code to it.
Buttons marked `data-auth` need a signed-in user.

### `style.css`: the look
| Part | What it styles |
|------|----------------|
| `:root` variables | Colour palette (Firebase orange `#ff9100`) and log panel height |
| `.topbar`, `.sidebar`, `.content` | Page layout: sticky header, sidebar, main column |
| `.lesson`, `.card`, `.note`, `table.compare` | Lesson boxes, info cards, blue tip boxes, comparison tables |
| `pre`, `code` | Dark code blocks |
| `.tree`, `.t-col`, `.t-doc`, `.t-field` | Colour-coded database tree in Lesson 3 (orange = collection, blue = document, green = field) |
| `.tryit` | Dashed orange "Try it" boxes |
| `.board`, `.note-card` | The live notes board in Lesson 9 (your own notes get an orange left border) |
| `.log-panel`, `.log-entry` | Bottom console (green = success, red = error, blue = info) |
| `@media (max-width: 820px)` | Phone/tablet layout: hides the sidebar |

### `app.js`: the Firebase code
Organised in the same order as the lessons:

| Section in `app.js` | What it does |
|---------------------|--------------|
| **1. Imports** | Loads Firebase SDK **v10.12.2** from Google's CDN (`gstatic.com`): `firebase-app`, `firebase-auth`, `firebase-firestore` |
| **Helpers** | `$()` gets an element, `show()` writes output, `log()` adds a console entry |
| **`ERROR_HINTS` / `explainError()`** | Turns error codes like `permission-denied` into plain-English tips |
| **`run(label, code, fn, outId)`** | Wrapper used by every button: runs the action, logs the code, catches errors |
| **2. Initialise** | `initializeApp()`, `getAuth()`, `getFirestore()`; detects a missing config |
| **Lesson 3** | Path analyser: counts path segments to tell a collection from a document (no network) |
| **Lessons 5 & 6** | Sign up, sign in, sign out, anonymous sign-in, `linkWithCredential()` upgrade, `saveStudentProfile()`, `renderUser()`, `onAuthStateChanged()` |
| **Lesson 4** | Writes one value of every Firestore type, reads them back, prints each one's type |
| **Lesson 7** | `addDoc`, `setDoc`, `getDoc`, `getDocs`, plus update/delete helpers (`likeNote`, `editNote`, `tagNote`, `removeBody`, `removeNote`) |
| **Lesson 8** | Three example queries: `where ==`, `orderBy + limit`, `array-contains` |
| **Lesson 9** | `onSnapshot` listener, `docChanges()` event log, `renderBoard()` draws the note cards |
| **Lesson 10** | Adds courses to the `students/{uid}/courses` subcollection and lists them live |
| **Lesson 11** | Three "hack" buttons that **should** be blocked by the rules |
| **Log panel** | Clear / Hide buttons |

### `firebase-config.js`: the connection settings
Exports one object, `firebaseConfig`, copied from
*Firebase Console → Project settings → Your apps → SDK setup and configuration*.

```js
export const firebaseConfig = {
  apiKey: "...",
  authDomain: "dbms-4th.firebaseapp.com",
  projectId: "dbms-4th",
  ...
};
```

> **Is the `apiKey` a secret?** No. It only tells Google *which project* to talk to.
> Your data is protected by **Security Rules**, not by hiding this key.

The Firebase Console snippet uses `import ... from "firebase/app"`, which needs npm and a bundler.
This lab loads the same SDK from the CDN instead, so this file only holds the config.

### `firestore.rules`: who may read and write what
Server-side rules that Firestore checks on **every** request. They are **not** applied
automatically: you paste them into the console (see below). [Section 8](#8-security-rules-explained) explains them line by line.

---

## 4. Firebase Console setup (one time)

Open <https://console.firebase.google.com> and select the project **dbms-4th**
(check the name at the top-left).

| Step | Where | What to do |
|------|-------|------------|
| 1 | **Build → Authentication** | Click **Get started** (only the first time) |
| 2 | Authentication → **Sign-in method** | Enable **Email/Password** → Save |
| 3 | Authentication → **Sign-in method** | Enable **Anonymous** → Save |
| 4 | **Build → Firestore Database** | **Create database** → choose a location → *production mode* |
| 5 | Firestore → **Rules** tab | Delete everything, paste the contents of `firestore.rules`, click **Publish** |

✅ **How to check it worked:** sign out, then click **"Read notes while signed out"** in Lesson 11.
It must say `permission-denied`. If it says "Read 0 docs… rules are too open", step 5 isn't done.

---

## 5. How to run

The page uses JavaScript **modules**, and browsers block these on `file://` pages.
So you need a small local web server. Choose one option:

**Option A: Python (built into macOS and Linux)**
```bash
cd /path/to/firebase-student-lab
python3 -m http.server 5500
```
Then open <http://localhost:5500>. Press `Ctrl + C` to stop the server.

**Option B: VS Code**
Install the **Live Server** extension, right-click `index.html` → **Open with Live Server**.

**Option C: Node.js**
```bash
npx serve firebase-student-lab
```

> `localhost` is allowed by Firebase Auth by default. If you host the page somewhere else
> (e.g. GitHub Pages or Firebase Hosting), add that domain under
> *Authentication → Settings → Authorized domains*.

---

## 6. The lessons

| # | Lesson | What students learn | Try it box |
|---|--------|---------------------|------------|
| 1 | **What is Firebase?** | Auth, Firestore and Security Rules; a SQL ↔ NoSQL comparison table (table = collection, row = document, column = field, primary key = document ID) | – |
| 2 | **Project setup** | Creating a project, `initializeApp`, `getAuth`, `getFirestore`, why the API key isn't secret | Connection status |
| 3 | **Collections & documents** | The Collection → Document → Collection tree, document IDs, the 1 MiB limit, odd/even path rule, references | Path analyser |
| 4 | **Data types** | String, Number, Boolean, Null, Timestamp, GeoPoint, Array, Map, Reference | Write all types and read them back with their type names |
| 5 | **Authentication** | Sign up / sign in / sign out, `onAuthStateChanged`, the `User` object and `uid`, session persistence | Email + password form, live User object |
| 6 | **Anonymous sign-in** | Guest accounts, `isAnonymous`, risks, upgrading with `linkWithCredential` (same uid!) | Guest login + upgrade |
| 7 | **CRUD** | `addDoc` vs `setDoc` vs `setDoc({merge:true})`, `getDoc`/`getDocs`, `updateDoc`, `increment`, `arrayUnion`/`arrayRemove`, `deleteField`, `deleteDoc` | Class notes form |
| 8 | **Queries** | `query`, `where`, `orderBy`, `limit`, operators, composite indexes | My notes / Top 3 by likes / By tag |
| 9 | **Realtime listeners** | `onSnapshot`, `docChanges()` (`added` / `modified` / `removed`), `hasPendingWrites`, unsubscribe | Live notes board |
| 10 | **Subcollections** | One-to-many without JOINs, subcollection vs array, `collectionGroup` | My courses |
| 11 | **Security rules** | `request.auth`, `resource.data`, `request.resource.data`, validation, `diff().affectedKeys()` | 3 "hack" attempts that should be denied |
| 12 | **Cheat sheet & exercises** | One-line summary of every API and 7 practice exercises | – |

**Suggested order for students:** read Lessons 1–3 → sign in (Lesson 5 or 6) → do Lessons 4, 7–11.

---

## 7. The database structure

```
📁 students                          (collection)
 └─ 📄 {uid}                         (document, ID = the user's Firebase uid)
      ├─ uid:            "2CZHOn..."
      ├─ name:           "ali" | "Guest"
      ├─ email:          "ali@x.com" | null
      ├─ isAnonymous:    true | false
      ├─ accountCreated: "Tue, 24 Nov 2026 ..."
      ├─ lastLogin:      Timestamp
      │
      ├─ 📁 courses                  (subcollection – Lesson 10)
      │    └─ 📄 CS-401              (ID = course code)
      │         ├─ title:   "ADBMS"
      │         ├─ credits: 3
      │         └─ addedAt: Timestamp
      │
      └─ 📁 playground               (subcollection – Lesson 4)
           └─ 📄 types               (one field of every data type)

📁 notes                             (collection – shared class board)
 └─ 📄 {auto-ID or custom ID}
      ├─ title:      "Firestore is NoSQL"
      ├─ body:       "..."
      ├─ tags:       ["db", "nosql"]
      ├─ likes:      0
      ├─ ownerUid:   "{uid of the author}"
      ├─ ownerName:  "ali" | "Guest"
      └─ createdAt:  Timestamp
```

- `students/{uid}` is created or updated automatically **every time someone signs in** (`setDoc` with `merge: true`).
- You can watch all of this appear in *Firebase Console → Firestore Database → Data*.

---

## 8. Security rules explained

```
match /students/{uid} {
  allow read:  if request.auth != null;                          // any signed-in user can read profiles
  allow write: if request.auth != null && request.auth.uid == uid; // only YOU can write YOUR profile

  match /{sub=**} {                                              // every subcollection under your profile
    allow read, write: if request.auth != null && request.auth.uid == uid;
  }
}

match /notes/{noteId} {
  allow read: if request.auth != null;                           // signed-in users can read notes

  allow create: if request.auth != null
                && request.resource.data.ownerUid == request.auth.uid   // can't pretend to be someone else
                && request.resource.data.title is string                // title must be text
                && request.resource.data.title.size() <= 100;           // max 100 characters

  allow update, delete: if request.auth != null
                        && resource.data.ownerUid == request.auth.uid;  // owner can edit/delete

  allow update: if request.auth != null
                && request.resource.data.diff(resource.data)
                     .affectedKeys().hasOnly(['likes']);                // others may ONLY change "likes"
}
```

| Keyword | Meaning |
|---------|---------|
| `request.auth` | The signed-in user (`null` if signed out). `request.auth.uid` is their uid |
| `resource.data` | The document **as it is now** in the database |
| `request.resource.data` | The document **as it would be after** this write |
| `{uid}`, `{noteId}` | Wildcards: they capture that part of the path into a variable |
| `{sub=**}` | Recursive wildcard: matches every path below this point |
| Multiple `allow` lines | Combined with **OR**: if any one allows the request, it is allowed |

What the rules allow and block:

| Action | Owner | Other signed-in user | Signed out |
|--------|:-----:|:--------------------:|:----------:|
| Read notes / profiles | ✅ | ✅ | ❌ |
| Create a note as yourself | ✅ | ✅ | ❌ |
| Create a note with someone else's `ownerUid` | – | ❌ | ❌ |
| Edit / delete a note | ✅ | ❌ | ❌ |
| Like a note (change only `likes`) | ✅ | ✅ | ❌ |
| Write to a profile or its courses | ✅ own | ❌ | ❌ |

> ⚠️ Never publish `allow read, write: if true;` ("test mode"). Anyone on the internet could read or delete everything.

---

## 9. How the code works

### Page load
```
index.html loads app.js (module)
   → imports firebase-config.js
   → initializeApp(config) → getAuth() → getFirestore()
   → onAuthStateChanged() starts watching for sign-in/out
```

### When a user signs in (email or anonymous)
```
onAuthStateChanged(user)
   → renderUser(user)            update the badge and the User object box
   → saveStudentProfile(user)    setDoc(students/{uid}, {...}, {merge:true})
   → listenToCourses(uid)        onSnapshot(students/{uid}/courses)
```

### When any "Try it" button is clicked
```
button.onclick → run(label, codeText, asyncFunction, outputBoxId)
   ├─ success → green log entry + result in the output box
   └─ error   → red log entry + plain-English hint from ERROR_HINTS
```

### Safety
- All user text is inserted with `textContent` (never `innerHTML`), so notes can't inject HTML or scripts.
- Passwords are never printed in the log (shown as `••••••`).

---

## 10. Using a different Firebase project

1. Create a project at <https://console.firebase.google.com>.
2. Click the **`</>` Web** icon to register an app and copy the `firebaseConfig` object.
3. Replace the object in `firebase-config.js` (keep `export const firebaseConfig = { ... };`).
4. Do the [Console setup](#4-firebase-console-setup-one-time) for the new project.
5. Refresh the page. Lesson 2 should show `✅ Connected to project "<your-project-id>"`.

Each student can use **their own** project this way, or the whole class can share one
(useful for the realtime demo).

---

## 11. Troubleshooting

| Error / symptom | Cause | Fix |
|-----------------|-------|-----|
| Blank page, console says *CORS* or *Failed to load module* | Opened with `file://` | Run a local server ([section 5](#5-how-to-run)) |
| Yellow "Firebase is not configured" banner | Placeholder values in `firebase-config.js` | Paste your real config |
| `auth/admin-restricted-operation` | Anonymous sign-in is disabled | Enable **Anonymous** in Authentication → Sign-in method |
| `auth/operation-not-allowed` | Email/Password is disabled | Enable **Email/Password** |
| `auth/configuration-not-found` | Authentication never started | Authentication → **Get started** |
| `auth/email-already-in-use` | Account exists | Use **Sign in** instead of Sign up |
| `auth/invalid-credential` | Wrong email or password | Check them |
| `auth/weak-password` | Password under 6 characters | Use a longer one |
| `auth/unauthorized-domain` | Hosted on a domain Firebase doesn't know | Add it in Authentication → Settings → Authorized domains |
| `permission-denied` | Blocked by Security Rules | Expected for Lesson 11 hacks; otherwise check you're signed in and own the doc |
| `failed-precondition` + a link | Query needs a composite index | Click the link in the error, wait 1–2 minutes |
| `not-found` on update | `updateDoc` on a document that doesn't exist | Use `setDoc` instead, or check the ID |
| Lesson 11 hacks **succeed** | Rules not published | Paste `firestore.rules` → **Publish** |
| Anonymous user gets a new uid each time | You signed out, so the guest account was discarded | Expected behaviour (see Lesson 6) |

Tip: the browser's DevTools console (`F12`) also shows the full error objects.

---

## 12. Classroom tips

- **Realtime demo:** open the page in two windows (or on two laptops using the same project), click
  *Start listening* in Lesson 9 in both, and add or like notes in one. The other updates instantly.
- **Show the backend:** keep *Firebase Console → Firestore → Data* open beside the page so students
  see documents and subcollections appear as they click.
- **Rules demo:** use Lesson 11 to show that security lives on the server: the browser *tries*, Firestore *refuses*.
- **Guest upgrade:** sign in anonymously, add a note, then upgrade to email in Lesson 6.
  The uid stays the same, and so do the note's `ownerUid` and all the data.
- **Exercises:** Lesson 12 has 7 exercises, from easy (find your document in the console)
  to harder (write a new rule, create a composite index).

---

## 13. Glossary

| Term | Meaning |
|------|---------|
| **Firebase** | Google's backend-as-a-service platform (database, auth, hosting, storage, …) |
| **Cloud Firestore** | Firebase's NoSQL document database |
| **Collection** | A group of documents (like a table) |
| **Document** | One record of key–value fields (like a row / JSON object), max 1 MiB |
| **Field** | One key–value pair inside a document |
| **Document ID** | A document's unique name within its collection (auto or custom) |
| **Subcollection** | A collection that lives inside a document |
| **Reference** | A pointer to a document or collection path (`doc()`, `collection()`) |
| **Snapshot** | The data returned by a read (`getDoc`, `getDocs`, `onSnapshot`) |
| **Query** | A filtered/sorted read of one collection |
| **Index** | A structure Firestore uses to answer queries quickly |
| **uid** | The permanent unique ID Firebase Auth gives each user |
| **Anonymous auth** | A real Firebase user with no email/password, which can be upgraded later |
| **Security Rules** | Server-side conditions that allow or deny every read and write |
| **SDK** | Software Development Kit: the Firebase JavaScript library |
| **Modular SDK (v9+)** | The function-based Firebase API used here (`getDoc(ref)` instead of `ref.get()`) |
