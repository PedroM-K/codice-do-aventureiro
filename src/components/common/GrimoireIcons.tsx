import React from 'react';

/**
 * Definição única do símbolo SVG do Floreio Barroco (renderizada 1x na raiz do app).
 * Evita repetir ~17 elementos SVG em cada uma das dezenas de cantoneiras das páginas.
 */
export const BaroqueCornerSvgDefs: React.FC = React.memo(() => (
  <svg
    aria-hidden="true"
    focusable="false"
    style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden', pointerEvents: 'none' }}
  >
    <defs>
      <symbol id="grimoire-baroque-corner" viewBox="0 0 100 100">
        <path d="M2 98V12C2 6.5 6.5 2 12 2H98" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <path d="M8 98V15C8 11 11 8 15 8H98" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.85" fill="none" />
        <path d="M13 86V17C13 14.8 14.8 13 17 13H86" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.6" fill="none" />
        <path
          d="M14 14C20 12 29 14 34 20C28 24 22 28 20 34C14 29 12 20 14 14Z"
          fill="currentColor"
          fillOpacity="0.85"
        />
        <circle cx="17" cy="17" r="2.8" fill="#e8d8ba" />
        <circle cx="10" cy="10" r="2.2" fill="currentColor" />
        <path
          d="M32 14C42 13 52 17 58 24C51 24 46 21 43 18C38 22 33 25 27 25"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M54 14C64 13 73 16 80 22C74 22 69 20 65 18C63 22 59 25 53 25"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M78 13C86 12 92 14 96 17" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" fill="none" />
        <circle cx="62" cy="12" r="1.7" fill="currentColor" />
        <circle cx="83" cy="11.5" r="1.3" fill="currentColor" />
        <path
          d="M14 32C13 42 17 52 24 58C24 51 21 46 18 43C22 38 25 33 25 27"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M14 54C13 64 16 73 22 80C22 74 20 69 18 65C22 63 25 59 25 53"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M13 78C12 86 14 92 17 96" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" fill="none" />
        <circle cx="12" cy="62" r="1.7" fill="currentColor" />
        <circle cx="11.5" cy="83" r="1.3" fill="currentColor" />
        <path d="M22 36C29 36 36 29 36 22" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" fill="none" />
        <path d="M24 44C35 42 42 35 44 24" stroke="currentColor" strokeWidth="1.1" strokeDasharray="2 3" fill="none" />
        <circle cx="31" cy="31" r="2" fill="currentColor" />
        <circle cx="46" cy="20" r="1.5" fill="currentColor" />
        <circle cx="20" cy="46" r="1.5" fill="currentColor" />
      </symbol>

      {/* Cantoneira barroca otimizada para balões e cards médios/pequenos (traço mais nítido e volutas bem visíveis) */}
      <symbol id="grimoire-baroque-corner-sm" viewBox="0 0 100 100">
        <path d="M4 96V16C4 9 9 4 16 4H96" stroke="currentColor" strokeWidth="5.2" strokeLinecap="round" fill="none" />
        <path d="M14 90V21C14 17 17 14 21 14H90" stroke="currentColor" strokeWidth="2.6" strokeOpacity="0.82" fill="none" />
        {/* Flor de canto bem marcada */}
        <path
          d="M16 16C28 13 42 18 48 28C38 33 33 38 28 48C18 42 13 28 16 16Z"
          fill="currentColor"
          fillOpacity="0.88"
        />
        <circle cx="24" cy="24" r="4.8" fill="#ebd9b7" />
        <circle cx="10" cy="10" r="3.6" fill="currentColor" />
        {/* Volutas de acanto */}
        <path
          d="M46 18C60 15 74 22 82 32C71 33 63 29 57 24C51 31 44 35 35 35"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M18 46C15 60 22 74 32 82C33 71 29 63 24 57C31 51 35 44 35 35"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <circle cx="88" cy="16" r="3.2" fill="currentColor" />
        <circle cx="16" cy="88" r="3.2" fill="currentColor" />
        <circle cx="44" cy="44" r="3.5" fill="currentColor" />
      </symbol>

      {/* Florão central simétrico para topo e base das molduras */}
      <symbol id="grimoire-border-fleuron" viewBox="0 0 120 20">
        <path
          d="M6 10C18 10 26 4 36 6C42 7 46 10 52 10"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M114 10C102 10 94 4 84 6C78 7 74 10 68 10"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M22 12C30 16 40 15 48 11"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeOpacity="0.75"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M98 12C90 16 80 15 72 11"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeOpacity="0.75"
          strokeLinecap="round"
          fill="none"
        />
        <polygon points="60,2 68,10 60,18 52,10" fill="currentColor" />
        <polygon points="60,6 64,10 60,14 56,10" fill="#ebd9b7" />
        <circle cx="42" cy="10" r="2" fill="currentColor" />
        <circle cx="78" cy="10" r="2" fill="currentColor" />
        <circle cx="14" cy="10" r="1.6" fill="currentColor" />
        <circle cx="106" cy="10" r="1.6" fill="currentColor" />
      </symbol>
    </defs>
  </svg>
));

/**
 * Floreio Barroco / Vitoriano de Alta Densidade (Canto)
 * Reutiliza o símbolo único via <use> para manter o DOM leve e 60fps constantes.
 */
export const BaroqueCorner: React.FC<{
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  className?: string;
  size?: number;
}> = React.memo(({ position, className = 'text-[#241b13]', size = 68 }) => {
  let transform = '';
  if (position === 'top-right') transform = 'scale(-1, 1)';
  if (position === 'bottom-left') transform = 'scale(1, -1)';
  if (position === 'bottom-right') transform = 'scale(-1, -1)';
  const symbolHref = size < 34 ? '#grimoire-baroque-corner-sm' : '#grimoire-baroque-corner';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{ transform }}
    >
      <use href={symbolHref} />
    </svg>
  );
});

// Alias de compatibilidade
export const OrnateCorner = BaroqueCorner;

/**
 * Moldura Barroca Reutilizável (Página Direita inteira, balões e cards)
 * Combina linhas duplas contínuas, 4 cantoneiras barrocas nítidas e florões centrais nas bordas.
 */
export const RightPageBaroqueFrame: React.FC<{
  className?: string;
  cornerSize?: number;
  insetPx?: number;
  variant?: 'default' | 'subtle';
  showFleurons?: boolean;
}> = React.memo(
  ({
    className = '',
    cornerSize = 74,
    insetPx = 5,
    variant = 'default',
    showFleurons = true,
  }) => {
    const isLarge = cornerSize >= 48;
    const isSubtle = variant === 'subtle';
    const fleuronW = isLarge ? 78 : isSubtle ? 42 : 52;
    const fleuronH = isLarge ? 13 : isSubtle ? 8 : 9;

    return (
      <div
        className={`pointer-events-none absolute inset-0 select-none ${
          isSubtle ? 'opacity-80' : ''
        } ${className}`}
      >
        {/* Linhas retas contínuas externas e internas unindo as cantoneiras */}
        <div
          className={`absolute inset-0 rounded-[2px] transition-colors duration-200 ${
            isSubtle ? 'border-[1.4px]' : 'border-[1.9px]'
          }`}
          style={{ borderColor: isSubtle ? 'var(--ink-border-soft)' : 'var(--ink-border)' }}
        />
        <div
          className="absolute border rounded-[1px] transition-colors duration-200"
          style={{
            inset: `${insetPx}px`,
            borderColor: 'var(--ink-border-soft)',
            opacity: isSubtle ? 0.65 : 0.9,
          }}
        />

        {/* Florões centrais simétricos no topo e na base */}
        {showFleurons && (
          <>
            <svg
              width={fleuronW}
              height={fleuronH}
              viewBox="0 0 120 20"
              aria-hidden="true"
              className="absolute left-1/2 -translate-x-1/2 text-[var(--ink-border)] transition-colors duration-200"
              style={{ top: `-${Math.round(fleuronH / 2) - 1}px` }}
            >
              <use href="#grimoire-border-fleuron" />
            </svg>
            <svg
              width={fleuronW}
              height={fleuronH}
              viewBox="0 0 120 20"
              aria-hidden="true"
              className="absolute left-1/2 -translate-x-1/2 text-[var(--ink-border)] transition-colors duration-200"
              style={{
                bottom: `-${Math.round(fleuronH / 2) - 1}px`,
                transform: 'scaleY(-1)',
              }}
            >
              <use href="#grimoire-border-fleuron" />
            </svg>
          </>
        )}

        {/* 4 Cantoneiras barrocas ricas nos vértices */}
        <BaroqueCorner
          position="top-left"
          className="absolute -top-[1px] -left-[1px] text-[var(--ink-border)] transition-colors duration-200"
          size={cornerSize}
        />
        <BaroqueCorner
          position="top-right"
          className="absolute -top-[1px] -right-[1px] text-[var(--ink-border)] transition-colors duration-200"
          size={cornerSize}
        />
        <BaroqueCorner
          position="bottom-left"
          className="absolute -bottom-[1px] -left-[1px] text-[var(--ink-border)] transition-colors duration-200"
          size={cornerSize}
        />
        <BaroqueCorner
          position="bottom-right"
          className="absolute -bottom-[1px] -right-[1px] text-[var(--ink-border)] transition-colors duration-200"
          size={cornerSize}
        />
      </div>
    );
  }
);

/**
 * Anel Cameo Ornamental de Perícias
 * Traçado robusto e vazado no centro com borda dentada/perolada como na ilustração original.
 */
export const CameoRingIcon: React.FC<{
  state: 'none' | 'proficient' | 'expert';
  size?: number;
  className?: string;
}> = React.memo(({ state, size = 30, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
    >
      {/* Coroa externa de 16 pétalas/pérolas escuras (otimizada em único traço SVG p/ 60fps na virada 3D) */}
      <circle
        cx="22"
        cy="22"
        r="18.2"
        stroke="var(--ink-border)"
        strokeWidth="3.6"
        strokeDasharray="0.1 7.04"
        strokeLinecap="round"
      />

      {/* Anéis concêntricos de tinta suavizada */}
      <circle cx="22" cy="22" r="16.2" stroke="var(--ink-border)" strokeWidth="1.9" />
      <circle cx="22" cy="22" r="13.2" stroke="var(--ink-border-soft)" strokeWidth="1.2" />

      {/* Preenchimento por estado de treinamento mantendo centro transparente quando 'none' */}
      {state === 'proficient' && (
        <>
          <circle cx="22" cy="22" r="9.2" fill="var(--ink-accent)" fillOpacity="0.92" />
          <circle cx="22" cy="22" r="6.2" stroke="#1c1209" strokeWidth="1" strokeOpacity="0.45" />
        </>
      )}

      {state === 'expert' && (
        <>
          <circle cx="22" cy="22" r="10.2" fill="var(--ink-accent)" />
          <circle cx="22" cy="22" r="7.5" stroke="#D4A64A" strokeWidth="2.1" />
          <circle cx="22" cy="22" r="3.4" fill="#E3BC67" />
        </>
      )}
    </svg>
  );
});

export const CameoProficiencyIcon = CameoRingIcon;

/**
 * Ícone D20 Ilustrado à Mão (Icosaedro de Tinta sobre Pergaminho)
 * Com facetas definidas e algarismo central gravado.
 */
export const HandDrawnD20Icon: React.FC<{
  size?: number;
  className?: string;
  faceLabel?: string | number;
  isRolling?: boolean;
}> = React.memo(({ size = 26, className = '', faceLabel = '20', isRolling = false }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${isRolling ? 'animate-dice-tumble' : ''} ${className}`}
    >
      {/* Contorno hexagonal externo do icosaedro */}
      <polygon
        points="50,5 91,27 91,73 50,95 9,73 9,27"
        stroke="var(--ink-border)"
        strokeWidth="4.2"
        strokeLinejoin="round"
        fill="rgba(225, 205, 170, 0.22)"
      />
      {/* Triângulo frontal central */}
      <polygon
        points="50,23 79,67 21,67"
        stroke="var(--ink-border)"
        strokeWidth="3.2"
        strokeLinejoin="round"
        fill="rgba(200, 175, 135, 0.16)"
      />
      {/* Arestas das facetas conectando vértices */}
      <line x1="50" y1="5" x2="50" y2="23" stroke="var(--ink-border)" strokeWidth="3.2" />
      <line x1="50" y1="5" x2="21" y2="67" stroke="var(--ink-border)" strokeWidth="2.2" />
      <line x1="50" y1="5" x2="79" y2="67" stroke="var(--ink-border)" strokeWidth="2.2" />
      <line x1="9" y1="27" x2="50" y2="23" stroke="var(--ink-border)" strokeWidth="2.6" />
      <line x1="91" y1="27" x2="50" y2="23" stroke="var(--ink-border)" strokeWidth="2.6" />
      <line x1="9" y1="27" x2="21" y2="67" stroke="var(--ink-border)" strokeWidth="2.8" />
      <line x1="91" y1="27" x2="79" y2="67" stroke="var(--ink-border)" strokeWidth="2.8" />
      <line x1="9" y1="73" x2="21" y2="67" stroke="var(--ink-border)" strokeWidth="2.8" />
      <line x1="91" y1="73" x2="79" y2="67" stroke="var(--ink-border)" strokeWidth="2.8" />
      <line x1="21" y1="67" x2="50" y2="95" stroke="var(--ink-border)" strokeWidth="2.8" />
      <line x1="79" y1="67" x2="50" y2="95" stroke="var(--ink-border)" strokeWidth="2.8" />

      {/* Número gravado na face central */}
      <text
        x="50"
        y="55"
        textAnchor="middle"
        fontSize="17"
        fontFamily="Cormorant Garamond, Georgia, serif"
        fontWeight="700"
        fill="var(--ink-border)"
      >
        {faceLabel}
      </text>
    </svg>
  );
});

export const FacetedD20Icon = HandDrawnD20Icon;
