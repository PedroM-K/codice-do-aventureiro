import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, RotateCcw, History } from 'lucide-react';
import type { RollMode, RollResult } from '../../types/dnd';
import { BaroqueCorner, HandDrawnD20Icon } from '../common/GrimoireIcons';

interface SkillDiceRollerModalProps {
  isOpen: boolean;
  roll: RollResult | null;
  history: RollResult[];
  heroicInspiration?: boolean;
  exhaustionLevel?: number;
  onUseHeroicInspiration?: () => void;
  onClose: () => void;
  onReroll?: (mode?: RollMode) => void;
  onRollDie?: (sides: number) => void;
}

const DIE_OPTIONS = [4, 6, 8, 10, 12, 20, 100];

const MODE_OPTIONS: Array<{ value: RollMode; label: string }> = [
  { value: 'normal', label: 'Normal' },
  { value: 'advantage', label: 'Vantagem (2d20↑)' },
  { value: 'disadvantage', label: 'Desvantagem (2d20↓)' },
];

export const SkillDiceRollerModal: React.FC<SkillDiceRollerModalProps> = ({
  isOpen,
  roll,
  history,
  heroicInspiration,
  exhaustionLevel,
  onUseHeroicInspiration,
  onClose,
  onReroll,
  onRollDie,
}) => {
  const [shuffleState, setShuffleState] = useState<{ rollId: string; face: number; done: boolean }>({
    rollId: '',
    face: 1,
    done: false,
  });

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !roll) return;

    const sides = roll.dieSides || 20;
    const delays = [28, 36, 46, 62, 82, 108];
    let step = 0;
    let timerId: number | undefined;

    const tick = () => {
      step += 1;
      if (step >= delays.length) {
        setShuffleState({ rollId: roll.id, face: roll.naturalRoll, done: true });
        return;
      }
      setShuffleState({
        rollId: roll.id,
        face: Math.floor(Math.random() * sides) + 1,
        done: false,
      });
      timerId = window.setTimeout(tick, delays[step]);
    };

    timerId = window.setTimeout(tick, delays[0]);
    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [isOpen, roll]);

  const isShuffling = !roll || shuffleState.rollId !== roll.id || !shuffleState.done;
  const displayedDie = roll ? (isShuffling ? shuffleState.face : roll.naturalRoll) : 20;
  const dieSides = roll?.dieSides || 20;
  const isD20 = dieSides === 20;
  const activeMode: RollMode = roll?.mode || 'normal';
  const isNat20 = Boolean(roll && !isShuffling && isD20 && roll.isNat20);
  const isNat1 = Boolean(roll && !isShuffling && isD20 && roll.isNat1);

  const kindLabel =
    roll?.rollKind === 'ability'
      ? 'Teste de Atributo'
      : roll?.rollKind === 'saving-throw'
      ? 'Salvaguarda'
      : roll?.rollKind === 'initiative'
      ? 'Iniciativa'
      : roll?.rollKind === 'feature-attack'
      ? 'Ataque de Habilidade'
      : roll?.rollKind === 'feature-save'
      ? 'Salvaguarda (CD)'
      : roll?.rollKind === 'dice'
      ? `Dado d${dieSides}`
      : 'Teste de Perícia';

  return (
    <AnimatePresence>
      {isOpen && roll && (
        <motion.div
          key="dice-modal-root"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dice-modal-title"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.18, ease: 'easeOut' } }}
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 no-print ${
            isOpen ? '' : 'pointer-events-none'
          }`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.16, ease: 'easeOut' } }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75"
          />

          {/* Cartão em Pergaminho Antigo com Cantoneiras Barrocas */}
          <motion.div
            initial={{ scale: 0.93, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{
              scale: 0.95,
              opacity: 0,
              y: 8,
              transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] },
            }}
            transition={{ type: 'spring', stiffness: 390, damping: 29, mass: 0.78 }}
            className={`relative z-10 w-full max-w-md border-2 p-6 text-[#1c130b] transition-shadow duration-300 ${
              isNat20
                ? 'border-[#8c5e14] shadow-[0_0_45px_rgba(176,120,24,0.45),0_24px_60px_rgba(0,0,0,0.9)]'
                : isNat1
                  ? 'border-[#8a1c1c] shadow-[0_0_45px_rgba(145,25,25,0.45),0_24px_60px_rgba(0,0,0,0.9)]'
                  : 'border-[var(--ink-border)] shadow-[0_24px_60px_rgba(0,0,0,0.9)]'
            }`}
            style={{
              backgroundColor: '#e6d2ad',
              backgroundImage: 'url(./textures/tab-vellum.jpg)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
          <div className="pointer-events-none absolute inset-[5px] border border-[var(--ink-border-soft)]" />
          <BaroqueCorner position="top-left" size={44} className="absolute top-0 left-0 text-[var(--ink-border)]" />
          <BaroqueCorner position="top-right" size={44} className="absolute top-0 right-0 text-[var(--ink-border)]" />
          <BaroqueCorner position="bottom-left" size={44} className="absolute bottom-0 left-0 text-[var(--ink-border)]" />
          <BaroqueCorner position="bottom-right" size={44} className="absolute bottom-0 right-0 text-[var(--ink-border)]" />

          <div className="relative z-10 ink-multiply">
            <div className="flex items-center justify-between border-b border-[var(--ink-border-soft)] pb-2.5">
              <div>
                <span className="font-serif text-[11px] uppercase tracking-widest text-[#5c462e]">
                  {kindLabel}
                  {roll.abilityName !== 'DADO' ? ` • ${roll.abilityName}` : ''}
                </span>
                <h3 id="dice-modal-title" className="font-calligraphy text-2xl font-bold text-[var(--ink-accent)]">
                  {roll.skillName}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1 text-[#4a3826] hover:text-[#7a1818] cursor-pointer"
                title="Fechar (Esc)"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modo Normal / Vantagem / Desvantagem para testes de d20 */}
            {isD20 && roll.rollKind !== 'dice' && roll.rollKind !== 'feature-attack' && onReroll && (
              <div className="mt-2.5 flex items-center justify-center gap-3 text-[11.5px] font-serif italic">
                {MODE_OPTIONS.map((opt) => {
                  const selected = activeMode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onReroll(opt.value)}
                      className={`px-1 cursor-pointer transition-colors ${
                        selected
                          ? 'font-bold text-[var(--ink-accent)] border-b border-[var(--ink-accent)]'
                          : 'text-[#5c462e] hover:text-[#181009]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="my-4 text-center">
              {roll.rollKind === 'feature-save' ? (
                <>
                  <div className="inline-flex flex-col items-center border border-[#3a2819]/45 bg-[#e8d5b3]/50 px-5 py-2.5">
                    <span className="font-serif italic text-xs text-[#5c462e]">
                      Dificuldade ({roll.saveTargetAbility || 'DES'})
                    </span>
                    <span className="font-ink-num text-3xl font-black text-[#181009]">
                      CD {roll.saveDc ?? 10}
                    </span>
                  </div>
                  {roll.damageRoll && !isShuffling && (
                    <div className="mt-3 pt-2.5 border-t border-[#3a2819]/25">
                      <div className="font-serif italic text-[11px] font-bold text-[#7a1818] uppercase tracking-wider">
                        Efeito / Dano{roll.damageType ? ` ${roll.damageType}` : ''} ({roll.damageRoll.formula})
                      </div>
                      <div className="mt-1 flex items-center justify-center gap-2 font-ink-num">
                        <span className="text-xs text-[#5c462e]">
                          Dados [{roll.damageRoll.rolls.join(', ')}]
                          {roll.damageRoll.modifier !== 0 &&
                            ` ${roll.damageRoll.modifier >= 0 ? '+' : ''}${roll.damageRoll.modifier}`}
                        </span>
                        <span className="text-[#5c462e]">=</span>
                        <span className="text-2xl font-black text-[#7a1818] border-b border-[#7a1818]/60 px-1.5">
                          {roll.damageRoll.total}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="h-5 mb-1.5">
                    {isNat20 && (
                      <span className="inline-block animate-gold-shimmer rounded-sm px-2 font-serif italic text-sm font-bold tracking-widest text-[#8c5e14] uppercase">
                        Sucesso Crítico (20 Natural)
                      </span>
                    )}
                    {isNat1 && (
                      <span className="inline-block animate-pulse font-serif italic text-sm font-bold tracking-widest text-[#7a1818] uppercase">
                        Falha Crítica (1 Natural)
                      </span>
                    )}
                    {!isNat20 && !isNat1 && !isShuffling && (
                      <span className="font-serif italic text-xs tracking-wider text-[#5c462e]">
                        Resultado da Jogada
                      </span>
                    )}
                  </div>

                  {/* Icosaedro central com movimento orgânico na rolagem e assentamento suave */}
                  <motion.div
                    key={`${roll.id}-${isShuffling ? 'rolling' : 'settled'}`}
                    className="relative mx-auto flex h-24 w-24 items-center justify-center"
                    initial={isShuffling ? { scale: 0.92, rotate: -10 } : { scale: 1.15, rotate: 4 }}
                    animate={
                      isShuffling
                        ? { scale: [0.95, 1.07, 0.98], rotate: [-12, 14, -8, 10] }
                        : { scale: 1, rotate: 0 }
                    }
                    transition={
                      isShuffling
                        ? { duration: 0.34, ease: 'easeInOut', repeat: Infinity }
                        : { type: 'spring', stiffness: 420, damping: 20 }
                    }
                  >
                    <HandDrawnD20Icon
                      size={88}
                      faceLabel={displayedDie}
                      className={
                        isNat20
                          ? 'drop-shadow-[0_0_8px_rgba(140,94,20,0.45)]'
                          : isNat1
                          ? 'drop-shadow-[0_0_8px_rgba(122,24,24,0.45)]'
                          : ''
                      }
                    />
                  </motion.div>

                  {!isShuffling && roll.rolls && roll.rolls.length > 1 && (
                    <p className="mt-1 font-ink-num text-xs text-[#5c462e]">
                      Dados rolados: [
                      {roll.rolls.map((val, idx) => (
                        <span
                          key={idx}
                          className={val === roll.naturalRoll ? ' font-bold text-[#7a1818]' : ' opacity-70'}
                        >
                          {idx > 0 ? ', ' : ''}
                          {val}
                        </span>
                      ))}
                      ]
                    </p>
                  )}

                  {/* Fórmula em tinta pura */}
                  <div className="mt-2.5 flex items-baseline justify-center gap-3 font-serif text-base">
                    <div className="flex flex-col items-center">
                      <span className="italic text-[11px] text-[#5c462e]">d{dieSides}</span>
                      <span className="font-ink-num font-bold text-lg text-[#1c1209]">
                        {isShuffling ? '…' : roll.naturalRoll}
                      </span>
                    </div>
                    {roll.modifier !== 0 || roll.rollKind !== 'dice' ? (
                      <>
                        <span className="text-[#5c462e]">+</span>
                        <div className="flex flex-col items-center">
                          <span className="italic text-[11px] text-[#5c462e]">Bônus</span>
                          <span className="font-ink-num font-bold text-lg text-[#1c1209]">
                            {roll.modifier >= 0 ? `+${roll.modifier}` : `${roll.modifier}`}
                          </span>
                        </div>
                        <span className="text-[#5c462e]">=</span>
                        <div className="flex flex-col items-center border-b-2 border-[var(--ink-accent)]/70 px-2">
                          <span className="italic text-[11px] font-bold text-[var(--ink-accent)]">Total</span>
                          <span className="font-ink-num text-2xl font-black text-[#181009]">
                            {isShuffling ? '…' : roll.total}
                          </span>
                        </div>
                      </>
                    ) : null}
                  </div>

                  {roll.damageRoll && !isShuffling && (
                    <div className="mt-3 pt-2.5 border-t border-[#3a2819]/25">
                      <div className="font-serif italic text-[11px] font-bold text-[#7a1818] uppercase tracking-wider">
                        Dano Causado{roll.damageType ? ` · ${roll.damageType}` : ''} ({roll.damageRoll.formula})
                        {roll.damageRoll.isCritical ? ' · Crítico (dados dobrados)' : ''}
                      </div>
                      <div className="mt-1 flex items-center justify-center gap-2 font-ink-num">
                        <span className="text-xs text-[#5c462e]">
                          Dados [{roll.damageRoll.rolls.join(', ')}]
                          {roll.damageRoll.modifier !== 0 &&
                            ` ${roll.damageRoll.modifier >= 0 ? '+' : ''}${roll.damageRoll.modifier}`}
                        </span>
                        <span className="text-[#5c462e]">=</span>
                        <span className="text-xl font-black text-[#7a1818] border-b border-[#7a1818]/60 px-1.5">
                          {roll.damageRoll.total}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Dados Poliédricos Rápidos */}
            {onRollDie && (
              <div className="flex flex-wrap items-center justify-center gap-2 border-t border-[#3a2819]/25 pt-2">
                <span className="font-serif italic text-[11px] text-[#5c462e]">Outros dados:</span>
                {DIE_OPTIONS.map((sides) => (
                  <button
                    key={sides}
                    type="button"
                    onClick={() => onRollDie(sides)}
                    className="font-ink-num text-xs font-bold text-[#3a2819] hover:text-[#7a1818] hover:underline px-1 cursor-pointer"
                    title={`Rolar 1d${sides}`}
                  >
                    d{sides}
                  </button>
                ))}
              </div>
            )}

            {history.length > 1 && (
              <div className="mt-3 border-t border-[#3a2819]/35 pt-2">
                <div className="mb-1 flex items-center gap-1 font-serif italic text-xs text-[#5c462e]">
                  <History className="h-3.5 w-3.5" />
                  <span>Últimas Rolagens</span>
                </div>
                <div className="space-y-0.5 max-h-20 overflow-y-auto antique-scrollbar pr-1">
                  {history.slice(1, 5).map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between border-b border-[#3a2819]/20 py-0.5 font-serif text-xs text-[#3b2b1d]"
                    >
                      <span className="italic font-semibold truncate mr-2">{h.skillName}</span>
                      <span className="font-ink-num text-[11px] shrink-0">
                        d{h.dieSides || 20}({h.naturalRoll})
                        {h.modifier !== 0 || h.rollKind !== 'dice'
                          ? ` ${h.modifier >= 0 ? `+${h.modifier}` : h.modifier} = `
                          : ' = '}
                        <strong className="text-[#181009]">{h.total}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-3 flex flex-wrap justify-end items-center gap-3 border-t border-[#3a2819]/35 pt-2.5 font-serif italic text-sm font-bold">
              {(exhaustionLevel || 0) > 0 && isD20 && (
                <span className="mr-auto text-[11px] text-[#7a1818] font-normal">
                  Inclui −{(exhaustionLevel || 0) * 2} (Exaustão nv {exhaustionLevel})
                </span>
              )}
              {heroicInspiration && onUseHeroicInspiration && !isShuffling && (
                <button
                  type="button"
                  onClick={onUseHeroicInspiration}
                  className="flex items-center gap-1 text-xs border border-[#8c5e14] bg-[#c29b59]/25 px-2 py-0.5 text-[#6e460d] hover:bg-[#c29b59]/45 cursor-pointer transition-colors"
                  title="Gasta Inspiração Heroica (2024) para jogar novamente este dado"
                >
                  ✦ Usar Inspiração
                </button>
              )}
              {onReroll && roll.rollKind !== 'feature-attack' && (
                <button
                  type="button"
                  onClick={() => onReroll()}
                  className="flex items-center gap-1.5 text-[#3a2819] hover:text-[#7a1818] cursor-pointer transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Rolar Novamente</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="text-[var(--ink-accent)] border-b border-[var(--ink-accent)]/60 hover:border-[var(--ink-accent)] cursor-pointer transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
