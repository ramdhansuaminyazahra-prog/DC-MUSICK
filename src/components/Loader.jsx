import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Loader({ ready, onDone }) {
  const [progress, setProgress] = useState(0);
  const [minTimeDone, setMinTimeDone] = useState(false);
  const [show, setShow] = useState(true);

  useEffect(() => {
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 1800);
      setProgress(Math.round(t * 100));
      if (t < 1) raf = requestAnimationFrame(tick);
      else setMinTimeDone(true);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (minTimeDone && ready) {
      const id = setTimeout(() => setShow(false), 350);
      return () => clearTimeout(id);
    }
  }, [minTimeDone, ready]);

  return (
    <AnimatePresence onExitComplete={onDone}>
      {show && (
        <motion.div
          key="loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04, filter: 'blur(10px)' }}
          transition={{ duration: 0.7, ease: [0.7, 0, 0.2, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black overflow-hidden"
        >
          <div className="relative flex flex-col items-center">
            <div className="flex items-end gap-4 h-32" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className="w-4 h-full rounded-full bg-white animate-eq"
                  style={{ animationDelay: `${i * 0.12}s` }}
                />
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="mt-10"
            >
              <span className="font-display text-3xl md:text-4xl font-semibold tracking-[0.2em] text-white">DC MUSICK</span>
            </motion.div>

            <div className="mt-8 w-64 h-px bg-white/15 overflow-hidden rounded-full">
              <motion.div className="h-full bg-white" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-3 text-xs tracking-[0.3em] text-white/45 uppercase">Memuat {progress}%</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
