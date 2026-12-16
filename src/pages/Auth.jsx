import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, User, ArrowRight, Eye, EyeOff } from 'lucide-react';
import supabase from '../lib/supabase';
import { signInWithGoogle } from '../lib/googleAuth';
import Logo, { Wordmark } from '../components/Logo';
import { ErrorNote, PrimaryButton, Reveal } from '../components/ui';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.4-1.7 4-5.5 4-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z" />
      <path fill="#34A853" d="M3.7 7.4l3.2 2.3C7.8 7.7 9.7 6.3 12 6.3c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5c-3.7 0-6.9 2.1-8.3 4.9z" />
      <path fill="#FBBC05" d="M12 21.5c2.5 0 4.7-.8 6.2-2.3l-2.9-2.4c-.8.6-1.9 1-3.3 1-3.8 0-5.2-2.6-5.5-3.9l-3.2 2.5c1.4 2.7 4.5 5.1 8.7 5.1z" />
      <path fill="#4285F4" d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.3-1 2.3-2 3l2.9 2.4c1.7-1.6 2.7-4 2.7-7.7z" />
    </svg>
  );
}

export default function Auth({ mode = 'login' }) {
  const isSignUp = mode === 'signup';
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const validate = () => {
    const e = {};
    if (isSignUp && form.name.trim().length < 2) e.name = 'Nama minimal 2 karakter';
    if (!EMAIL_RE.test(form.email.trim())) e.email = 'Masukkan alamat email yang valid';
    if (form.password.length < 6) e.password = 'Kata sandi minimal 6 karakter';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    setNotice('');
    if (!validate()) return;
    setBusy(true);
    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: { data: { full_name: form.name.trim() } },
        });
        if (error) throw error;
        if (!data.session) {
          setNotice('Akun dibuat. Periksa email Anda untuk konfirmasi, lalu masuk.');
          return;
        }
        navigate('/', { replace: true });
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: form.email.trim(),
          password: form.password,
        });
        if (error) throw error;
        navigate(from, { replace: true });
      }
    } catch (err) {
      const msg = err.message || '';
      if (/invalid login/i.test(msg)) setFormError('Email atau kata sandi salah');
      else if (/already registered/i.test(msg)) setFormError('Email ini sudah terdaftar, silakan masuk');
      else setFormError(msg || 'Terjadi kesalahan, coba lagi');
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    setFormError('');
    setNotice('');
    if (!EMAIL_RE.test(form.email.trim())) {
      setErrors({ email: 'Isi email dulu untuk reset kata sandi' });
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(form.email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) setFormError(error.message);
    else setNotice('Link reset kata sandi sudah dikirim ke email kamu.');
  };

  const google = () => {
    setFormError('');
    const started = signInWithGoogle('DC MUSICK');
    if (started === false) setFormError('Masuk dengan Google belum tersedia. Gunakan email dan kata sandi.');
  };

  const field = (key) => ({
    value: form[key],
    onChange: (e) => setForm({ ...form, [key]: e.target.value }),
    'aria-invalid': !!errors[key],
  });

  const inputCls = (key) =>
    `w-full rounded-2xl bg-white/[0.06] border ${errors[key] ? 'border-rose-400/60' : 'border-white/10'} pl-11 pr-4 py-3.5 text-sm placeholder:text-white/35 focus:outline-none focus:border-lime/60 focus:bg-white/[0.09] transition`;

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-10 overflow-hidden">
      <div className="ambient" aria-hidden="true">
        <div className="orb orb-lime w-[460px] h-[460px] -top-24 -left-20 animate-drift" />
        <div className="orb orb-violet w-[520px] h-[520px] -bottom-40 -right-32 animate-drift-slow" />
      </div>

      <Reveal className="relative w-full max-w-md">
        <div className="glass-strong rounded-[32px] p-7 md:p-9">
          <div className="flex flex-col items-center text-center">
            <motion.div initial={{ rotate: -10, scale: 0.7 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 16 }}>
              <Logo size={60} />
            </motion.div>
            <Wordmark className="mt-4 text-base" />
            <h1 className="font-display text-2xl mt-6">{isSignUp ? 'Buat akun baru' : 'Selamat datang kembali'}</h1>
            <p className="text-sm text-white/50 mt-2">{isSignUp ? 'Mulai koleksi musik Anda hari ini.' : 'Masuk untuk melanjutkan mendengarkan.'}</p>
          </div>

          <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
            {isSignUp && (
              <div>
                <label htmlFor="name" className="sr-only">Nama tampilan</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <input id="name" placeholder="Nama tampilan" autoComplete="name" className={inputCls('name')} {...field('name')} />
                </div>
                {errors.name && <p className="text-xs text-rose-300 mt-1.5 ml-1">{errors.name}</p>}
              </div>
            )}
            <div>
              <label htmlFor="email" className="sr-only">Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <input id="email" type="email" placeholder="Alamat email" autoComplete="email" className={inputCls('email')} {...field('email')} />
              </div>
              {errors.email && <p className="text-xs text-rose-300 mt-1.5 ml-1">{errors.email}</p>}
            </div>
            <div>
              <label htmlFor="password" className="sr-only">Kata sandi</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <input id="password" type={showPw ? 'text' : 'password'} placeholder="Kata sandi" autoComplete={isSignUp ? 'new-password' : 'current-password'} className={`${inputCls('password')} pr-11`} {...field('password')} />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-white/50 hover:text-white" aria-label={showPw ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-rose-300 mt-1.5 ml-1">{errors.password}</p>}
            </div>

            <ErrorNote message={formError} />
            {notice && <p className="glass-soft rounded-2xl p-4 text-sm text-lime">{notice}</p>}

            {!isSignUp && <button type="button" onClick={forgot} className="text-sm text-white/55 hover:text-white underline underline-offset-4">Lupa kata sandi?</button>}
            <PrimaryButton type="submit" disabled={busy} className="w-full py-3.5">
              {busy ? 'Memproses...' : isSignUp ? 'Daftar' : 'Masuk'} {!busy && <ArrowRight className="w-4 h-4" />}
            </PrimaryButton>
          </form>

          <div className="my-6 flex items-center gap-4 text-xs uppercase tracking-widest text-white/35">
            <span className="flex-1 h-px bg-white/10" /> atau <span className="flex-1 h-px bg-white/10" />
          </div>

          <button onClick={google} type="button" className="glass-soft w-full inline-flex items-center justify-center gap-3 rounded-full py-3 text-sm font-medium hover:bg-white/10 transition">
            <GoogleIcon /> Lanjutkan dengan Google
          </button>

          <p className="text-center text-sm text-white/55 mt-7">
            {isSignUp ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
            <Link to={isSignUp ? '/login' : '/signup'} className="text-lime font-semibold hover:underline underline-offset-4">
              {isSignUp ? 'Masuk' : 'Daftar sekarang'}
            </Link>
          </p>
        </div>
        <p className="text-center text-xs text-white/35 mt-6">Akun demo: demo@dcmusick.com / password123</p>
      </Reveal>
    </div>
  );
}
