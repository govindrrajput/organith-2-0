import { AnimatePresence, motion } from 'framer-motion';
import { RefreshCw, WifiOff, Clock } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export default function NetworkBanner() {
  const networkState = useAppStore((s) => s.networkState);

  if (networkState === 'online') return null;

  const config = {
    offline: {
      icon: WifiOff,
      text: 'Offline — showing cached content where available',
      cls: 'bg-charcoal text-ivory border-white/10',
    },
    slow: {
      icon: Clock,
      text: 'Slow connection — loading calmly in the background',
      cls: 'bg-amber-900/90 text-amber-50 border-amber-300/20',
    },
    reconnecting: {
      icon: RefreshCw,
      text: 'Back online — refreshing latest prices & stock',
      cls: 'bg-forest text-ivory border-champagne/30',
    },
  }[networkState];

  if (!config) return null;
  const Icon = config.icon;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        className={`fixed left-1/2 top-20 z-50 -translate-x-1/2 flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium shadow-glass-lg backdrop-blur-xl ${config.cls}`}
        role="status"
      >
        <Icon className={`h-3.5 w-3.5 ${networkState === 'reconnecting' ? 'animate-spin' : ''}`} />
        <span>{config.text}</span>
      </motion.div>
    </AnimatePresence>
  );
}
