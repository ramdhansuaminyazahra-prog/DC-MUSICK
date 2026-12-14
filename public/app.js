const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));
const decode = (s) => new DOMParser().parseFromString(s, "text/html").documentElement.textContent;
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const ICON = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
  prev: '<svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zM9.5 12 18 6v12z"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M16 6h2v12h-2zM6 6l8.5 6L6 18z"/></svg>',
};

// Deteksi HP kentang: efek berat otomatis dimatikan
const LITE =
  (navigator.hardwareConcurrency || 4) <= 4 ||
  (navigator.deviceMemory || 4) <= 2 ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;
if (LITE) document.documentElement.classList.add("lite");

const S = {
  queue: [], index: -1, ready: false, pending: null, playing: false,
  liked: JSON.parse(localStorage.getItem("liked") || "[]"),
};
const lists = { search: [], library: [] };
let dragged = false;

/* ---------- YouTube player ---------- */
let yt;
window.onYouTubeIframeAPIReady = () => {
  yt = new YT.Player("yt", {
    height: "1",
    width: "1",
    playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
    events: {
      onReady() {
        S.ready = true;
        if (S.pending) { yt.loadVideoById(S.pending); S.pending = null; }
      },
      onStateChange(e) {
        if (e.data === YT.PlayerState.ENDED) next();
        setPlaying(e.data === YT.PlayerState.PLAYING);
      },
    },
  });
};

function playAt(list, i) {
  const t = list[i];
  if (!t) return;
  S.queue = list;
  S.index = i;
  $("#pTitle").textContent = t.title;
  $("#pArtist").textContent = t.artist;
  const img = $("#pThumb");
  img.src = t.thumb;
  img.hidden = false;
  paintHeart();
  if (S.ready) yt.loadVideoById(t.id);
  else S.pending = t.id;
}

function next() { if (S.index < S.queue.length - 1) playAt(S.queue, S.index + 1); }
function prev() { if (S.index > 0) playAt(S.queue, S.index - 1); }

function setPlaying(p) {
  S.playing = p;
  const b = $("#playBtn");
  b.innerHTML = p ? ICON.pause : ICON.play;
  b.classList.toggle("pulse", p);
  $("#pThumb").classList.toggle("spin", p);
}

const isLiked = (id) => S.liked.some((t) => t.id === id);

function paintHeart() {
  const t = S.queue[S.index];
  const liked = !!t && isLiked(t.id);
  const b = $("#heart");
  b.classList.toggle("on", liked);
  b.textContent = liked ? "♥" : "♡";
}

/* ---------- Progres & seek ---------- */
setInterval(() => {
  if (!S.ready || !S.playing) return;
  const d = yt.getDuration();
  const c = yt.getCurrentTime();
  if (!d) return;
  $("#seek").value = (c / d) * 100;
  $("#tNow").textContent = fmt(c);
  $("#tAll").textContent = fmt(d);
}, 500);

$("#seek").addEventListener("input", (e) => {
  if (!S.ready) return;
  yt.seekTo((yt.getDuration() * e.target.value) / 100, true);
});

/* ---------- Kontrol ---------- */
$("#playBtn").addEventListener("click", () => {
  if (!S.ready || S.index < 0) return;
  S.playing ? yt.pauseVideo() : yt.playVideo();
});
$("#prevBtn").addEventListener("click", prev);
$("#nextBtn").addEventListener("click", next);

$("#heart").addEventListener("click", () => {
  const t = S.queue[S.index];
  if (!t) return;
  const i = S.liked.findIndex((x) => x.id === t.id);
  if (i >= 0) S.liked.splice(i, 1);
  else S.liked.push({ id: t.id, title: t.title, artist: t.artist, thumb: t.thumb });
  localStorage.setItem("liked", JSON.stringify(S.liked));
  paintHeart();
});

/* ---------- Navigasi ---------- */
function show(name) {
  $$(".view").forEach((v) => v.classList.toggle("hidden", v.id !== "view-" + name));
  $$("[data-nav]").forEach((b) => b.classList.toggle("active", b.dataset.nav === name));
  if (name === "library") renderLibrary();
}
$$("[data-nav]").forEach((b) => b.addEventListener("click", () => show(b.dataset.nav)));

/* ---------- Pencarian lewat backend (/api/search) ---------- */
async function ytSearch(q) {
  const r = await fetch("/api/search?q=" + encodeURIComponent(q));
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    throw new Error(
      d.error?.message ||
      "Pencarian belum aktif. Jalankan website di Cloudflare Pages dengan API key sudah diisi."
    );
  }
  return d.items.map((t) => ({ ...t, title: decode(t.title), artist: decode(t.artist) }));
}

function cards(list, key) {
  lists[key] = list;
  return list.map((t, i) => `
    <button class="card glass" data-list="${key}" data-i="${i}" style="--d:${Math.min(i, 12) * 45}ms">
      <div class="thumb">
        <img loading="lazy" src="${esc(t.thumb)}" alt="">
        <span class="fab">${ICON.play}</span>
      </div>
      <div class="ctitle">${esc(t.title)}</div>
      <div class="cartist">${esc(t.artist)}</div>
    </button>`).join("");
}

const skeleton = (n) => Array.from({ length: n }, () => `
  <div class="skel"><div class="skel-thumb"></div><div class="skel-line"></div><div class="skel-line short"></div></div>`).join("");

/* ---------- Beranda ---------- */
const SECTIONS = [
  ["Lagi populer", "top hits 2026"],
  ["Musik Indonesia", "lagu indonesia terpopuler"],
  ["Lofi untuk fokus", "lofi hip hop chill beats"],
  ["Rock klasik", "classic rock greatest hits"],
];

async function loadHome() {
  const root = $("#view-home");
  root.insertAdjacentHTML("beforeend", SECTIONS.map(([title], i) =>
    `<h2>${esc(title)}</h2><div class="row" id="row${i}">${skeleton(5)}</div>`
  ).join(""));

  const res = await Promise.allSettled(SECTIONS.map(([, q]) => ytSearch(q)));
  res.forEach((r, i) => {
    const row = $("#row" + i);
    if (r.status === "fulfilled") {
      row.innerHTML = r.value.length
        ? cards(r.value, "h" + i)
        : `<div class="msg glass">Tidak ada lagu untuk bagian ini.</div>`;
    } else {
      row.innerHTML = `<div class="msg glass">${esc(r.reason.message)}</div>`;
    }
  });
  enableDrag();
}

/* ---------- Cari ---------- */
async function runSearch(q) {
  const box = $("#results");
  box.innerHTML = skeleton(8);
  try {
    const list = await ytSearch(q);
    box.innerHTML = list.length
      ? cards(list, "search")
      : `<div class="msg glass">Tidak ada hasil untuk “${esc(q)}”.</div>`;
  } catch (e) {
    box.innerHTML = `<div class="msg glass">${esc(e.message)}</div>`;
  }
}

$("#searchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const q = $("#q").value.trim();
  if (!q) return;
  show("search");
  runSearch(q);
});

/* ---------- Koleksi ---------- */
function renderLibrary() {
  lists.library = S.liked;
  $("#library").innerHTML = S.liked.length
    ? cards(S.liked, "library")
    : `<div class="msg glass">Belum ada lagu. Tekan ♡ saat lagu diputar untuk menyimpannya.</div>`;
}

/* ---------- Klik kartu ---------- */
document.addEventListener("click", (e) => {
  const c = e.target.closest(".card");
  if (!c) return;
  if (dragged) { dragged = false; return; } // abaikan klik setelah geser
  const list = lists[c.dataset.list];
  if (list) playAt(list.slice(), Number(c.dataset.i));
});

/* ---------- Geser carousel dengan mouse ---------- */
function enableDrag() {
  $$(".row").forEach((el) => {
    if (el.dataset.drag) return;
    el.dataset.drag = "1";
    let down = false, sx = 0, sl = 0;
    el.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") return;
      down = true; dragged = false;
      sx = e.clientX; sl = el.scrollLeft;
      el.classList.add("drag");
    });
    el.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (Math.abs(dx) > 6) dragged = true;
      el.scrollLeft = sl - dx;
    });
    const up = () => { down = false; el.classList.remove("drag"); };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointerleave", up);
  });
}

/* ---------- Efek 3D ringan (hanya perangkat kuat) ---------- */
if (!LITE) {
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const c = e.target.closest?.(".card");
    if (!c) return;
    const r = c.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    c.style.transform = `perspective(700px) rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 10).toFixed(2)}deg)`;
  }, { passive: true });

  document.addEventListener("pointerout", (e) => {
    const c = e.target.closest?.(".card");
    if (c && !c.contains(e.relatedTarget)) c.style.transform = "";
  });
}

/* ---------- Mulai ---------- */
$("#playBtn").innerHTML = ICON.play;
$("#prevBtn").innerHTML = ICON.prev;
$("#nextBtn").innerHTML = ICON.next;
loadHome();
