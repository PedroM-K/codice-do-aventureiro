import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { ActiveTab, ThemeMode } from '../../types/dnd';

interface GrimoireFrameProps {
  activeTab: ActiveTab;
  theme: ThemeMode;
  turnSeq?: number;
  turnDirection?: number;
  openingKey?: number;
  coverState?: 'closed' | 'opening' | 'open';
  characterName?: string;
  onOpenCover?: () => void;
  onCompleteOpening?: () => void;
  onTabChange: (tab: ActiveTab) => void;
  children: React.ReactNode;
}

const LeatherCoverFace: React.FC<{
  characterName?: string;
}> = ({ characterName }) => {
  const trimmedName = characterName?.trim();

  return (
    <div
      className="relative h-full w-full rounded-r-xl border-[2px] border-[#120904] shadow-[16px_26px_60px_rgba(0,0,0,0.94)] overflow-hidden flex items-center justify-center p-6 sm:p-10"
      style={{
        backgroundColor: '#1f1209',
        backgroundImage: 'url(./textures/leather-frame.jpg)',
        backgroundSize: '100% 100%',
        backgroundPosition: 'center',
      }}
    >
      {/* Sulcos e nervuras de lombada na margem esquerda */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-[#090402]/90 via-[#1f1008]/45 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 left-1.5 w-3.5 flex flex-col justify-evenly opacity-55">
        {[0, 1, 2, 3].map((rib) => (
          <div
            key={rib}
            className="h-2.5 w-full rounded-r-sm bg-gradient-to-b from-[#3d2614]/80 via-[#150b04] to-[#080402] shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
          />
        ))}
      </div>

      {/* Vinheta central sutil para contraste da gravação dourada sobre o couro */}
      <div
        className="pointer-events-none absolute inset-10 rounded-lg"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(14,8,4,0.62) 0%, rgba(14,8,4,0.22) 64%, transparent 100%)',
        }}
      />

      {/* Moldura interna discreta e gravação em ouro envelhecido (somente Códice do Aventureiro) */}
      <div className="relative z-10 w-full h-full flex flex-col items-center justify-center px-12 sm:px-16 text-center">
        <div className="space-y-3.5">
          <h1
            className="font-calligraphy text-3xl sm:text-[38px] xl:text-[42px] font-bold tracking-[0.06em] text-[#e0bd7b] leading-snug"
            style={{
              textShadow: '0 3px 10px rgba(0,0,0,0.95), 0 1px 0 rgba(255,235,190,0.25)',
            }}
          >
            Códice do Aventureiro
          </h1>

          <div className="mx-auto flex items-center justify-center gap-2.5">
            <span className="h-[1px] w-10 bg-gradient-to-r from-transparent to-[#c59a54]/70" />
            <span className="h-1.5 w-1.5 rotate-45 border border-[#d6b26f]/85 bg-[#5a1414]/80" />
            <span className="h-[1px] w-10 bg-gradient-to-l from-transparent to-[#c59a54]/70" />
          </div>

          {trimmedName && (
            <p className="font-serif italic text-sm sm:text-base text-[#e4cd9f]/95 tracking-wide drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
              Crônicas de {trimmedName}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

interface TabSpec {
  id: ActiveTab;
  label: string;
  vertical: boolean;
  topPercent: string;
  heightPercent: string;
  inactiveWidth: number;
  activeWidth: number;
  /** Caminho normalizado (0..1) do recorte orgânico em pergaminho rasgado */
  clipPathD: string;
  /** Caminho aberto (viewBox 0..100) do contorno em tinta (sem fechar borda direita presa às páginas) */
  inkStrokeD: string;
  /** Linha sutil de dobra/brilho na margem externa do papel */
  highlightD: string;
  /** Inclinação sutil ao passar o cursor simulando folheio físico */
  hoverTiltDeg: number;
}

const TABS: TabSpec[] = [
  {
    id: 'profile',
    label: 'Perfil',
    vertical: false,
    topPercent: '11.4%',
    heightPercent: '13.6%',
    inactiveWidth: 96,
    activeWidth: 158,
    clipPathD:
      'M 1,0.16 C 0.72,0.15 0.44,0.03 0.14,0.05 C 0.05,0.07 0.03,0.40 0.05,0.72 C 0.07,0.88 0.34,0.94 0.66,0.92 C 0.84,0.91 0.94,0.94 1,0.95 Z',
    inkStrokeD:
      'M 100,16 C 72,15 44,3 14,5 C 5,7 3,40 5,72 C 7,88 34,94 66,92 C 84,91 94,94 100,95',
    highlightD: 'M 94,20 C 68,19 44,7 16,9 C 9,11 7,38 9,68',
    hoverTiltDeg: 1.4,
  },
  {
    id: 'attributes-skills',
    label: 'Atributos\ne Perícias',
    vertical: false,
    topPercent: '27.4%',
    heightPercent: '16.8%',
    inactiveWidth: 112,
    activeWidth: 184,
    clipPathD:
      'M 1,0.15 C 0.80,0.22 0.62,0.21 0.38,0.11 C 0.24,0.05 0.15,0.04 0.10,0.08 L 0.06,0.11 L 0.04,0.43 L 0.07,0.47 L 0.03,0.52 C 0.03,0.68 0.05,0.80 0.08,0.84 C 0.24,0.89 0.58,0.87 0.80,0.92 C 0.91,0.94 0.96,0.95 1,0.94 Z',
    inkStrokeD:
      'M 100,15 C 80,22 62,21 38,11 C 24,5 15,4 10,8 L 6,11 L 4,43 L 7,47 L 3,52 C 3,68 5,80 8,84 C 24,89 58,87 80,92 C 91,94 96,95 100,94',
    highlightD: 'M 94,19 C 74,26 60,24 38,15 C 24,9 16,8 11,12',
    hoverTiltDeg: -1.1,
  },
  {
    id: 'spells',
    label: 'Magias',
    vertical: true,
    topPercent: '47.2%',
    heightPercent: '18.2%',
    inactiveWidth: 62,
    activeWidth: 118,
    clipPathD:
      'M 1,0.03 C 0.68,0.05 0.36,0.06 0.14,0.08 C 0.08,0.09 0.06,0.16 0.07,0.25 L 0.12,0.28 L 0.06,0.31 C 0.05,0.44 0.06,0.56 0.08,0.65 L 0.13,0.68 L 0.07,0.72 C 0.07,0.83 0.08,0.91 0.14,0.93 C 0.40,0.95 0.72,0.92 1,0.91 Z',
    inkStrokeD:
      'M 100,3 C 68,5 36,6 14,8 C 8,9 6,16 7,25 L 12,28 L 6,31 C 5,44 6,56 8,65 L 13,68 L 7,72 C 7,83 8,91 14,93 C 40,95 72,92 100,91',
    highlightD: 'M 14,12 C 10,32 10,58 13,86',
    hoverTiltDeg: -1.6,
  },
  {
    id: 'inventory',
    label: 'Inventário',
    vertical: true,
    topPercent: '68.2%',
    heightPercent: '19.8%',
    inactiveWidth: 62,
    activeWidth: 118,
    clipPathD:
      'M 1,0.04 C 0.70,0.06 0.38,0.05 0.14,0.08 C 0.07,0.09 0.05,0.28 0.07,0.52 C 0.08,0.64 0.09,0.70 0.09,0.72 L 0.15,0.76 L 0.08,0.80 C 0.08,0.88 0.10,0.93 0.18,0.94 C 0.44,0.96 0.74,0.93 1,0.92 Z',
    inkStrokeD:
      'M 100,4 C 70,6 38,5 14,8 C 7,9 5,28 7,52 C 8,64 9,70 9,72 L 15,76 L 8,80 C 8,88 10,93 18,94 C 44,96 74,93 100,92',
    highlightD: 'M 14,12 C 11,34 11,58 14,88',
    hoverTiltDeg: 1.5,
  },
];

const PRELOAD_TEXTURES = [
  './textures/book-open-clean.webp',
  './textures/attribute-cartouche.webp',
  './textures/page-left-vellum.jpg',
  './textures/page-right-vellum.jpg',
  './textures/page-turn-left.jpg',
  './textures/page-turn-right.jpg',
  './textures/tab-vellum.jpg',
];

const CASCADE_TIMES = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1] as const;
const CASCADE_ROOT_ANGLES = [0, -8.5, -30, -60, -93, -126, -153, -172.5, -180] as const;
const CASCADE_FLEX_BELL = [0, -6.5, -12.5, -14.5, -13, -9.5, -5.5, -2.0, 0] as const;
const CASCADE_FLEX_WEIGHTS = [0, 0.82, 1.05, 1.25] as const;
const CASCADE_SEGMENTS = 4;

interface CascadeLeafSpec {
  id: string;
  delay: number;
  duration: number;
  zOffset: number;
  chapterHint: string;
  accentColor: string;
  isFinal?: boolean;
}

const DESKTOP_CASCADE_LEAVES: readonly CascadeLeafSpec[] = [
  { id: 'c1', delay: 0.26, duration: 0.58, zOffset: 8, chapterHint: 'Tesouro', accentColor: 'rgba(140, 94, 20, 0.16)' },
  { id: 'c2', delay: 0.4, duration: 0.6, zOffset: 6, chapterHint: 'Inventário', accentColor: 'rgba(122, 24, 24, 0.16)' },
  { id: 'c3', delay: 0.54, duration: 0.62, zOffset: 4, chapterHint: 'Magias', accentColor: 'rgba(69, 36, 102, 0.16)' },
  { id: 'c4', delay: 0.68, duration: 0.64, zOffset: 2, chapterHint: 'Perícias', accentColor: 'rgba(122, 24, 24, 0.16)' },
  { id: 'c5', delay: 0.84, duration: 0.78, zOffset: 0, chapterHint: 'Atributos', accentColor: 'rgba(36, 26, 17, 0.16)', isFinal: true },
];

const FlyleafPaperVisual: React.FC<{ side: 'front' | 'back'; chapterHint: string; accentColor: string }> = ({
  side,
  chapterHint,
  accentColor,
}) => (
  <div className="relative h-full w-full p-[6%] flex flex-col justify-between select-none">
    {/* Moldura dupla sutil evocando texto/tinta passando rapidamente no folheio */}
    <div
      className="h-full w-full border border-[#3a2819]/20 p-[6%] flex flex-col justify-between"
      style={{ boxShadow: 'inset 0 0 0 3px rgba(235, 217, 184, 0.35), inset 0 0 0 4px rgba(58, 40, 25, 0.12)' }}
    >
      <div className="flex items-center justify-between border-b pb-1" style={{ borderColor: accentColor }}>
        <span className="font-calligraphy text-xs tracking-wider text-[#2c1d10]/45">
          {side === 'front' ? chapterHint : 'Códice'}
        </span>
        <span className="h-1.5 w-1.5 rotate-45 border border-[#5e4427]/30" />
      </div>

      <div
        className="flex-1 my-3 opacity-65"
        style={{
          backgroundImage:
            'repeating-linear-gradient(180deg, rgba(60, 42, 24, 0.13) 0px, rgba(60, 42, 24, 0.13) 1px, transparent 1px, transparent 18px)',
        }}
      />

      <div className="h-[1px] w-full bg-[#3a2819]/18" />
    </div>
  </div>
);

interface CascadeLeafChainProps {
  index: number;
  spec: CascadeLeafSpec;
  onFinalComplete?: () => void;
}

const CascadeLeafChain: React.FC<CascadeLeafChainProps> = ({ index, spec, onFinalComplete }) => {
  const isRoot = index === 0;
  const weight = CASCADE_FLEX_WEIGHTS[index];

  const rotateYKeyframes = isRoot
    ? [...CASCADE_ROOT_ANGLES]
    : CASCADE_FLEX_BELL.map((deg) => deg * weight);

  const frontLeftPercent = -(index * 100);
  const backLeftPercent = -((CASCADE_SEGMENTS - 1 - index) * 100);

  const frontShadeOpacity = [0.02, 0.07 + index * 0.015, 0.14 + index * 0.02, 0.24, 0.3, 0.34, 0.28, 0.18, 0.08];
  const backShadeOpacity = [0.34, 0.34, 0.3, 0.24, 0.18, 0.12, 0.06, 0.02, 0];
  const crestHighlightOpacity = [0, 0.08, 0.16, 0.24, 0.28, 0.2, 0.1, 0.03, 0];

  const hingeStyle: React.CSSProperties = isRoot
    ? {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: '50%',
        width: '12.5%',
        transformOrigin: 'left center',
        transformStyle: 'preserve-3d',
        willChange: 'transform',
      }
    : {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 'calc(100% - 0.5px)',
        width: '100%',
        transformOrigin: 'left center',
        transformStyle: 'preserve-3d',
        willChange: 'transform',
      };

  const leafContent = (
    <motion.div
      style={hingeStyle}
      initial={{ rotateY: 0 }}
      animate={{ rotateY: rotateYKeyframes }}
      transition={{
        duration: spec.duration,
        delay: spec.delay,
        times: [...CASCADE_TIMES],
        ease: 'linear',
      }}
      onAnimationComplete={isRoot && spec.isFinal ? onFinalComplete : undefined}
    >
      {/* Face Frontal da Folha Passando */}
      <div
        className="turn-strip-face absolute inset-0 overflow-hidden pointer-events-none select-none"
        style={{
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          transform: 'rotateY(0deg) translateZ(0.3px)',
        }}
        aria-hidden="true"
      >
        <div
          className="absolute top-0 bottom-0"
          style={{
            left: `${frontLeftPercent}%`,
            width: '400%',
            backgroundColor: '#e5d1ab',
            backgroundImage: 'url(./textures/page-turn-right.jpg)',
            backgroundSize: '100% 100%',
          }}
        >
          <FlyleafPaperVisual side="front" chapterHint={spec.chapterHint} accentColor={spec.accentColor} />
        </div>

        <motion.div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to right, rgba(255,244,214,0.06), rgba(255,244,214,0.34) 52%, rgba(255,244,214,0.08))',
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: crestHighlightOpacity }}
          transition={{ duration: spec.duration, delay: spec.delay, times: [...CASCADE_TIMES], ease: 'linear' }}
        />

        <motion.div
          className="absolute inset-0 pointer-events-none bg-[#170c05]"
          initial={{ opacity: 0.02 }}
          animate={{ opacity: frontShadeOpacity }}
          transition={{ duration: spec.duration, delay: spec.delay, times: [...CASCADE_TIMES], ease: 'linear' }}
        />
      </div>

      {/* Verso da Folha Passando */}
      <div
        className="turn-strip-face absolute inset-0 overflow-hidden pointer-events-none select-none"
        style={{
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          transform: 'rotateY(180deg) translateZ(0.3px)',
        }}
        aria-hidden="true"
      >
        <div
          className="absolute top-0 bottom-0"
          style={{
            left: `${backLeftPercent}%`,
            width: '400%',
            backgroundColor: '#e5d1ab',
            backgroundImage: 'url(./textures/page-turn-left.jpg)',
            backgroundSize: '100% 100%',
          }}
        >
          <FlyleafPaperVisual side="back" chapterHint={spec.chapterHint} accentColor={spec.accentColor} />
        </div>

        <motion.div
          className="absolute inset-0 pointer-events-none bg-[#160b05]"
          initial={{ opacity: 0.34 }}
          animate={{ opacity: backShadeOpacity }}
          transition={{ duration: spec.duration, delay: spec.delay, times: [...CASCADE_TIMES], ease: 'linear' }}
        />
      </div>

      {index < CASCADE_SEGMENTS - 1 && (
        <CascadeLeafChain index={index + 1} spec={spec} onFinalComplete={onFinalComplete} />
      )}
    </motion.div>
  );

  if (isRoot && spec.zOffset !== 0) {
    return (
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          transform: `translateZ(${spec.zOffset}px)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {leafContent}
      </div>
    );
  }

  return leafContent;
};

export const GrimoireFrame: React.FC<GrimoireFrameProps> = ({
  activeTab,
  theme,
  turnSeq = 0,
  turnDirection = 1,
  openingKey = 0,
  coverState = 'open',
  characterName,
  onOpenCover,
  onCompleteOpening,
  onTabChange,
  children,
}) => {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const openingFinishedRef = useRef(false);
  const isGothic = theme === 'gothic-dark';
  const [isCoverHovered, setIsCoverHovered] = useState(false);
  const [isDesktopViewport, setIsDesktopViewport] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktopViewport(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isClosed = coverState === 'closed';
  const coverHovered = isClosed && isCoverHovered;
  const isOpening = coverState === 'opening';
  const showDesktopCoverOpening = isOpening && isDesktopViewport;
  const showMobileCoverOpening = isOpening && !isDesktopViewport;

  const handleCoverClick = useCallback(() => {
    setIsCoverHovered(false);
    onOpenCover?.();
  }, [onOpenCover]);

  const completeOpeningOnce = useCallback(() => {
    if (openingFinishedRef.current) return;
    openingFinishedRef.current = true;
    onCompleteOpening?.();
  }, [onCompleteOpening]);

  useEffect(() => {
    if (!isOpening) {
      openingFinishedRef.current = false;
      return;
    }
    // Timer de segurança caso reducedMotion ou aba em segundo plano pulem callbacks
    const fallbackMs = isDesktopViewport ? 1950 : 1280;
    const timer = window.setTimeout(completeOpeningOnce, fallbackMs);
    return () => window.clearTimeout(timer);
  }, [isOpening, openingKey, isDesktopViewport, completeOpeningOnce]);

  // Pré-carrega texturas do miolo enquanto o Códice repousa fechado sobre a mesa
  useEffect(() => {
    if (typeof window === 'undefined') return;
    PRELOAD_TEXTURES.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  const handleTabNavKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let targetIdx: number | null = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      targetIdx = (idx + 1) % TABS.length;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      targetIdx = (idx - 1 + TABS.length) % TABS.length;
    } else if (e.key === 'Home') {
      targetIdx = 0;
    } else if (e.key === 'End') {
      targetIdx = TABS.length - 1;
    }

    if (targetIdx !== null) {
      e.preventDefault();
      const targetTab = TABS[targetIdx];
      onTabChange(targetTab.id);
      window.requestAnimationFrame(() => {
        tabRefs.current[targetIdx]?.focus();
      });
    }
  };

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden flex flex-col items-center justify-center py-2 sm:py-3 px-2 sm:px-4 select-none"
      style={{
        backgroundColor: '#0b0806',
        backgroundImage:
          'radial-gradient(ellipse at 52% 52%, rgba(38, 25, 14, 0.32) 0%, rgba(11, 8, 6, 0.94) 72%, #060403 100%), url(./textures/wood-desk.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        ['--mobile-vellum-bg' as string]: 'url(./textures/page-right-vellum.jpg)',
      }}
    >
      {/* Escurecimento sutil da mesa para manter o contraste escuro da referência */}
      <div className="pointer-events-none fixed inset-0 bg-[#070504]/68" />

      {/* CAPA FECHADA NO MOBILE/TABLET (< lg) — TOQUE PARA ABRIR O TOMO */}
      {isClosed && !isDesktopViewport && (
        <div
          className="relative z-20 flex w-full max-w-[390px] items-center justify-center py-4"
          style={{ perspective: '2400px' }}
        >
          <div className="relative w-full aspect-[664/732]" style={{ perspective: '2400px' }}>
            {/* Bloco lateral de folhas empilhadas recuado atrás da tampa */}
            <div
              className="pointer-events-none absolute top-[6px] bottom-[-6px] left-2 right-[-7px] rounded-r-xl border-r-[5px] border-b-[5px] border-[#24160c] shadow-[0_28px_60px_rgba(0,0,0,0.92)]"
              style={{
                backgroundColor: '#d7c39c',
                backgroundImage:
                  'repeating-linear-gradient(180deg, rgba(62,42,24,0.18) 0px, rgba(62,42,24,0.18) 1px, transparent 1px, transparent 3px)',
                transform: 'translateZ(-3px)',
              }}
            />

            <motion.div
              className="pointer-events-none relative h-full w-full"
              style={{ transformOrigin: 'left center', transformStyle: 'preserve-3d' }}
              initial={false}
              animate={{
                rotateY: coverHovered ? -4 : 0,
                scale: coverHovered ? 1.008 : 1,
              }}
              transition={{ type: 'spring', stiffness: 320, damping: 38, mass: 0.9 }}
            >
              <LeatherCoverFace characterName={characterName} />
            </motion.div>

            <button
              type="button"
              onClick={handleCoverClick}
              onMouseEnter={() => setIsCoverHovered(true)}
              onMouseLeave={() => setIsCoverHovered(false)}
              className="absolute inset-0 cursor-pointer focus:outline-none bg-transparent"
              style={{ transform: 'translateZ(20px)' }}
              aria-label="Abrir Códice do Aventureiro"
            />
          </div>
        </div>
      )}

      {/* Palco Central do Grimório (Capa Fechada no Desktop -> Abertura 3D -> Livro Aberto + Abas) */}
      {!(isClosed && !isDesktopViewport) && (
        <div className="relative z-10 w-full max-w-[1360px] lg:pl-[104px]">
          {/* NAVEGAÇÃO MOBILE (< lg) — FÓLIO COMPACTO */}
          {!isClosed && (
            <nav
              aria-label="Navegação Mobile do Grimório"
              className="no-print flex lg:hidden gap-1.5 mb-2 overflow-x-auto pb-1"
            >
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onTabChange(tab.id)}
                    className={`flex-1 whitespace-nowrap rounded-sm border px-2.5 py-1.5 font-serif italic text-xs font-bold transition ${
                      isActive
                        ? 'border-[#3a2a1a] bg-[#e5d0ab] text-[#1a1109] shadow'
                        : 'border-[#4a3723]/60 bg-[#21170e]/80 text-[#c2b29a]'
                    }`}
                  >
                    {tab.label.replace('\n', ' ')}
                  </button>
                );
              })}
            </nav>
          )}

          {/* O LIVRO FÍSICO ABERTO / FECHADO (1328 x 732 — PROPORÇÃO EXATA DA REFERÊNCIA) */}
          <motion.div
            className="relative mx-auto w-full lg:aspect-[1328/732] max-w-[1260px]"
            initial={false}
            animate={
              isClosed && isDesktopViewport
                ? { x: 'calc(-25% - 52px)', scale: 0.96 }
                : { x: 0, scale: 1 }
            }
            transition={{
              duration: 0.98,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              // Com a mesa limpa ao redor, aproveita praticamente toda a altura visível
              maxHeight: 'calc(100vh - 28px)',
            }}
          >
            {/* Sombra realista projetada pelo livro aberto sobre a mesa (oculta enquanto fechado) */}
            {!isClosed && (
              <motion.div
                initial={showDesktopCoverOpening ? { opacity: 0 } : false}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.42, delay: showDesktopCoverOpening ? 0.18 : 0, ease: 'easeOut' }}
                className="pointer-events-none hidden lg:block absolute inset-[2%] rounded-xl shadow-[0_26px_65px_rgba(0,0,0,0.95)]"
              />
            )}

            {/* ABAS LATERAIS EM PERGAMINHO ORGÂNICO INTEGRADAS ÀS PÁGINAS (EMERGEM AO FINAL DA CASCATA NO PERFIL) */}
            {!isClosed && (
              <motion.nav
                aria-label="Abas do Grimório"
                role="tablist"
                aria-orientation="vertical"
                initial={showDesktopCoverOpening ? { opacity: 0, x: 16 } : false}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.44,
                  delay: showDesktopCoverOpening ? 1.14 : 0,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="no-print hidden lg:block pointer-events-none absolute inset-y-0 left-0 w-full"
              >
                {/* ClipPaths SVG normalizados (0..1) preservando curvas orgânicas e entalhes de papel */}
                <svg className="absolute h-0 w-0 pointer-events-none" aria-hidden="true">
                  <defs>
                    {TABS.map((tab) => (
                      <clipPath key={`clip-${tab.id}`} id={`grimoire-tab-clip-${tab.id}`} clipPathUnits="objectBoundingBox">
                        <path d={tab.clipPathD} />
                      </clipPath>
                    ))}
                  </defs>
                </svg>

                {TABS.map((tab, idx) => {
                  const isActive = activeTab === tab.id;
                  const targetWidth = isActive ? tab.activeWidth : tab.inactiveWidth;
                  const targetRight = isActive ? '94.3%' : '98.35%';
                  const ripplePhase = turnSeq > 0 ? (turnDirection >= 0 ? -1 : 1) * (idx % 2 === 0 ? 1 : -0.7) : 0;

                  return (
                    <motion.div
                      key={tab.id}
                      className="pointer-events-none absolute"
                      style={{
                        top: tab.topPercent,
                        height: tab.heightPercent,
                        // Aba ativa (z-22) estende-se sobre a pilha até o interior da página aberta;
                        // Abas inativas (z-7) ficam encaixadas POR TRÁS da capa/pilha lateral do livro (z-8)!
                        zIndex: isActive ? 22 : 7,
                        perspective: '800px',
                        filter: isActive
                          ? 'drop-shadow(-5px 7px 9px rgba(0, 0, 0, 0.72))'
                          : 'drop-shadow(-3px 5px 7px rgba(0, 0, 0, 0.7))',
                        // Aba ativa dissolve somente sobre o pergaminho claro da página aberta (90% -> 100%)
                        ...(isActive
                          ? {
                              WebkitMaskImage:
                                'linear-gradient(to right, #000 0%, #000 90%, transparent 100%)',
                              maskImage:
                                'linear-gradient(to right, #000 0%, #000 90%, transparent 100%)',
                            }
                          : {}),
                      }}
                      initial={false}
                      animate={{
                        width: targetWidth,
                        right: targetRight,
                        y: turnSeq > 0 && !isActive ? [0, ripplePhase * 2.1, -ripplePhase * 1.1, ripplePhase * 0.4, 0] : 0,
                      }}
                      transition={{
                        width: { type: 'spring', stiffness: 350, damping: 29, mass: 0.8 },
                        right: { type: 'spring', stiffness: 350, damping: 29, mass: 0.8 },
                        y: { duration: 0.78, times: [0, 0.25, 0.55, 0.8, 1], ease: 'easeInOut' },
                      }}
                    >
                      <motion.button
                        ref={(el) => {
                          tabRefs.current[idx] = el;
                        }}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        tabIndex={isActive ? 0 : -1}
                        onClick={() => onTabChange(tab.id)}
                        onKeyDown={(e) => handleTabNavKeyDown(e, idx)}
                        initial={false}
                        animate={{
                          x: isActive ? -2 : 0,
                          rotateY: isActive ? -3.5 : 0,
                          rotateZ: 0,
                        }}
                        whileHover={{
                          x: isActive ? -6 : -13,
                          rotateY: isActive ? -6 : -14,
                          rotateZ: tab.hoverTiltDeg,
                          filter: isActive ? 'brightness(1.05)' : 'brightness(0.98) saturate(1.05)',
                        }}
                        whileTap={{
                          scale: 0.975,
                          x: -2,
                          rotateY: -2,
                        }}
                        transition={{ type: 'spring', stiffness: 390, damping: 24, mass: 0.7 }}
                        className="pointer-events-auto relative h-full w-full flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#c79d58]"
                        style={{
                          transformOrigin: 'right center',
                          clipPath: `url(#grimoire-tab-clip-${tab.id})`,
                          backgroundColor: isActive ? '#ecd9b7' : '#c6a473',
                          backgroundImage: 'url(./textures/tab-vellum.jpg)',
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                          backgroundBlendMode: isActive ? 'normal' : 'multiply',
                          filter: isActive ? 'brightness(1.04)' : 'brightness(0.84) saturate(1.06)',
                        }}
                        title={`Ir para ${tab.label.replace('\n', ' ')}`}
                      >
                        {/* Sombreamento orgânico de profundidade entre as folhas & dobra de página */}
                        <span
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background: isActive
                              ? 'linear-gradient(to left, rgba(255,248,232,0.10) 0%, rgba(255,246,225,0.22) 28%, transparent 65%, rgba(42,26,12,0.16) 100%)'
                              : 'linear-gradient(to left, rgba(16,8,3,0.74) 0%, rgba(32,18,8,0.34) 22%, transparent 56%, rgba(28,17,8,0.26) 100%)',
                          }}
                          aria-hidden="true"
                        />

                        {/* Traço artesanal em tinta preta suavizada acompanhando recorte e entalhes */}
                        <svg
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          className="pointer-events-none absolute inset-0 h-full w-full"
                          aria-hidden="true"
                        >
                          <path
                            d={tab.highlightD}
                            fill="none"
                            stroke="rgba(255,248,230,0.45)"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            vectorEffect="non-scaling-stroke"
                          />
                          <path
                            d={tab.inkStrokeD}
                            fill="none"
                            stroke={isActive ? 'rgba(38,24,12,0.88)' : 'rgba(34,21,10,0.84)'}
                            strokeWidth={isActive ? '1.6' : '1.35'}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            vectorEffect="non-scaling-stroke"
                          />
                        </svg>

                        {/* Rótulo caligráfico centralizado na faixa visível fora da encadernação */}
                        <span
                          className={`relative z-10 font-calligraphy text-[#181009] leading-[1.12] text-center whitespace-pre-line select-none ${
                            tab.vertical
                              ? 'tab-vertical-text text-[15px] tracking-wide'
                              : 'text-[14.5px] xl:text-[16.5px]'
                          } ${isActive ? 'font-bold' : 'font-semibold opacity-90'}`}
                          style={{
                            paddingLeft: tab.vertical ? '6px' : '12px',
                            paddingRight: isActive ? '62px' : '18px',
                          }}
                        >
                          {tab.label}
                        </span>
                      </motion.button>
                    </motion.div>
                  );
                })}
              </motion.nav>
            )}

            {/* CAMADA BASE DO LIVRO ABERTO: PNG EM 2K (CAPA + PILHAS DE FOLHAS + LOMBADA) */}
            {!isClosed && (
              <>
                <motion.img
                  src="./textures/book-open-clean.webp"
                  alt=""
                  draggable={false}
                  initial={showDesktopCoverOpening ? { clipPath: 'inset(0% 0% 0% 50%)' } : false}
                  animate={
                    showDesktopCoverOpening
                      ? { clipPath: ['inset(0% 0% 0% 50%)', 'inset(0% 0% 0% 50%)', 'inset(0% 0% 0% 0%)'] }
                      : { clipPath: 'none' }
                  }
                  transition={
                    showDesktopCoverOpening
                      ? { duration: 0.78, times: [0, 0.28, 0.56], ease: [0.22, 1, 0.36, 1] }
                      : { duration: 0 }
                  }
                  className={`hidden lg:block pointer-events-none absolute inset-0 w-full h-full object-fill z-[8] select-none ${
                    isGothic ? 'brightness-90 contrast-105' : ''
                  }`}
                />

                {/* CONTEÚDO ÚNICO DO LIVRO: z-[12] + folhas de guarda opacas que dão lugar à aba Perfil ao final do folheio */}
                {showDesktopCoverOpening ? (
                  <motion.div
                    initial={{ clipPath: 'inset(0% 0% 0% 50%)' }}
                    animate={{
                      clipPath: ['inset(0% 0% 0% 50%)', 'inset(0% 0% 0% 50%)', 'inset(0% 0% 0% 0%)'],
                    }}
                    transition={{
                      duration: 0.78,
                      times: [0, 0.28, 0.56],
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="relative z-20 lg:z-[12] mobile-vellum-surface rounded-lg border-[6px] border-[#24170d] p-3 shadow-2xl lg:rounded-none lg:border-0 lg:p-0 lg:shadow-none lg:bg-none lg:absolute lg:top-[3.6%] lg:bottom-[4.4%] lg:left-[4.2%] lg:right-[4.2%]"
                  >
                    {children}

                    {/* Folha de guarda esquerda: opaca até a 5ª folha pousar revelando Identidade do Personagem */}
                    <motion.div
                      className="pointer-events-none hidden lg:block absolute inset-y-0 left-0 right-1/2 z-[15]"
                      style={{
                        backgroundColor: '#e5d1ab',
                        backgroundImage: 'url(./textures/page-turn-left.jpg)',
                        backgroundSize: '100% 100%',
                      }}
                      initial={{ opacity: 1 }}
                      animate={{ opacity: [1, 1, 0] }}
                      transition={{ duration: 1.6, times: [0, 0.78, 1], ease: [0.22, 1, 0.36, 1] }}
                    >
                      <FlyleafPaperVisual
                        side="back"
                        chapterHint="Prólogo"
                        accentColor="rgba(58, 40, 25, 0.16)"
                      />
                    </motion.div>

                    {/* Folha de guarda direita: opaca até a última folha começar a levantar revelando Crônicas & Aparência */}
                    <motion.div
                      className="pointer-events-none hidden lg:block absolute inset-y-0 left-1/2 right-0 z-[15]"
                      style={{
                        backgroundColor: '#e5d1ab',
                        backgroundImage: 'url(./textures/page-turn-right.jpg)',
                        backgroundSize: '100% 100%',
                      }}
                      initial={{ opacity: 1 }}
                      animate={{ opacity: [1, 1, 0] }}
                      transition={{ duration: 1.04, times: [0, 0.8, 1], ease: [0.22, 1, 0.36, 1] }}
                    >
                      <FlyleafPaperVisual
                        side="front"
                        chapterHint="Índice"
                        accentColor="rgba(58, 40, 25, 0.16)"
                      />
                    </motion.div>
                  </motion.div>
                ) : (
                  <div className="relative z-20 lg:z-auto mobile-vellum-surface rounded-lg border-[6px] border-[#24170d] p-3 shadow-2xl lg:rounded-none lg:border-0 lg:p-0 lg:shadow-none lg:bg-none lg:absolute lg:top-[3.6%] lg:bottom-[4.4%] lg:left-[4.2%] lg:right-[4.2%]">
                    {children}
                  </div>
                )}

                {/* Penumbra quente do modo noturno aplicada só como película para jamais achatar preserve-3d */}
                {isGothic && (
                  <div className="no-print pointer-events-none hidden lg:block absolute inset-[3.6%_4.2%_4.4%_4.2%] z-[22] bg-[#160d06]/18 mix-blend-multiply" />
                )}
              </>
            )}

            {/* CAPA FECHADA INTERATIVA (DESKTOP — CENTRALIZADA NA MESA; CLIQUE ABRE O TOMO) */}
            {isClosed && isDesktopViewport && (
              <div
                className="no-print hidden lg:block absolute inset-0 z-50"
                style={{ perspective: '3500px' }}
              >
                {/* Maço fechado de folhas empilhadas recuado no eixo Z (-3px) para não colidir com a tampa */}
                <div
                  className="pointer-events-none absolute top-[8px] bottom-[-5px] left-[51%] right-[-6px] rounded-r-xl border-r-[5px] border-b-[5px] border-[#211309] shadow-[0_32px_75px_rgba(0,0,0,0.96)]"
                  style={{
                    backgroundColor: '#d7c39c',
                    backgroundImage:
                      'repeating-linear-gradient(180deg, rgba(62,42,24,0.18) 0px, rgba(62,42,24,0.18) 1px, transparent 1px, transparent 3px)',
                    transform: 'translateZ(-3px)',
                  }}
                />

                {/* Capa visual animada em 3D diretamente sob o contexto de perspectiva (sem botão pai achatando) */}
                <motion.div
                  className="pointer-events-none absolute top-0 bottom-0 left-[50%] right-0"
                  style={{
                    transformOrigin: 'left center',
                    transformStyle: 'preserve-3d',
                  }}
                  initial={false}
                  animate={{
                    rotateY: coverHovered ? -3.5 : 0,
                  }}
                  transition={{ type: 'spring', stiffness: 320, damping: 38, mass: 0.9 }}
                >
                  <LeatherCoverFace characterName={characterName} />
                </motion.div>

                {/* Área de clique/hover estacionária (não encolhe na inclinação nem dispara flicker na borda) */}
                <button
                  type="button"
                  onClick={handleCoverClick}
                  onMouseEnter={() => setIsCoverHovered(true)}
                  onMouseLeave={() => setIsCoverHovered(false)}
                  className="absolute top-0 bottom-0 left-[50%] right-0 cursor-pointer focus:outline-none bg-transparent"
                  style={{ transform: 'translateZ(20px)' }}
                  aria-label="Abrir Códice do Aventureiro"
                />
              </div>
            )}

            {/* ANIMAÇÃO DE ABERTURA FÍSICA MOBILE (< lg) COM PÁGINAS PASSANDO ATÉ O PERFIL */}
            {showMobileCoverOpening && (
              <motion.div
                key={`mobile-cover-opening-${openingKey}`}
                className="no-print lg:hidden pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
                style={{ perspective: '2400px' }}
                initial={{ opacity: 1 }}
                animate={{ opacity: [1, 1, 0] }}
                transition={{ duration: 1.02, times: [0, 0.78, 1], ease: 'easeOut' }}
              >
                <div
                  className="relative w-full max-w-[390px] aspect-[664/732]"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Folha base do fólio mobile sob a cascata */}
                  <div
                    className="absolute inset-0 rounded-r-xl border-[3px] border-[#24160c] shadow-2xl"
                    style={{
                      backgroundImage: 'url(./textures/page-right-vellum.jpg)',
                      backgroundSize: 'cover',
                    }}
                  >
                    <FlyleafPaperVisual
                      side="front"
                      chapterHint="Perfil"
                      accentColor="rgba(58, 40, 25, 0.2)"
                    />
                  </div>

                  {/* Três páginas rápidas passando em cascata no fólio mobile */}
                  {[0, 1, 2].map((leafIdx) => (
                    <motion.div
                      key={`mob-leaf-${leafIdx}`}
                      className="absolute inset-0 rounded-r-xl border border-[#3a2819]/40 shadow-lg"
                      style={{
                        transformOrigin: 'left center',
                        transformStyle: 'preserve-3d',
                        backgroundImage: 'url(./textures/page-turn-right.jpg)',
                        backgroundSize: '100% 100%',
                        willChange: 'transform, opacity',
                      }}
                      initial={{ rotateY: 0, opacity: 1 }}
                      animate={{ rotateY: -124, opacity: [1, 1, 0] }}
                      transition={{
                        rotateY: {
                          duration: 0.44,
                          delay: 0.16 + leafIdx * 0.13,
                          ease: [0.28, 0.05, 0.2, 1],
                        },
                        opacity: {
                          duration: 0.44,
                          delay: 0.16 + leafIdx * 0.13,
                          times: [0, 0.65, 1],
                        },
                      }}
                      onAnimationComplete={leafIdx === 2 ? completeOpeningOnce : undefined}
                    >
                      <FlyleafPaperVisual
                        side="front"
                        chapterHint={['Inventário', 'Magias', 'Perícias'][leafIdx]}
                        accentColor="rgba(122, 24, 24, 0.18)"
                      />
                    </motion.div>
                  ))}

                  {/* Capa frontal em couro abrindo primeiro */}
                  <motion.div
                    className="absolute inset-0"
                    style={{ transformOrigin: 'left center', transformStyle: 'preserve-3d', willChange: 'transform, opacity' }}
                    initial={{ rotateY: 0, scale: 1, opacity: 1 }}
                    animate={{ rotateY: -130, scale: 1.02, opacity: [1, 1, 0] }}
                    transition={{
                      rotateY: { duration: 0.5, ease: [0.28, 0.05, 0.2, 1] },
                      scale: { duration: 0.5, ease: 'easeOut' },
                      opacity: { duration: 0.5, times: [0, 0.7, 1], ease: 'easeOut' },
                    }}
                  >
                    <LeatherCoverFace characterName={characterName} />
                  </motion.div>
                </div>
              </motion.div>
            )}

            {/* ANIMAÇÃO DE ABERTURA FÍSICA DA CAPA + CASCATA DE PÁGINAS PASSANDO ATÉ INICIAR EM PERFIL */}
            {showDesktopCoverOpening && (
              <div
                key={`cover-opening-${openingKey}`}
                onClick={completeOpeningOnce}
                role="presentation"
                title="Clique para finalizar abertura imediatamente"
                className="no-print hidden lg:block absolute inset-0 z-50 cursor-pointer"
                style={{ perspective: '4000px', transformStyle: 'preserve-3d' }}
              >
                {/* Sombra suave varrendo o livro conforme a capa e as páginas passam para a esquerda */}
                <motion.div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(ellipse at 36% 50%, rgba(10,6,3,0.44) 0%, rgba(10,6,3,0.16) 46%, transparent 76%)',
                  }}
                  initial={{ opacity: 0.4 }}
                  animate={{ opacity: [0.4, 0.68, 0.55, 0] }}
                  transition={{ duration: 1.48, times: [0, 0.28, 0.72, 1], ease: 'easeOut' }}
                />

                {/* Cascata 3D de 4 folhas em pergaminho articuladas passando em sequência contínua até o Perfil */}
                <div
                  className="pointer-events-none absolute top-[3.6%] bottom-[4.4%] left-[4.2%] right-[4.2%]"
                  style={{ perspective: '4600px', transformStyle: 'preserve-3d' }}
                >
                  {DESKTOP_CASCADE_LEAVES.map((spec) => (
                    <CascadeLeafChain
                      key={spec.id}
                      index={0}
                      spec={spec}
                      onFinalComplete={spec.isFinal ? completeOpeningOnce : undefined}
                    />
                  ))}
                </div>

                {/* Capa Frontal de Couro Antigo abrindo primeiro (0deg -> -180deg) com arco fluido contínuo */}
                <motion.div
                  className="pointer-events-none absolute top-0 bottom-0 left-[50%] right-0"
                  style={{
                    transformOrigin: 'left center',
                    transformStyle: 'preserve-3d',
                    willChange: 'transform',
                    zIndex: 55,
                  }}
                  initial={{ rotateY: 0, scale: 1 }}
                  animate={{
                    rotateY: -180,
                    scale: [1, 1.022, 1],
                  }}
                  transition={{
                    rotateY: { duration: 0.78, ease: [0.3, 0.05, 0.18, 1] },
                    scale: { duration: 0.78, times: [0, 0.42, 1], ease: 'easeInOut' },
                  }}
                >
                  {/* Face Externa da Capa idêntica à capa fechada */}
                  <div
                    className="absolute inset-0"
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transform: 'rotateY(0deg) translateZ(0.4px)',
                    }}
                  >
                    <LeatherCoverFace characterName={characterName} />
                  </div>

                  {/* Verso Interno da Capa dissolvendo suavemente antes das folhas pousarem */}
                  <motion.div
                    className="absolute inset-0 rounded-l-xl border-[6px] border-[#211309] shadow-inner p-5"
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg) translateZ(0.4px)',
                      backgroundColor: '#d9c5a0',
                      backgroundImage: 'url(./textures/page-left-vellum.jpg)',
                      backgroundSize: 'cover',
                    }}
                    initial={{ opacity: 1 }}
                    animate={{ opacity: [1, 1, 0] }}
                    transition={{ duration: 0.88, times: [0, 0.62, 0.96], ease: 'easeOut' }}
                  >
                    <div className="w-full h-full border border-[#543c24]/40" />
                  </motion.div>
                </motion.div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
};
