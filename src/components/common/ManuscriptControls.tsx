import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { RightPageBaroqueFrame } from './GrimoireIcons';

export interface ParchmentSelectOption {
  value: string;
  label: string;
  group?: string;
}

interface ParchmentSelectProps {
  value: string;
  options: ParchmentSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
}

interface MenuLayout {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
  openUpward: boolean;
  accentColor: string;
  borderColor: string;
}

/**
 * Seletor artesanal em estilo tira de pergaminho com lista suspensa manuscrita,
 * renderizada via Portal para nunca ficar atrás de outros balões ou molduras.
 */
export const ParchmentSelect: React.FC<ParchmentSelectProps> = ({
  value,
  options,
  onChange,
  placeholder = 'Selecionar...',
  ariaLabel,
  className = '',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [menuLayout, setMenuLayout] = useState<MenuLayout | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const viewportH = window.innerHeight;
    const viewportW = window.innerWidth;
    const margin = 8;
    const gap = 4;
    const spaceBelow = viewportH - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openUpward = spaceBelow < 210 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      110,
      Math.min(240, (openUpward ? spaceAbove : spaceBelow) - gap)
    );
    const width = Math.min(rect.width, viewportW - margin * 2);
    const left = Math.max(margin, Math.min(rect.left, viewportW - width - margin));

    const styles = window.getComputedStyle(trigger);
    const accentColor = styles.getPropertyValue('--ink-accent').trim() || '#7a1818';
    const borderColor = styles.getPropertyValue('--ink-border').trim() || '#5c4228';

    setMenuLayout({
      left,
      width,
      top: openUpward ? undefined : rect.bottom + gap,
      bottom: openUpward ? viewportH - rect.top + gap : undefined,
      maxHeight,
      openUpward,
      accentColor,
      borderColor,
    });
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updateMenuPosition();
  }, [isOpen, updateMenuPosition]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        rootRef.current &&
        !rootRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setIsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const handleReposition = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return;
      }
      updateMenuPosition();
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, updateMenuPosition]);

  const current = options.find((opt) => opt.value === value);
  const groups = Array.from(new Set(options.map((o) => o.group || '')));

  const dropdownPortal =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {isOpen && menuLayout && (
              <motion.div
                ref={menuRef}
                role="listbox"
                initial={{ opacity: 0, y: menuLayout.openUpward ? 4 : -4, scaleY: 0.96 }}
                animate={{ opacity: 1, y: 0, scaleY: 1 }}
                exit={{ opacity: 0, y: menuLayout.openUpward ? 4 : -4, scaleY: 0.96 }}
                transition={{ duration: 0.14 }}
                style={{
                  position: 'fixed',
                  left: menuLayout.left,
                  width: menuLayout.width,
                  top: menuLayout.top,
                  bottom: menuLayout.bottom,
                  maxHeight: menuLayout.maxHeight,
                  transformOrigin: menuLayout.openUpward ? 'bottom center' : 'top center',
                  backgroundColor: '#efe1c1',
                  backgroundImage: 'url(./textures/tab-vellum.jpg)',
                  backgroundSize: 'cover',
                  borderColor: menuLayout.borderColor,
                  ['--ink-accent' as string]: menuLayout.accentColor,
                  ['--ink-border' as string]: menuLayout.borderColor,
                }}
                className="z-[250] overflow-y-auto antique-scrollbar border shadow-[0_14px_32px_rgba(12,7,3,0.55)] py-1"
              >
                {groups.map((groupName) => {
                  const groupOpts = options.filter((o) => (o.group || '') === groupName);
                  return (
                    <div key={groupName || '_root'}>
                      {groupName && (
                        <div className="px-2.5 py-0.5 font-serif italic text-[10px] font-bold uppercase tracking-wider text-[#6e5235] border-b border-[#3a2819]/20">
                          {groupName}
                        </div>
                      )}
                      {groupOpts.map((opt) => {
                        const selected = opt.value === value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            onClick={() => {
                              onChange(opt.value);
                              setIsOpen(false);
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-1 text-left font-serif text-xs transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[var(--ink-accent)] text-[#f5ebd4] font-bold'
                                : 'text-[#1c1209] hover:bg-[#3a2819]/12'
                            }`}
                          >
                            <span className="truncate">{opt.label}</span>
                            {selected && <Check className="h-3 w-3 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        onClick={() => !disabled && setIsOpen((o) => !o)}
        className={`w-full flex items-center justify-between gap-1.5 border-b-[1.4px] border-[#3a2819]/55 bg-[#efe0be]/65 hover:bg-[#f5e9cd]/90 px-2 py-1 text-left font-serif text-xs sm:text-[13px] font-semibold text-[#181009] transition-colors ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer focus:outline-none focus:border-[var(--ink-accent)]'
        }`}
      >
        <span className="truncate">{current ? current.label : placeholder}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#5c462e] transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      {dropdownPortal}
    </div>
  );
};

interface WaxSealToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
  title?: string;
  size?: 'sm' | 'md';
}

/**
 * Alternador artesanal em selo de cera/tinta com resposta tátil.
 */
export const WaxSealToggle: React.FC<WaxSealToggleProps> = ({
  checked,
  onChange,
  label,
  disabled = false,
  title,
  size = 'sm',
}) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={checked}
    disabled={disabled}
    title={title}
    onClick={() => !disabled && onChange(!checked)}
    className={`inline-flex items-center gap-1.5 font-serif transition-colors ${
      disabled
        ? 'opacity-45 cursor-not-allowed text-[#6e5843]'
        : 'cursor-pointer text-[#1c1209] hover:text-[var(--ink-accent)]'
    } ${size === 'sm' ? 'text-[11px]' : 'text-xs'}`}
  >
    <motion.span
      animate={checked ? { scale: [0.85, 1.15, 1] } : { scale: 1 }}
      transition={{ duration: 0.2 }}
      className={`inline-flex items-center justify-center rounded-full border transition-colors ${
        size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'
      } ${
        checked
          ? 'border-[var(--ink-accent)] bg-[var(--ink-accent)] text-[#f6ecd4] shadow-[0_1px_4px_rgba(122,24,24,0.4)]'
          : 'border-[#4a3520]/65 bg-transparent'
      }`}
    >
      {checked && (
        <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M2.5 6.2 L5 8.7 L9.5 3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </motion.span>
    <span className={checked ? 'font-bold' : 'italic text-[#5c462e]'}>{label}</span>
  </button>
);

interface FolioHeaderProps {
  title: string;
  folioNumber?: string;
  subtitle?: string;
  className?: string;
}

/**
 * Cabeçalho de página em estilo fólio manuscrito com filete caligráfico.
 */
export const FolioHeader: React.FC<FolioHeaderProps> = ({
  title,
  subtitle,
  className = '',
}) => (
  <div className={`text-center folio-header-rule pb-1.5 ink-multiply ${className}`}>
    <h2 className="font-calligraphy text-2xl sm:text-[27px] font-semibold tracking-wide text-[var(--ink-accent)] leading-none transition-colors duration-200">
      {title}
    </h2>
    {subtitle && (
      <p className="font-serif italic text-[10.5px] text-[#5c462e] mt-1">{subtitle}</p>
    )}
  </div>
);

interface VitalityHeartBadgeProps {
  hpCurrent: number;
  hpMax: number;
  size?: number;
}

/**
 * Coração desenhado à pena que pulsa em alerta quando PV fica baixo (<= 35%)
 * e entra em estado crítico quando chega a 0 PV.
 */
export const VitalityHeartBadge: React.FC<VitalityHeartBadgeProps> = ({
  hpCurrent,
  hpMax,
  size = 18,
}) => {
  const ratio = hpMax > 0 ? hpCurrent / hpMax : 1;
  const isZero = hpMax > 0 && hpCurrent <= 0;
  const isLow = hpMax > 0 && hpCurrent > 0 && ratio <= 0.35;

  const animClass = isZero
    ? 'animate-heart-critical text-[#9b0d0d]'
    : isLow
      ? 'animate-heart-warn text-[#8c1818]'
      : 'text-[#6e1a1a]/80';

  return (
    <span
      className={`inline-flex items-center gap-1 select-none ${animClass}`}
      title={
        isZero
          ? 'Estado Crítico: 0 Pontos de Vida'
          : isLow
            ? `Vitalidade Baixa (${Math.round(ratio * 100)}%)`
            : 'Vitalidade Estável'
      }
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={isZero ? 'none' : 'currentColor'}
        stroke="currentColor"
        strokeWidth="1.75"
        className="shrink-0"
      >
        <path
          d="M12 20.6C12 20.6 4.2 15.3 4.2 9.2C4.2 6.5 6.3 4.5 8.8 4.5C10.3 4.5 11.4 5.3 12 6.4C12.6 5.3 13.7 4.5 15.2 4.5C17.7 4.5 19.8 6.5 19.8 9.2C19.8 15.3 12 20.6 12 20.6Z"
          strokeLinejoin="round"
        />
        {isZero && (
          <path
            d="M12.2 6.8L10.3 10.7L13.6 13.2L11.4 18.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.6"
          />
        )}
      </svg>
      {(isZero || isLow) && (
        <span className="font-serif italic text-[10px] font-bold uppercase tracking-wider">
          {isZero ? 'Crítico' : 'Ferido'}
        </span>
      )}
    </span>
  );
};

interface FolioBalloonProps {
  children: React.ReactNode;
  className?: string;
  cornerSize?: number;
  insetPx?: number;
  delay?: number;
  interactive?: boolean;
  active?: boolean;
  onClick?: () => void;
}

/**
 * Balão de pergaminho animado com moldura barroca padronizada entre as abas.
 * Usa animação CSS pura (GPU compositor) e fica estático dentro da folha 3D em virada.
 */
export const FolioBalloon: React.FC<FolioBalloonProps> = ({
  children,
  className = '',
  cornerSize = 24,
  insetPx = 3,
  delay = 0,
  interactive = false,
  active = false,
  onClick,
}) => (
  <section
    onClick={onClick}
    style={{
      backgroundColor: active ? 'var(--balloon-bg-active)' : 'var(--balloon-bg)',
      animationDelay: delay > 0 ? `${Math.round(delay * 1000)}ms` : undefined,
    }}
    className={`relative px-4 py-2.5 transition-[background-color,transform] duration-150 animate-balloon-enter ${
      interactive ? 'hover:-translate-y-[1.5px] ' : ''
    }${className}`}
  >
    <RightPageBaroqueFrame cornerSize={Math.max(20, cornerSize)} insetPx={insetPx} />
    <div className="relative z-10 flex-1 min-h-0 flex flex-col">{children}</div>
  </section>
);
