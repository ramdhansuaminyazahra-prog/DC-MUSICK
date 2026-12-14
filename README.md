# Glass Music

Website pemutar musik bertema liquid glass. Ringan, berjalan sebagai situs statis, dan cocok untuk GitHub Pages.

## Fitur

- Tampilan liquid glass dengan blur dan kilau tepi
- Tombol putar yang berdenyut saat musik berjalan
- Carousel bisa digeser dengan sentuhan atau mouse
- Efek 3D ringan pada kartu (otomatis mati di HP lemah)
- Pencarian lagu dan koleksi favorit (tersimpan di browser)

## Struktur file

```
glass-music/
├── index.html   # halaman utama
├── style.css    # tampilan liquid glass
├── app.js       # logika pemutar, pencarian, dan interaksi
├── config.js    # tempat API key
└── README.md
```

## Memasang API key

API key **tidak** disimpan di kode. Key dipasang sebagai environment variable `YOUTUBE_API_KEY` di Cloudflare Pages (lihat bagian Cloudflare di bawah). Cara membuat key:

1. Buka https://console.cloud.google.com, lalu buat project baru.
2. Aktifkan **YouTube Data API v3** di menu Library.
3. Buat key di Credentials → Create credentials → API key.

## Upload ke GitHub (opsional, sebagai sumber untuk Cloudflare)

Jalankan di terminal dari dalam folder `glass-music`:

```bash
git init
git add .
git commit -m "Initial commit: Glass Music"
git branch -M main
git remote add origin https://github.com/USERNAME/glass-music.git
git push -u origin main
```

Ganti `USERNAME` dengan username GitHub kamu. Repository kosong `glass-music` harus sudah dibuat dulu di github.com/new.

Lalu aktifkan Pages:

1. Buka repository → **Settings** → **Pages**.
2. Di bagian Source pilih **Deploy from a branch**.
3. Pilih branch **main** dan folder **/ (root)**, lalu klik **Save**.
4. Tunggu 1 sampai 2 menit. Situs akan tersedia di `https://USERNAME.github.io/glass-music/`.

## Menjalankan di komputer

Buka `index.html` langsung di browser, atau jalankan server sederhana:

```bash
python3 -m http.server 8000
```

Lalu buka http://localhost:8000.

## Hosting di Cloudflare Pages (disarankan, API key aman)

Semua file website ada di folder `public/`. Folder `functions/` berada di dalam `public/` agar ikut terdeploy.

Struktur:
```
glass-music-pages/
├── public/
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   ├── config.js
│   └── functions/api/search.js
└── README.md
```

1. Upload seluruh isi `glass-music-pages` ke repository GitHub (atau langsung ke root repository).
2. Buka https://dash.cloudflare.com → **Workers & Pages → Create → Pages → Connect to Git**. Pilih **Pages**, bukan Workers.
3. Framework preset: **None**. Build command: **kosongkan**. Build output directory: **public**.
4. Klik **Save and Deploy**. Tidak perlu deploy command apa pun.
5. Setelah deploy berhasil, buka **Settings → Environment variables**, tambahkan `YOUTUBE_API_KEY`, pilih **Encrypt**, lalu klik **Retry deployment**.
6. Website aktif di `https://NAMA-PROJECT.pages.dev`. Endpoint pencarian ada di `/api/search?q=...`.

Di Google Cloud, pilih **Application restrictions: None** dan **API restrictions: YouTube Data API v3**.
