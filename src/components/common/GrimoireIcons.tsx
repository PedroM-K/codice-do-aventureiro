import React from 'react';

/**
 * Floreio Barroco / Vitoriano de Alta Densidade (Canto)
 * Reproduz com fidelidade as volutas de acanto, pontilhados e filigranas da imagem de referência.
 */
export const BaroqueCorner: React.FC<{
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  className?: string;
  size?: number;
}> = ({ position, className = 'text-[#241b13]', size = 68 }) => {
  let transform = '';
  if (position === 'top-right') transform = 'scale(-1, 1)';
  if (position === 'bottom-left') transform = 'scale(1, -1)';
  if (position === 'bottom-right') transform = 'scale(-1, -1)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
      style={{ transform }}
    >
      {/* Dupla linha de encontro no canto */}
      <path d="M2 98V12C2 6.5 6.5 2 12 2H98" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M8 98V15C8 11 11 8 15 8H98" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.85" />
      <path d="M13 86V17C13 14.8 14.8 13 17 13H86" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.6" />

      {/* Núcleo floral diagonal no vértice */}
      <path
        d="M14 14C20 12 29 14 34 20C28 24 22 28 20 34C14 29 12 20 14 14Z"
        fill="currentColor"
        fillOpacity="0.85"
      />
      <circle cx="17" cy="17" r="2.8" fill="#e8d8ba" />
      <circle cx="10" cy="10" r="2.2" fill="currentColor" />

      {/* Voluta superior (horizontal) com folhas de acanto */}
      <path
        d="M32 14C42 13 52 17 58 24C51 24 46 21 43 18C38 22 33 25 27 25"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M54 14C64 13 73 16 80 22C74 22 69 20 65 18C63 22 59 25 53 25"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M78 13C86 12 92 14 96 17"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <circle cx="62" cy="12" r="1.7" fill="currentColor" />
      <circle cx="83" cy="11.5" r="1.3" fill="currentColor" />

      {/* Voluta lateral (vertical) espelhada */}
      <path
        d="M14 32C13 42 17 52 24 58C24 51 21 46 18 43C22 38 25 33 25 27"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 54C13 64 16 73 22 80C22 74 20 69 18 65C22 63 25 59 25 53"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M13 78C12 86 14 92 17 96"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <circle cx="12" cy="62" r="1.7" fill="currentColor" />
      <circle cx="11.5" cy="83" r="1.3" fill="currentColor" />

      {/* Espiral interna barroca e pontilhado fino */}
      <path
        d="M22 36C29 36 36 29 36 22"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M24 44C35 42 42 35 44 24"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeDasharray="2 3"
      />
      <circle cx="31" cy="31" r="2" fill="currentColor" />
      <circle cx="46" cy="20" r="1.5" fill="currentColor" />
      <circle cx="20" cy="46" r="1.5" fill="currentColor" />
    </svg>
  );
};

// Alias de compatibilidade
export const OrnateCorner = BaroqueCorner;

/**
 * Moldura Barroca Reutilizável (Página Direita inteira ou painéis menores como PV / C.A.)
 * Combina linhas duplas contínuas responsivas com cantoneiras barrocas sem distorção.
 */
export const RightPageBaroqueFrame: React.FC<{
  className?: string;
  cornerSize?: number;
  insetPx?: number;
}> = ({ className = '', cornerSize = 74, insetPx = 5 }) => (
  <div className={`pointer-events-none absolute inset-0 select-none ${className}`} style={{ mixBlendMode: 'multiply' }}>
    {/* Linhas retas contínuas externas e internas unindo as cantoneiras */}
    <div className="absolute inset-0 border-[2px] border-[#261b12]/90 rounded-[2px]" />
    <div className="absolute border border-[#3d2d1e]/75 rounded-[1px]" style={{ inset: `${insetPx}px` }} />

    {/* 4 Cantoneiras barrocas ricas nos vértices */}
    <BaroqueCorner position="top-left" className="absolute -top-[1px] -left-[1px] text-[#221810]" size={cornerSize} />
    <BaroqueCorner position="top-right" className="absolute -top-[1px] -right-[1px] text-[#221810]" size={cornerSize} />
    <BaroqueCorner position="bottom-left" className="absolute -bottom-[1px] -left-[1px] text-[#221810]" size={cornerSize} />
    <BaroqueCorner position="bottom-right" className="absolute -bottom-[1px] -right-[1px] text-[#221810]" size={cornerSize} />
  </div>
);

/**
 * Anel Cameo Ornamental de Perícias
 * Traçado robusto e vazado no centro com borda dentada/perolada como na ilustração original.
 */
export const CameoRingIcon: React.FC<{
  state: 'none' | 'proficient' | 'expert';
  size?: number;
  className?: string;
}> = ({ state, size = 30, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      style={{ mixBlendMode: 'multiply' }}
    >
      {/* Coroa externa de 16 pétalas/pérolas escuras (otimizada em único traço SVG p/ 60fps na virada 3D) */}
      <circle
        cx="22"
        cy="22"
        r="18.2"
        stroke="#2b1f14"
        strokeWidth="3.6"
        strokeDasharray="0.1 7.04"
        strokeLinecap="round"
      />

      {/* Anéis concêntricos de tinta preta suavizada */}
      <circle cx="22" cy="22" r="16.2" stroke="#241a11" strokeWidth="1.9" />
      <circle cx="22" cy="22" r="13.2" stroke="#38281a" strokeWidth="1.2" />

      {/* Preenchimento por estado de treinamento mantendo centro transparente quando 'none' */}
      {state === 'proficient' && (
        <>
          <circle cx="22" cy="22" r="9.2" fill="#7D1919" fillOpacity="0.92" />
          <circle cx="22" cy="22" r="6.2" stroke="#3b0c0c" strokeWidth="1" strokeOpacity="0.6" />
        </>
      )}

      {state === 'expert' && (
        <>
          <circle cx="22" cy="22" r="10.2" fill="#7D1919" />
          <circle cx="22" cy="22" r="7.5" stroke="#D4A64A" strokeWidth="2.1" />
          <circle cx="22" cy="22" r="3.4" fill="#E3BC67" />
        </>
      )}
    </svg>
  );
};

export const CameoProficiencyIcon = CameoRingIcon;

/**
 * Ícone D20 Ilustrado à Mão (Icosaedro de Tinta sobre Pergaminho)
 * Com facetas definidas e algarismo central gravado conforme referência.
 */
export const HandDrawnD20Icon: React.FC<{
  size?: number;
  className?: string;
  faceLabel?: string | number;
  isRolling?: boolean;
}> = ({ size = 26, className = '', faceLabel = '20', isRolling = false }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${isRolling ? 'animate-dice-tumble' : ''} ${className}`}
      style={{ mixBlendMode: 'multiply' }}
    >
      {/* Contorno hexagonal externo do icosaedro */}
      <polygon
        points="50,5 91,27 91,73 50,95 9,73 9,27"
        stroke="#221910"
        strokeWidth="4.2"
        strokeLinejoin="round"
        fill="rgba(225, 205, 170, 0.22)"
      />
      {/* Triângulo frontal central */}
      <polygon
        points="50,23 79,67 21,67"
        stroke="#221910"
        strokeWidth="3.2"
        strokeLinejoin="round"
        fill="rgba(200, 175, 135, 0.16)"
      />
      {/* Arestas das facetas conectando vértices */}
      <line x1="50" y1="5" x2="50" y2="23" stroke="#221910" strokeWidth="3.2" />
      <line x1="50" y1="5" x2="21" y2="67" stroke="#221910" strokeWidth="2.2" />
      <line x1="50" y1="5" x2="79" y2="67" stroke="#221910" strokeWidth="2.2" />
      <line x1="9" y1="27" x2="50" y2="23" stroke="#221910" strokeWidth="2.6" />
      <line x1="91" y1="27" x2="50" y2="23" stroke="#221910" strokeWidth="2.6" />
      <line x1="9" y1="27" x2="21" y2="67" stroke="#221910" strokeWidth="2.8" />
      <line x1="91" y1="27" x2="79" y2="67" stroke="#221910" strokeWidth="2.8" />
      <line x1="9" y1="73" x2="21" y2="67" stroke="#221910" strokeWidth="2.8" />
      <line x1="91" y1="73" x2="79" y2="67" stroke="#221910" strokeWidth="2.8" />
      <line x1="21" y1="67" x2="50" y2="95" stroke="#221910" strokeWidth="2.8" />
      <line x1="79" y1="67" x2="50" y2="95" stroke="#221910" strokeWidth="2.8" />

      {/* Número gravado na face central */}
      <text
        x="50"
        y="55"
        textAnchor="middle"
        fontSize="17"
        fontFamily="Cormorant Garamond, Georgia, serif"
        fontWeight="700"
        fill="#1e160e"
      >
        {faceLabel}
      </text>
    </svg>
  );
};

export const FacetedD20Icon = HandDrawnD20Icon;
