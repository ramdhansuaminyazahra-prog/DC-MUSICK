import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

const LINKS = [
  { to: '/tentang', title: 'Tentang DC MUSICK', desc: 'Dibuat oleh dhan. Informasi aplikasi dan versi.' },
  { to: '/tutorial', title: 'Tutorial pakai', desc: 'Cara mencari, memutar, dan membuat playlist.' },
  { to: '/laporan', title: 'Laporan', desc: 'Laporkan lagu yang tidak bisa diputar atau bug.' },
  { to: '/ketentuan', title: 'Ketentuan layanan', desc: 'Aturan penggunaan DC MUSICK.' },
  { to: '/syarat', title: 'Syarat & ketentuan', desc: 'Syarat pembelian role dan penggunaan akun.' },
];

function Page({ title, children }) {
  return (
    <div className="max-w-2xl mx-auto px-4 md:px-0 py-6">
      <h1 className="font-display text-2xl mb-6">{title}</h1>
      <div className="glass-soft rounded-3xl p-6 md:p-8 text-white/75 leading-relaxed space-y-4">{children}</div>
    </div>
  );
}

export default function InfoIndex() {
  return (
    <Page title="Info & bantuan">
      <div className="space-y-3">
        {LINKS.map((l) => (
          <Link key={l.to} to={l.to} className="flex items-center justify-between rounded-2xl border border-white/10 p-4 hover:bg-white/10 transition">
            <div>
              <p className="font-semibold text-white">{l.title}</p>
              <p className="text-sm text-white/55 mt-1">{l.desc}</p>
            </div>
            <ChevronRight className="w-5 h-5 text-white/40" />
          </Link>
        ))}
      </div>
    </Page>
  );
}

export function Tentang() {
  return (
    <Page title="Tentang DC MUSICK">
      <p>DC MUSICK adalah pemutar musik yang dibuat oleh <b className="text-white">dhan</b>.</p>
      <p>Versi 1.0</p>
    </Page>
  );
}

export function Tutorial() {
  return (
    <Page title="Tutorial pakai">
      <ol className="list-decimal pl-5 space-y-2">
        <li>Cari lagu di menu Cari, atau pilih dari Beranda.</li>
        <li>Klik lagu untuk memutarnya.</li>
        <li>Tekan Spasi untuk putar atau jeda, panah kiri dan kanan untuk maju atau mundur, M untuk bisukan.</li>
        <li>Buka halaman Sedang diputar untuk melihat antrean dan kontrol lengkap.</li>
        <li>Buat playlist di Pustakaan, lalu tambahkan lagu.</li>
        <li>Buat akun agar koleksi dan role tersimpan.</li>
      </ol>
    </Page>
  );
}

export function Ketentuan() {
  return (
    <Page title="Ketentuan layanan">
      <p className="rounded-xl border border-white/20 p-3 text-sm">DRAFT: teks ini perlu diperiksa ahli hukum sebelum dipakai untuk umum.</p>
      <p>Dengan memakai DC MUSICK, kamu setuju mengikuti ketentuan ini. Layanan disediakan apa adanya dan dapat berubah sewaktu-waktu.</p>
      <p>Konten musik tetap menjadi milik pemiliknya. Dilarang memakai layanan untuk tujuan yang melanggar hukum.</p>
      <p>Akun dapat dibatasi atau dihentikan jika melanggar ketentuan.</p>
    </Page>
  );
}

export function Syarat() {
  return (
    <Page title="Syarat & ketentuan">
      <p className="rounded-xl border border-white/20 p-3 text-sm">DRAFT: teks ini perlu diperiksa ahli hukum sebelum dipakai untuk umum.</p>
      <p>Kamu wajib memberikan data akun yang benar dan menjaga kerahasiaan kata sandi.</p>
      <p>Pembelian role diproses melalui pembayaran resmi. Role aktif setelah pembayaran berhasil.</p>
      <p>Pengembalian dana mengikuti ketentuan dari penyedia pembayaran dan kebijakan DC MUSICK.</p>
    </Page>
  );
}
