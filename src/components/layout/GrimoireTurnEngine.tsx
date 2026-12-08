import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { ActiveTab, CharacterSheet } from '../../types/dnd';

export interface TurningState {
  fromTab: ActiveTab;
  toTab: ActiveTab;
  direction: number;
  id?: number;
}

interface GrimoireTurnEngineProps {
  activeTab: ActiveTab;
  sheet: CharacterSheet;
  turningState: TurningState | null;
  lastDirection?: number;
  mobileSubPage?: 'left' | 'right';
  onMobileSubPageChange?: (side: 'left' | 'right') => void;
  onTurnComplete: () => void;
  renderPage: (tab: ActiveTab, page: 'left' | 'right' | 'both') => React.ReactNode;
}

const TURN_DURATION_S = 0.44;

const TAB_TITLES: Record<ActiveTab, { left: string; right: string }> = {
  profile: { left: 'Identidade', right: 'Crônicas' },
  'attributes-skills': { left: 'Atributos', right: 'Perícias' },
  features: { left: 'Habilidades', right: 'Editor' },
  spells: { left: 'Conjuração', right: 'Magias' },
  inventory: { left: 'Moedas', right: 'Inventário' },
};

const useIsDesktop = () => {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
};

interface TurningParchmentFaceProps {
  heading: string;
}

const TurningParchmentFace: React.FC<TurningParchmentFaceProps> = ({ heading }) => (
  <div className="relative h-full w-full p-[6%] flex flex-col justify-between select-none">
    <div
      className="h-full w-full border border-[#3a2819]/24 p-[6%] flex flex-col justify-between"
      style={{
        boxShadow:
          'inset 0 0 0 3px rgba(235, 217, 184, 0.35), inset 0 0 0 4px rgba(58, 40, 25, 0.12)',
      }}
    >
      <div className="flex items-center justify-between border-b border-[#3a2819]/20 pb-1.5">
        <span className="font-calligraphy text-lg tracking-wide text-[#2c1d10]/55">
          {heading}
        </span>
        <span className="h-1.5 w-1.5 rotate-45 border border-[#5e4427]/35" />
      </div>
      <div
        className="flex-1 my-4 opacity-55"
        style={{
          backgroundImage:
            'repeating-linear-gradient(180deg, rgba(60, 42, 24, 0.13) 0px, rgba(60, 42, 24, 0.13) 1px, transparent 1px, transparent 22px)',
        }}
      />
      <div className="h-[1px] w-full bg-[#3a2819]/18" />
    </div>
  </div>
);

interface SingleTurnLeafProps {
  isForward: boolean;
  fromTab: ActiveTab;
  toTab: ActiveTab;
  onComplete: () => void;
}

/**
 * Folha 3D única ultra-leve acelerada por GPU (apenas textura de pergaminho + título do capítulo):
 * evita duplicar árvores DOM de abas inteiras durante a virada, mantendo resposta instantânea a 60fps.
 */
const SingleTurnLeaf: React.FC<SingleTurnLeafProps> = ({
  isForward,
  fromTab,
  toTab,
  onComplete,
}) => {
  const targetAngle = isForward ? -180 : 180;
  const frontBgUrl = isForward ? './textures/page-turn-right.jpg' : './textures/page-turn-left.jpg';
  const backBgUrl = isForward ? './textures/page-turn-left.jpg' : './textures/page-turn-right.jpg';
  const frontTitle = isForward ? TAB_TITLES[fromTab].right : TAB_TITLES[fromTab].left;
  const backTitle = isForward ? TAB_TITLES[toTab].left : TAB_TITLES[toTab].right;

  return (
    <motion.div
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: isForward ? '50%' : '0%',
        width: '50%',
        transformOrigin: isForward ? 'left center' : 'right center',
        transformStyle: 'preserve-3d',
        willChange: 'transform',
      }}
      initial={{ rotateY: 0 }}
      animate={{ rotateY: targetAngle }}
      transition={{
        duration: TURN_DURATION_S,
        ease: [0.32, 0.04, 0.22, 1],
      }}
      onAnimationComplete={onComplete}
    >
      {/* FACE FRONTAL */}
      <div
        className="turn-strip-face absolute inset-0 overflow-hidden pointer-events-none select-none"
        style={{
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          transform: 'rotateY(0deg) translateZ(0.4px)',
          backgroundColor: '#e5d1ab',
          backgroundImage: `url(${frontBgUrl})`,
          backgroundSize: '100% 100%',
        }}
        aria-hidden="true"
      >
        <TurningParchmentFace heading={frontTitle} />

        {/* Dobra próxima à lombada */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isForward
              ? 'linear-gradient(to right, rgba(22,12,5,0.22), transparent 22%)'
              : 'linear-gradient(to left, rgba(22,12,5,0.22), transparent 22%)',
          }}
        />

        {/* Sombra dinâmica conforme a folha gira */}
        <motion.div
          className="absolute inset-0 pointer-events-none bg-[#170c05]"
          initial={{ opacity: 0.02 }}
          animate={{ opacity: [0.02, 0.26, 0.34] }}
          transition={{ duration: TURN_DURATION_S, times: [0, 0.48, 1], ease: 'linear' }}
        />
      </div>

      {/* FACE TRASEIRA */}
      <div
        className="turn-strip-face absolute inset-0 overflow-hidden pointer-events-none select-none"
        style={{
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          transform: `rotateY(${isForward ? 180 : -180}deg) translateZ(0.4px)`,
          backgroundColor: '#e5d1ab',
          backgroundImage: `url(${backBgUrl})`,
          backgroundSize: '100% 100%',
        }}
        aria-hidden="true"
      >
        <TurningParchmentFace heading={backTitle} />

        {/* Dobra próxima à lombada ao pousar */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isForward
              ? 'linear-gradient(to left, rgba(22,12,5,0.22), transparent 22%)'
              : 'linear-gradient(to right, rgba(22,12,5,0.22), transparent 22%)',
          }}
        />

        {/* Sombra interna clareando até o pouso */}
        <motion.div
          className="absolute inset-0 pointer-events-none bg-[#160b05]"
          initial={{ opacity: 0.32 }}
          animate={{ opacity: [0.32, 0.2, 0] }}
          transition={{ duration: TURN_DURATION_S, times: [0, 0.5, 1], ease: 'linear' }}
        />
      </div>
    </motion.div>
  );
};

/**
 * MOTOR DE VIRADA TRIDIMENSIONAL DO GRIMÓRIO (FASE 2)
 * ATENÇÃO À HIERARQUIA DE EMPILHAMENTO:
 * - O container raiz aqui NÃO cria contexto de empilhamento (sem z-index, perspective ou transform),
 *   permitindo que:
 *   - Páginas estáticas (z-10) + Sombra (z-[18]) fiquem ACIMA do livro-base (z-[8]) e ABAIXO da fita vermelha (z-[25]);
 *   - Apenas o invólucro da folha ativa (z-40, com perspective própria) arqueie POR CIMA da fita vermelha (z-[25]).
 */
export const GrimoireTurnEngine: React.FC<GrimoireTurnEngineProps> = ({
  activeTab,
  turningState,
  lastDirection = 1,
  mobileSubPage,
  onMobileSubPageChange,
  onTurnComplete,
  renderPage,
}) => {
  const isDesktop = useIsDesktop();
  const [internalSubPage, setInternalSubPage] = useState<'left' | 'right'>('left');
  const [subDirection, setSubDirection] = useState<number>(1);
  const completedTurnRef = useRef<string | null>(null);
  const currentSubPage = mobileSubPage ?? internalSubPage;

  const setSubPage = (next: 'left' | 'right') => {
    if (next === currentSubPage) return;
    setSubDirection(next === 'right' ? 1 : -1);
    if (onMobileSubPageChange) {
      onMobileSubPageChange(next);
    } else {
      setInternalSubPage(next);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const turnSignature = turningState
    ? `${turningState.fromTab}->${turningState.toTab}#${turningState.id ?? 0}`
    : null;

  const fireTurnCompleteOnce = () => {
    if (!turnSignature || completedTurnRef.current === turnSignature) return;
    completedTurnRef.current = turnSignature;
    onTurnComplete();
  };

  // No mobile, conclui a troca de aba de imediato para manter navegação instantânea; no desktop, timer de segurança (950ms)
  useEffect(() => {
    if (!turnSignature) return;
    completedTurnRef.current = null;

    if (!isDesktop) {
      completedTurnRef.current = turnSignature;
      onTurnComplete();
      return;
    }

    const timer = window.setTimeout(() => {
      if (completedTurnRef.current !== turnSignature) {
        completedTurnRef.current = turnSignature;
        onTurnComplete();
      }
    }, 640);
    return () => window.clearTimeout(timer);
  }, [turnSignature, isDesktop, onTurnComplete]);

  if (!isDesktop) {
    const titles = TAB_TITLES[activeTab];
    const animDir = currentSubPage === 'right' ? 1 : lastDirection || subDirection;

    return (
      <div className="w-full relative">
        {/* Seletor de Fólios (Página I / Página II) exclusivo para o Códice de Bolso */}
        <div className="no-print mx-2.5 mt-1.5 mb-2 flex items-center justify-center">
          <div
            role="tablist"
            aria-label="Páginas do capítulo"
            className="grid w-full max-w-[360px] grid-cols-2 border border-[var(--ink-border-soft)] bg-[#e8d5b3]/55 p-0.5 shadow-[inset_0_1px_2px_rgba(36,23,12,0.12)]"
          >
            {(
              [
                { side: 'left' as const, num: 'I', label: titles.left },
                { side: 'right' as const, num: 'II', label: titles.right },
              ] as const
            ).map(({ side, num, label }) => {
              const active = currentSubPage === side;
              return (
                <button
                  key={side}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSubPage(side)}
                  className={`relative py-1.5 px-2 font-serif text-xs transition-colors cursor-pointer ${
                    active
                      ? 'font-bold italic text-[var(--ink-accent)]'
                      : 'italic text-[#5c462e] hover:text-[#181009]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="mobile-folio-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 border border-[var(--ink-border)]/70 bg-[#f6ebd3]/90 shadow-[0_1px_4px_rgba(36,23,12,0.18)]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 flex items-center justify-center gap-1.5">
                    <span className="font-ink-num text-[9.5px] opacity-65">{num}</span>
                    <span>{label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="w-full relative overflow-x-clip">
          <AnimatePresence mode="wait" initial={false} custom={animDir}>
            <motion.div
              key={`${activeTab}-${currentSubPage}`}
              custom={animDir}
              className="w-full"
              variants={{
                enter: (dir: number) => ({
                  opacity: 0,
                  x: dir >= 0 ? 18 : -18,
                }),
                center: {
                  opacity: 1,
                  x: 0,
                },
                exit: (dir: number) => ({
                  opacity: 0,
                  x: dir >= 0 ? -16 : 16,
                }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {renderPage(activeTab, currentSubPage)}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    );
  }

  const isTurning = turningState !== null;
  const isForward = !turningState || turningState.direction >= 0;

  const leftTabToRender = isTurning
    ? isForward
      ? turningState.fromTab
      : turningState.toTab
    : activeTab;

  const rightTabToRender = isTurning
    ? isForward
      ? turningState.toTab
      : turningState.fromTab
    : activeTab;

  return (
    <div className="w-full h-full relative">
      {/* CAMADA BASE ESTÁTICA DAS DUAS PÁGINAS (z-10: acima do PNG base z-[8] e abaixo da fita z-[25]) */}
      <div className="relative z-10 grid grid-cols-2 w-full h-full items-stretch">
        <div className="w-full h-full relative overflow-hidden">
          {renderPage(leftTabToRender, 'left')}
        </div>
        <div className="w-full h-full relative overflow-hidden">
          {renderPage(rightTabToRender, 'right')}
        </div>
      </div>

      {/* SOMBRA PROJETADA DINÂMICA CONTÍNUA SOBRE AS PÁGINAS ESTÁTICAS (z-[18]: abaixo da fita z-[25]) */}
      {isTurning && turningState && (
        <motion.div
          key={`shadow-${turnSignature}`}
          className="absolute inset-0 z-[18] pointer-events-none overflow-hidden"
          aria-hidden="true"
        >
          <motion.div
            className="absolute top-0 bottom-0 w-[34%]"
            style={{
              left: isForward ? '46%' : '20%',
              background:
                'radial-gradient(ellipse at center, rgba(16,9,4,0.34) 0%, rgba(16,9,4,0.14) 48%, transparent 78%)',
              willChange: 'transform, opacity',
            }}
            initial={{ x: isForward ? '55%' : '-55%', opacity: 0 }}
            animate={{
              x: isForward ? '-115%' : '115%',
              opacity: [0, 0.75, 0.85, 0],
            }}
            transition={{ duration: TURN_DURATION_S, times: [0, 0.25, 0.65, 1], ease: [0.32, 0.04, 0.22, 1] }}
          />
        </motion.div>
      )}

      {/* FOLHA ÚNICA 3D ACELERADA POR GPU (z-40 + perspective 2600px) */}
      {isTurning && turningState && (
        <div
          key={`leaf-${turnSignature}`}
          className="absolute inset-0 z-40 pointer-events-none"
          style={{ perspective: '2600px', transformStyle: 'preserve-3d' }}
        >
          <SingleTurnLeaf
            isForward={isForward}
            fromTab={turningState.fromTab}
            toTab={turningState.toTab}
            onComplete={fireTurnCompleteOnce}
          />
        </div>
      )}
    </div>
  );
};
