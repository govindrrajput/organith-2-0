import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export default function Toast() {
  const toast = useAppStore((s) => s.toast);
  const dismissToast = useAppStore((s) => s.dismissToast);

  return (
    <div className="fixed bottom-6 right-6 z-50 pointer-events-none">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-forest/15 bg-white/90 px-4 py-3 text-sm font-medium text-charcoal shadow-glass-lg backdrop-blur-xl"
            role="alert"
          >
            {toast.type === 'error' ? (
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-forest shrink-0" />
            )}
            <span>{toast.message}</span>
            <button
              onClick={dismissToast}
              className="ml-1 rounded-full p-1 text-charcoal-soft hover:bg-forest/5 hover:text-charcoal"
              aria-label="Close notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
