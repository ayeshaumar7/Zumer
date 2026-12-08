/* ===== 1. FIREBASE CONFIG ===== */
const CFG = { apiKey:" AIzaSyAm1yYhk4HxFvSRzM8MdZhO2ibfX-kXGsg", authDomain: "zumer-bookclub.firebaseapp.com", projectId: "zumer-bookclub",appId: "1:860498491926:web:953de140854c61bb461337" };

/* ===== 2. ZUMER'S CLIENT WRITER EMAIL ===== */
export const ZUMER_EMAIL = "writer.zumer@gmail.com";

export const GENRES = [
  { slug: "psychological-thriller", name: "Psychological Thriller", note: "Minds that don't tell the whole truth" },
  { slug: "short-stories", name: "Short Stories", note: "Quiet moments, finished in one sitting" },
  { slug: "my-stories-quotes", name: "Quotes from Stories", note: "Fragments from Zumer's notebook" },
  { slug: "non-fiction", name: "Non-Fiction", note: "Real thoughts, written plainly" }
];

const SAMPLE = [];

export const isZumer = u => !!u && u.email?.toLowerCase() === ZUMER_EMAIL.toLowerCase();
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const gname = slug => (GENRES.find(g => g.slug === slug) || {}).name || "";
export const toast = t => { const e = document.getElementById("toast"); if (!e) return; e.textContent = t; e.className = "show"; setTimeout(() => e.className = "", 3200); };
export const storyCard = s => `<a class="card" href="read.html?story=${s.id}"><small>${esc(gname(s.genre))}</small><h3>${esc(s.title)}</h3><p>${esc(s.summary || "")}</p><span>${(s.chapters || []).length} chapter${(s.chapters || []).length === 1 ? "" : "s"} · by Zumer</span></a>`;

/* Sticky Header with Search Input & Clean ZUMER Logo */
const put = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
put("hdr", `<header class="bar">
  <a href="index.html" class="brand">ZUMER</a>
  <nav><a href="index.html#home">Home</a><a href="index.html#stories">Stories</a><a href="index.html#about">About</a><a href="index.html#contact">Contact</a></nav>
  <form class="hsearch" action="read.html" method="GET">
    <input name="q" type="search" placeholder="Search stories..." aria-label="Search stories" required>
  </form>
  <div class="who" id="who"></div>
  <button class="burger" id="burger" aria-label="Menu" aria-expanded="false">☰</button>
</header>`);

put("ftr", `<footer>
  <div class="foot">
    <div>
      <p class="brand">ZUMER</p>
      <p class="mute">Unspoken truths, stories that stay.</p>
    </div>
    <div>
      <h4>Explore</h4>
      <a href="index.html#stories">Stories</a>
      <a href="index.html#about">About Zumer</a>
      <a href="index.html#contact">Contact</a>
    </div>
    <div>
      <h4>Members</h4>
      <a href="login.html?signup=1">Join the book club</a>
      <a href="login.html">Log in</a>
      <a href="admin.html">Writer sign in</a>
    </div>
  </div>
  <div class="foot-bottom">
    <p class="small mute">© ${new Date().getFullYear()} Zumer. All rights reserved. Unauthorized reproduction prohibited.</p>
    <div style="display: flex; gap: 1.5rem;">
      <a href="#" class="small mute" onclick="alert('Privacy Policy: All reader accounts and messages are securely stored.'); return false;">Privacy Policy</a>
      <a href="#" class="small mute" onclick="alert('Terms: All stories written by Zumer are protected under copyright law.'); return false;">Terms of Use</a>
    </div>
  </div>
</footer>`);

const bar = document.querySelector(".bar");
const burger = document.getElementById("burger");
burger?.addEventListener("click", () => {
  const open = bar.classList.toggle("open");
  burger.setAttribute("aria-expanded", open);
  burger.textContent = open ? "✕" : "☰";
});
bar?.querySelectorAll("nav a").forEach(a => a.addEventListener("click", () => {
  bar.classList.remove("open");
  if (burger) { burger.setAttribute("aria-expanded", "false"); burger.textContent = "☰"; }
}));

const guest = '<a class="btn sm" href="login.html">Log in</a><a class="btn sm red" href="login.html?signup=1">Sign up</a>';
put("who", guest);

/* Firebase & LocalStorage Full Auth + Database Fallback */
export let auth = null, db = null, ready = false, isLocalMode = false;
export const F = {};

function initLocalBackend() {
  ready = true;
  isLocalMode = true;
  auth = { local: true };
  db = { local: true };

  const listeners = [];
  const getCurrentUser = () => {
    const raw = localStorage.getItem("zumer_current_user");
    return raw ? JSON.parse(raw) : null;
  };

  const notifyAuth = () => {
    const u = getCurrentUser();
    put("who", u
      ? `${isZumer(u) ? '<a class="btn sm red" href="admin.html">Studio</a>' : `<span class="small mute">Hi, ${esc(u.displayName || "reader")}</span>`}<button class="btn sm" id="out">Log out</button>`
      : guest);
    document.getElementById("out")?.addEventListener("click", () => {
      F.signOut(auth);
      toast("Logged out successfully.");
      setTimeout(() => location.href = "index.html", 500);
    });
    listeners.forEach(fn => fn(u));
  };

  F.onAuthStateChanged = (a, cb) => {
    listeners.push(cb);
    cb(getCurrentUser());
  };

  F.createUserWithEmailAndPassword = async (a, email, pw) => {
    const cleanEmail = email.trim().toLowerCase();
    let users = JSON.parse(localStorage.getItem("zumer_users") || "[]");
    if (users.find(u => u.email === cleanEmail)) throw { code: "auth/email-already-in-use" };
    if (!cleanEmail || !cleanEmail.includes("@")) throw { code: "auth/invalid-email" };
    if (pw.length < 6) throw { code: "auth/weak-password" };
    const newUser = { uid: "user_" + Date.now(), email: cleanEmail, displayName: cleanEmail.split("@")[0] };
    users.push({ ...newUser, pw });
    localStorage.setItem("zumer_users", JSON.stringify(users));
    localStorage.setItem("zumer_current_user", JSON.stringify(newUser));
    notifyAuth();
    return { user: newUser };
  };

  F.signInWithEmailAndPassword = async (a, email, pw) => {
    const cleanEmail = email.trim().toLowerCase();
    let users = JSON.parse(localStorage.getItem("zumer_users") || "[]");
    if (cleanEmail === ZUMER_EMAIL.toLowerCase() && !users.find(u => u.email === cleanEmail)) {
      users.push({ uid: "writer_admin", email: cleanEmail, pw: pw, displayName: "Zumer" });
      localStorage.setItem("zumer_users", JSON.stringify(users));
    }
    const found = users.find(u => u.email === cleanEmail && u.pw === pw);
    if (!found) throw { code: "auth/invalid-credential" };
    const sessionUser = { uid: found.uid, email: found.email, displayName: found.displayName };
    localStorage.setItem("zumer_current_user", JSON.stringify(sessionUser));
    notifyAuth();
    return { user: sessionUser };
  };

  F.signOut = async () => {
    localStorage.removeItem("zumer_current_user");
    notifyAuth();
  };

  F.updateProfile = async (u, { displayName }) => {
    let users = JSON.parse(localStorage.getItem("zumer_users") || "[]");
    const idx = users.findIndex(x => x.email === u.email);
    if (idx >= 0) {
      users[idx].displayName = displayName;
      localStorage.setItem("zumer_users", JSON.stringify(users));
    }
    u.displayName = displayName;
    localStorage.setItem("zumer_current_user", JSON.stringify(u));
    notifyAuth();
  };

  /* Local Database (Stories, Messages, Members) */
  const readStore = col => JSON.parse(localStorage.getItem("zumer_db_" + col) || "[]");
  const writeStore = (col, arr) => localStorage.setItem("zumer_db_" + col, JSON.stringify(arr));

  F.collection = (d, name) => ({ name });
  F.doc = (d, name, id) => ({ name, id });
  F.orderBy = () => ({});
  F.query = col => col;
  F.serverTimestamp = () => new Date().toISOString();
  F.arrayUnion = val => ({ __arrayUnion: val });

  F.getDocs = async q => {
    const items = readStore(q.name);
    return {
      size: items.length,
      docs: items.map(item => ({ id: item.id, data: () => item }))
    };
  };

  F.addDoc = async (col, data) => {
    const items = readStore(col.name);
    const id = col.name + "_" + Date.now();
    items.unshift({ id, ...data });
    writeStore(col.name, items);
    return { id };
  };

  F.setDoc = async (ref, data) => {
    const items = readStore(ref.name);
    const idx = items.findIndex(x => x.id === ref.id);
    if (idx >= 0) items[idx] = { id: ref.id, ...data };
    else items.unshift({ id: ref.id, ...data });
    writeStore(ref.name, items);
  };

  F.updateDoc = async (ref, updates) => {
    const items = readStore(ref.name);
    const idx = items.findIndex(x => x.id === ref.id);
    if (idx >= 0) {
      for (const [k, v] of Object.entries(updates)) {
        if (v && v.__arrayUnion) {
          items[idx][k] = [...(items[idx][k] || []), v.__arrayUnion];
        } else {
          items[idx][k] = v;
        }
      }
      writeStore(ref.name, items);
    }
  };

  F.deleteDoc = async ref => {
    const items = readStore(ref.name).filter(x => x.id !== ref.id);
    writeStore(ref.name, items);
  };

  notifyAuth();
}

try {
  if (!CFG.apiKey.startsWith("PASTE")) {
    const B = "https://www.gstatic.com/firebasejs/10.12.2/";
    const [a, au, fs] = await Promise.all([import(B + "firebase-app.js"), import(B + "firebase-auth.js"), import(B + "firebase-firestore.js")]);
    const app = a.initializeApp(CFG);
    auth = au.getAuth(app); db = fs.getFirestore(app);
    Object.assign(F, au, fs); ready = true;
    F.onAuthStateChanged(auth, u => {
      put("who", u
        ? `${isZumer(u) ? '<a class="btn sm red" href="admin.html">Studio</a>' : `<span class="small mute">Hi, ${esc(u.displayName || "reader")}</span>`}<button class="btn sm" id="out">Log out</button>`
        : guest);
      document.getElementById("out")?.addEventListener("click", () => F.signOut(auth));
    });
  } else {
    initLocalBackend();
  }
} catch (e) {
  initLocalBackend();
}

export const loadStories = async () => {
  if (!ready) return SAMPLE;
  const snap = await F.getDocs(F.query(F.collection(db, "stories"), F.orderBy("createdAt", "desc")));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};
