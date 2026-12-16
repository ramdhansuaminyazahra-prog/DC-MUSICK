import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { PlayerProvider } from './contexts/PlayerContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Loader from './components/Loader';
import Home from './pages/Home';
import Search from './pages/Search';
import Library from './pages/Library';
import PlaylistPage from './pages/PlaylistPage';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import Roles from './pages/Roles';
import Accounts from './pages/Accounts';
import Auth from './pages/Auth';
import Artist from './pages/Artist';
import Album from './pages/Album';
import Charts from './pages/Charts';
import NowPlaying from './pages/NowPlaying';
import ResetPassword from './pages/ResetPassword';
import InfoIndex, { Tentang, Tutorial, Ketentuan, Syarat } from './pages/Info';
import Laporan from './pages/Laporan';

function MotionSync() {
  const { profile } = useAuth();
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', !!profile?.settings?.reduceMotion);
  }, [profile]);
  return null;
}

function AppRoutes() {
  const { loading } = useAuth();
  return (
    <>
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id="liquid-filter" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="7" result="noise">
            <animate attributeName="baseFrequency" dur="18s" values="0.008 0.012;0.013 0.007;0.008 0.012" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="70" xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="2" />
        </filter>
      </svg>
      <MotionSync />
      <Loader ready={!loading} />
      <Routes>
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/signup" element={<Auth mode="signup" />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/playlist/:id" element={<PlaylistPage />} />
          <Route path="/artist/:id" element={<Artist />} />
          <Route path="/album/:name" element={<Album />} />
          <Route path="/charts" element={<Charts />} />
          <Route path="/now" element={<NowPlaying />} />
          <Route path="/library" element={<ProtectedRoute><Library /></ProtectedRoute>} />
          <Route path="/info" element={<InfoIndex />} />
          <Route path="/tentang" element={<Tentang />} />
          <Route path="/tutorial" element={<Tutorial />} />
          <Route path="/ketentuan" element={<Ketentuan />} />
          <Route path="/syarat" element={<Syarat />} />
          <Route path="/laporan" element={<ProtectedRoute><Laporan /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
          <Route path="/roles" element={<ProtectedRoute><Roles /></ProtectedRoute>} />
          <Route path="/accounts" element={<ProtectedRoute><Accounts /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PlayerProvider>
          <AppRoutes />
        </PlayerProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
