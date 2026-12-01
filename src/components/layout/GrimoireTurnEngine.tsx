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
  onTurnComplete: () => void;
  renderPage: (tab: ActiveTab, page: 'left' | 'right' | 'both') => React.ReactNode;
}

const SEGMENT_COUNT = 5;
// Flexão progressiva: mais rígida junto à lombada (k=1) e mais maleável na borda externa (k=4). Soma = 4.0
const SEGMENT_FLEX_WEIGHTS = [0, 0.72, 0.94, 1.12, 1.22] as const;
// Amostragem densa C1 contínua (9 pontos) em interpolação linear: elimina frenagens artificiais no meio da virada
const TURN_TIMES = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1] as const;
const ROOT_ANGLE_SAMPLES = [0, 7.7, 28.1, 56.9, 90, 123.1, 151.9, 172.3, 180] as const;
const CHILD_FLEX_SAMPLES = [0, 6.2, 11.8, 13.8, 12.2, 8.8, 5.2, 1.8, 0] as const;
const TURN_DURATION_S = 0.76;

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

interface RecursiveLeafChainProps {
  index: number;
  isForward: boolean;
  fromTab: ActiveTab;
  toTab: ActiveTab;
  renderPage: (tab: ActiveTab, page: 'left' | 'right' | 'both') => React.ReactNode;
  onRootComplete: () => void;
}

/**
 * Cadeia articulada de 5 dobradiças aninhadas em preserve-3d (N=5 x 20% da página).
 * REGRA CRÍTICA: nenhum elemento de dobradiça (hinge) possui overflow:hidden ou filter,
 * evitando o achatamento de perspectiva do Chromium. O recorte fica isolado dentro das faces.
 */
const RecursiveLeafChain: React.FC<RecursiveLeafChainProps> = ({
  index,
  isForward,
  fromTab,
  toTab,
  renderPage,
  onRootComplete,
}) => {
  const sign = isForward ? -1 : 1;
  const isRoot = index === 0;
  const weight = SEGMENT_FLEX_WEIGHTS[index];

  // Curvatura contínua em arco parabólico C1 (soma máxima <= 179.5° em todos os quadros para z >= 0)
  const rotateYKeyframes = isRoot
    ? ROOT_ANGLE_SAMPLES.map((deg) => deg * sign)
    : CHILD_FLEX_SAMPLES.map((deg) => deg * weight * sign);

  // Offset de textura/conteúdo no eixo X dentro do container de 500% (= largura exata de 1 página)
  const frontLeftPercent = isForward ? -(index * 100) : -((SEGMENT_COUNT - 1 - index) * 100);
  const backLeftPercent = isForward ? -((SEGMENT_COUNT - 1 - index) * 100) : -(index * 100);

  const frontBgUrl = isForward ? './textures/page-turn-right.jpg' : './textures/page-turn-left.jpg';
  const backBgUrl = isForward ? './textures/page-turn-left.jpg' : './textures/page-turn-right.jpg';

  const frontPageSide = isForward ? 'right' : 'left';
  const backPageSide = isForward ? 'left' : 'right';

  const hingePositionStyle: React.CSSProperties = isRoot
    ? {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: isForward ? '50%' : '40%',
        width: '10%',
        transformOrigin: isForward ? 'left center' : 'right center',
        transformStyle: 'preserve-3d',
        willChange: 'transform',
      }
    : {
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: '100%',
        ...(isForward ? { left: 'calc(100% - 0.5px)' } : { right: 'calc(100% - 0.5px)' }),
        transformOrigin: isForward ? 'left center' : 'right center',
        transformStyle: 'preserve-3d',
        willChange: 'transform',
      };

  // Sombreamento dinâmico contínuo acompanhando o arco cilíndrico da folha
  const frontShadeOpacity = [
    0.01,
    0.06 + index * 0.015,
    0.13 + index * 0.025,
    0.22 + index * 0.03,
    0.29 + index * 0.025,
    0.34,
    0.31,
    0.22,
    0.12,
  ];
  const backShadeOpacity = [
    0.34,
    0.35,
    0.34,
    0.30,
    0.22 - index * 0.015,
    0.14 - index * 0.01,
    0.07,
    0.02,
    0,
  ];
  const crestHighlightOpacity = [
    0,
    0.06 + index * 0.01,
    0.14 + index * 0.02,
    0.21 + index * 0.02,
    0.25 + index * 0.015,
    0.18,
    0.09,
    0.03,
    0,
  ];

  return (
    <motion.div
      style={hingePositionStyle}
      initial={{ rotateY: 0 }}
      animate={{ rotateY: rotateYKeyframes }}
      transition={{
        duration: TURN_DURATION_S,
        times: [...TURN_TIMES],
        ease: 'linear',
      }}
      onAnimationComplete={isRoot ? onRootComplete : undefined}
    >
      {/* FACE FRONTAL (página de origem dobrando para cima) */}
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
            width: '500%',
            backgroundImage: `url(${frontBgUrl})`,
            backgroundSize: '100% 100%',
          }}
        >
          {renderPage(fromTab, frontPageSide)}
        </div>

        {/* Sombreamento próximo à dobra da lombada */}
        {index === 0 && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: isForward
                ? 'linear-gradient(to right, rgba(22,12,5,0.24), transparent 58%)'
                : 'linear-gradient(to left, rgba(22,12,5,0.24), transparent 58%)',
            }}
          />
        )}

        {/* Brilho suave na crista da curvatura */}
        <motion.div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isForward
              ? 'linear-gradient(to right, rgba(255,244,214,0.06), rgba(255,244,214,0.36) 52%, rgba(255,244,214,0.08))'
              : 'linear-gradient(to left, rgba(255,244,214,0.06), rgba(255,244,214,0.36) 52%, rgba(255,244,214,0.08))',
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: crestHighlightOpacity }}
          transition={{ duration: TURN_DURATION_S, times: [...TURN_TIMES], ease: 'linear' }}
        />

        {/* Sombra cilíndrica conforme a face inclina */}
        <motion.div
          className="absolute inset-0 pointer-events-none bg-[#170c05]"
          initial={{ opacity: 0.01 }}
          animate={{ opacity: frontShadeOpacity }}
          transition={{ duration: TURN_DURATION_S, times: [...TURN_TIMES], ease: 'linear' }}
        />
      </div>

      {/* FACE TRASEIRA (página de destino revelando-se ao cruzar o vértice central) */}
      <div
        className="turn-strip-face absolute inset-0 overflow-hidden pointer-events-none select-none"
        style={{
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          transform: `rotateY(${isForward ? 180 : -180}deg) translateZ(0.3px)`,
        }}
        aria-hidden="true"
      >
        <div
          className="absolute top-0 bottom-0"
          style={{
            left: `${backLeftPercent}%`,
            width: '500%',
            backgroundImage: `url(${backBgUrl})`,
            backgroundSize: '100% 100%',
          }}
        >
          {renderPage(toTab, backPageSide)}
        </div>

        {/* Sombra de encadernação junto à lombada ao pousar */}
        {index === 0 && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: isForward
                ? 'linear-gradient(to left, rgba(22,12,5,0.24), transparent 58%)'
                : 'linear-gradient(to right, rgba(22,12,5,0.24), transparent 58%)',
            }}
          />
        )}

        {/* Sombra interna da dobra clareando até o pouso suave */}
        <motion.div
          className="absolute inset-0 pointer-events-none bg-[#160b05]"
          initial={{ opacity: 0.34 }}
          animate={{ opacity: backShadeOpacity }}
          transition={{ duration: TURN_DURATION_S, times: [...TURN_TIMES], ease: 'linear' }}
        />
      </div>

      {/* Próximo segmento filho da folha flexível */}
      {index < SEGMENT_COUNT - 1 && (
        <RecursiveLeafChain
          index={index + 1}
          isForward={isForward}
          fromTab={fromTab}
          toTab={toTab}
          renderPage={renderPage}
          onRootComplete={onRootComplete}
        />
      )}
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
  onTurnComplete,
  renderPage,
}) => {
  const isDesktop = useIsDesktop();
  const completedTurnRef = useRef<string | null>(null);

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
    }, 950);
    return () => window.clearTimeout(timer);
  }, [turnSignature, isDesktop, onTurnComplete]);

  if (!isDesktop) {
    return (
      <div className="w-full h-full relative overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={lastDirection}>
          <motion.div
            key={activeTab}
            custom={lastDirection}
            className="w-full h-full"
            variants={{
              enter: (dir: number) => ({
                opacity: 0,
                x: dir >= 0 ? 28 : -28,
                scale: 0.985,
              }),
              center: {
                opacity: 1,
                x: 0,
                scale: 1,
              },
              exit: (dir: number) => ({
                opacity: 0,
                x: dir >= 0 ? -24 : 24,
                scale: 0.985,
              }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {renderPage(activeTab, 'both')}
          </motion.div>
        </AnimatePresence>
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
              x: isForward
                ? ['55%', '44%', '25%', '0%', '-30%', '-62%', '-88%', '-108%', '-118%']
                : ['-55%', '-44%', '-25%', '0%', '30%', '62%', '88%', '108%', '118%'],
              opacity: [0, 0.42, 0.76, 0.88, 0.9, 0.74, 0.48, 0.2, 0],
            }}
            transition={{ duration: TURN_DURATION_S, times: [...TURN_TIMES], ease: 'linear' }}
          />
        </motion.div>
      )}

      {/* FOLHA ÚNICA ARTICULADA EM 5 SEGMENTOS (z-40 + perspective 5000px: arqueia POR CIMA da fita z-[25]) */}
      {isTurning && turningState && (
        <div
          key={`leaf-${turnSignature}`}
          className="absolute inset-0 z-40 pointer-events-none"
          style={{ perspective: '5000px', transformStyle: 'preserve-3d' }}
        >
          <RecursiveLeafChain
            index={0}
            isForward={isForward}
            fromTab={turningState.fromTab}
            toTab={turningState.toTab}
            renderPage={renderPage}
            onRootComplete={fireTurnCompleteOnce}
          />
        </div>
      )}
    </div>
  );
};
