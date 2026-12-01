import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertTriangle, Feather } from 'lucide-react';

export interface GrimoireNotice {
  id: number;
  type: 'error' | 'info';
  text: string;
}

interface GrimoireNoticeToastProps {
  notice: GrimoireNotice | null;
  onDismiss: () => void;
}

/**
 * Aviso discreto em estilo pergaminho substituindo alert() nativo do navegador.
 */
export const GrimoireNoticeToast: React.FC<GrimoireNoticeToastProps> = ({ notice, onDismiss }) => (
  <AnimatePresence>
    {notice && (
      <motion.div
        key={notice.id}
        role={notice.type === 'error' ? 'alert' : 'status'}
        initial={{ opacity: 0, y: 16, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.96, transition: { duration: 0.16, ease: 'easeOut' } }}
        transition={{ type: 'spring', stiffness: 420, damping: 30, mass: 0.72 }}
        className="no-print fixed bottom-5 right-5 z-[60] max-w-sm border-2 px-4 py-2.5 shadow-[0_14px_32px_rgba(0,0,0,0.85)] flex items-start gap-2.5"
        style={{
          borderColor: notice.type === 'error' ? '#7a1818' : '#5e4427',
          backgroundColor: '#ebd9b8',
          backgroundImage: 'url(./textures/tab-vellum.jpg)',
          backgroundSize: 'cover',
        }}
      >
        <span className="mt-0.5 shrink-0">
          {notice.type === 'error' ? (
            <AlertTriangle className="h-4 w-4 text-[#7a1818]" />
          ) : (
            <Feather className="h-4 w-4 text-[#452466]" />
          )}
        </span>
        <p className="font-serif italic text-xs sm:text-sm font-semibold text-[#181009] leading-snug flex-1">
          {notice.text}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 text-[#5c462e] hover:text-[#7a1818] cursor-pointer"
          aria-label="Fechar aviso"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </motion.div>
    )}
  </AnimatePresence>
);
