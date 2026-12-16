import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Crown, Receipt, ShieldCheck, Lock } from 'lucide-react';
import { api, formatRupiah } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { TiltCard, Reveal, Modal, PrimaryButton, GhostButton, RoleBadge, Spinner, ErrorNote, SectionHead } from '../components/ui';

export default function Roles() {
  const { profile, refreshProfile } = useAuth();
  const [roles, setRoles] = useState(null);
  const [purchases, setPurchases] = useState([]);
  const [error, setError] = useState('');
  const [target, setTarget] = useState(null);
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState('');
  const [payErr, setPayErr] = useState('');

  const load = async () => {
    setError('');
    try {
      const [r, p] = await Promise.all([api('/roles'), api('/purchase')]);
      setRoles(r);
      setPurchases(p);
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => { load(); }, []);

  const confirmPurchase = async () => {
    setPaying(true);
    setPayErr('');
    try {
      const res = await api('/purchase', { method: 'POST', body: { roleId: target.id } });
      if (res.redirect_url) {
        window.location.href = res.redirect_url;
        return;
      }
      await refreshProfile();
      await load();
      setDone(target.name);
      setTarget(null);
    } catch (e) {
      setPayErr(e.message);
    } finally {
      setPaying(false);
    }
  };

  if (!roles && !error) return <Spinner label="Memuat role..." />;

  const current = profile?.role || 'listener';
  const currentRole = roles?.find((r) => r.id === current);

  return (
    <div className="space-y-10">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.3em] text-lime">Role akun</p>
        <h1 className="font-display text-3xl md:text-5xl mt-2">Pilih level akses Anda</h1>
        <p className="text-white/55 mt-4 max-w-2xl">Role menentukan fitur yang tersedia di akun Anda. Pembelian di halaman ini bersifat simulasi untuk demonstrasi dan tidak memproses pembayaran sungguhan.</p>
      </Reveal>

      <Reveal>
        <div className="glass-strong rounded-3xl p-5 md:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-lime/15 border border-lime/30 flex items-center justify-center">
              <Crown className="w-5 h-5 text-lime" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-white/45">Role aktif</p>
              <p className="font-display text-xl">{currentRole?.name || current}</p>
            </div>
          </div>
          <RoleBadge role={current} />
        </div>
      </Reveal>

      <ErrorNote message={error} onRetry={load} />

      {done && (
        <motion.p initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="glass-soft flex items-center gap-2 rounded-2xl p-4 text-sm text-lime">
          <Check className="w-4 h-4" /> Role {done} berhasil diaktifkan di akun Anda.
        </motion.p>
      )}

      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-5">
        {(roles || []).map((r, i) => {
          const active = r.id === current;
          const owned = purchases.some((p) => p.role_id === r.id);
          return (
            <motion.div key={r.id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}>
              <TiltCard className={`p-6 h-full flex flex-col ${active ? 'ring-1 ring-lime/60' : ''}`}>
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center animate-pulse-soft" style={{ background: `linear-gradient(135deg, hsl(0 0% ${40 + ((r.hue) % 40)}%), hsl(0 0% ${40 + (((r.hue + 90) % 360) % 40)}%))` }}>
                    {r.purchasable ? <Crown className="w-5 h-5 text-ink" /> : <ShieldCheck className="w-5 h-5 text-ink" />}
                  </div>
                  {active && <span className="text-[11px] uppercase tracking-widest text-lime">Aktif</span>}
                </div>
                <h3 className="font-display text-2xl mt-6">{r.name}</h3>
                <p className="text-sm text-white/55 mt-2 min-h-[40px]">{r.tagline}</p>
                <p className="font-display text-3xl mt-5">{formatRupiah(r.price)}{r.price > 0 && <span className="text-sm text-white/45 font-sans"> / bulan</span>}</p>

                <ul className="mt-6 space-y-3 flex-1">
                  {(r.perks || []).map((perk) => (
                    <li key={perk} className="flex items-start gap-2.5 text-sm text-white/75">
                      <Check className="w-4 h-4 mt-0.5 text-lime shrink-0" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-7">
                  {active ? (
                    <GhostButton disabled className="w-full">Sedang digunakan</GhostButton>
                  ) : !r.purchasable ? (
                    <GhostButton disabled className="w-full"><Lock className="w-4 h-4" /> Role dasar</GhostButton>
                  ) : owned && r.price < (roles.find((x) => x.id === current)?.price || 0) ? (
                    <GhostButton disabled className="w-full">Sudah pernah dibeli</GhostButton>
                  ) : (
                    <PrimaryButton className="w-full" onClick={() => { setPayErr(''); setTarget(r); }}>Beli role</PrimaryButton>
                  )}
                </div>
              </TiltCard>
            </motion.div>
          );
        })}
      </div>

      <Reveal>
        <SectionHead title="Riwayat pembelian" />
        {purchases.length === 0 ? (
          <div className="glass-soft rounded-3xl p-6 text-sm text-white/55 flex items-center gap-3"><Receipt className="w-4 h-4 text-cyan" /> Belum ada pembelian role.</div>
        ) : (
          <div className="glass-soft rounded-3xl divide-y divide-white/5">
            {purchases.map((p) => (
              <div key={p.id} className="flex items-center justify-between p-5 text-sm">
                <span>Role {roles?.find((r) => r.id === p.role_id)?.name || p.role_id}</span>
                <span className="text-white/50">{new Date(p.created_at).toLocaleDateString('id-ID')}</span>
                <span className="text-lime font-semibold">{formatRupiah(p.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </Reveal>

      <Modal open={!!target} onClose={() => !paying && setTarget(null)} title="Konfirmasi pembelian">
        {target && (
          <div className="space-y-5">
            <div className="glass-soft rounded-2xl p-5">
              <p className="text-xs uppercase tracking-widest text-white/45">Role</p>
              <p className="font-display text-xl mt-1">{target.name}</p>
              <p className="text-sm text-white/55 mt-1">{target.tagline}</p>
              <div className="flex justify-between items-center mt-4 pt-4 border-t border-white/10">
                <span className="text-sm text-white/60">Total</span>
                <span className="font-display text-lime text-lg">{formatRupiah(target.price)}</span>
              </div>
            </div>
            <p className="text-xs text-white/45 leading-relaxed">Ini adalah simulasi checkout. Tidak ada transaksi keuangan yang diproses, role akan langsung diaktifkan untuk demonstrasi.</p>
            <ErrorNote message={payErr} />
            <div className="flex justify-end gap-3">
              <GhostButton onClick={() => setTarget(null)} disabled={paying}>Batal</GhostButton>
              <PrimaryButton onClick={confirmPurchase} disabled={paying}>{paying ? 'Memproses...' : 'Konfirmasi dan aktifkan'}</PrimaryButton>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
