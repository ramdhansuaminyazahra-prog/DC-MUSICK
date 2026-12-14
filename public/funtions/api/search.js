// Cloudflare Pages Function: GET /api/search?q=...
// API key diambil dari environment variable YOUTUBE_API_KEY (disimpan di dashboard Cloudflare),
// sehingga TIDAK pernah terlihat di kode atau di browser pengunjung.

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().slice(0, 100);

  if (!q) return json({ error: { message: "Kata kunci kosong." } }, 400);
  if (!env.YOUTUBE_API_KEY) {
    return json({ error: { message: "Server belum memiliki API key." } }, 500);
  }

  const params = new URLSearchParams({
    part: "snippet",
    type: "video",
    videoCategoryId: "10", // kategori Musik
    maxResults: "20",
    safeSearch: "moderate",
    q,
    key: env.YOUTUBE_API_KEY,
  });

  let res;
  try {
    res = await fetch("https://www.googleapis.com/youtube/v3/search?" + params, {
      cf: { cacheTtl: 300, cacheEverything: true }, // cache 5 menit, hemat kuota
    });
  } catch {
    return json({ error: { message: "Tidak bisa terhubung ke YouTube." } }, 502);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Pesan error dari Google tidak memuat key, aman untuk ditampilkan
    return json({ error: { message: data.error?.message || "Gagal memuat data." } }, res.status);
  }

  const items = (data.items || [])
    .filter((v) => v.id?.videoId)
    .map((v) => ({
      id: v.id.videoId,
      title: v.snippet.title,
      artist: v.snippet.channelTitle,
      thumb: (v.snippet.thumbnails.medium || v.snippet.thumbnails.default).url,
    }));

  return json({ items }, 200, { "Cache-Control": "public, max-age=300" });
}

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...extra },
  });
}
