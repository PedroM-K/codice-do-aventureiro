import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Trash2, ChevronDown, Moon, Sun, Search, Sparkles } from 'lucide-react';
import type { AbilityName, CharacterSheet, RollResult, Spell } from '../../types/dnd';
import {
  buildMulticlassSpellSlots,
  buildSpellSlotsForClassAndLevel,
  calcProficiencyBonus,
  calcSpellAttackMod,
  calcSpellSaveDC,
  executeLongRest,
  executeShortRest,
  formatModifier,
  getPreparedSpellsCap,
} from '../../utils/dndRules';
import { findSrdClassByName, isThirdCasterSubclass, SRD_QUICK_SPELLS } from '../../constants/srd2024Data';
import { FolioBalloon, FolioHeader } from '../common/ManuscriptControls';
import { BaroqueCorner, RightPageBaroqueFrame } from '../common/GrimoireIcons';
import { InkNumberInput } from '../common/InkNumberInput';
import {
  GrimoireColophonControls,
  type GrimoireBookActions,
} from '../common/GrimoireColophonControls';

interface SpellsTabProps {
  sheet: CharacterSheet;
  page?: 'left' | 'right' | 'both';
  bookActions?: GrimoireBookActions;
  onUpdate: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onNotify?: (text: string, type?: 'error' | 'info') => void;
  onShowRollResult?: (roll: RollResult) => void;
}

const SPELL_SCHOOLS = [
  'Abjuração',
  'Adivinhação',
  'Conjuração',
  'Encantamento',
  'Evocação',
  'Ilusão',
  'Necromancia',
  'Transmutação',
  'Arcana',
];

const FILTER_LEVELS = [
  { label: 'Todas', value: -1 },
  { label: 'Truques', value: 0 },
  { label: '1º', value: 1 },
  { label: '2º', value: 2 },
  { label: '3º', value: 3 },
  { label: '4º', value: 4 },
  { label: '5º', value: 5 },
  { label: '6º', value: 6 },
  { label: '7º', value: 7 },
  { label: '8º', value: 8 },
  { label: '9º', value: 9 },
];

export const SpellsTab: React.FC<SpellsTabProps> = ({
  sheet,
  page = 'both',
  bookActions,
  onUpdate,
  onNotify,
  onShowRollResult,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<number>(-1);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyPrepared, setOnlyPrepared] = useState(false);
  const [expandedSpellIds, setExpandedSpellIds] = useState<Record<string, boolean>>({});
  const [isLongResting, setIsLongResting] = useState(false);
  const [isShortResting, setIsShortResting] = useState(false);
  const [restShining, setRestShining] = useState(false);

  const profBonus = calcProficiencyBonus(sheet.profile.level, sheet.overrideProficiencyBonus);
  const spellDC = calcSpellSaveDC(
    sheet.spellcastingAbility,
    sheet.abilities,
    profBonus,
    sheet.overrideSpellSaveDc
  );
  const spellAtk = calcSpellAttackMod(
    sheet.spellcastingAbility,
    sheet.abilities,
    profBonus,
    sheet.overrideSpellAttackMod
  );

  const hasSpellCalc =
    Boolean(sheet.spellcastingAbility) &&
    ((sheet.abilities[sheet.spellcastingAbility as AbilityName]?.value ?? 0) > 0 ||
      sheet.abilities[sheet.spellcastingAbility as AbilityName]?.overrideModifier !== undefined ||
      profBonus > 0);
  const toggleExpand = (id: string) => {
    setExpandedSpellIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleToggleSlot = (circle: number, slotIndex: number) => {
    onUpdate((prev) => {
      const slot = prev.spellSlots[circle] || { circle, total: 0, used: 0 };
      const newUsed = slotIndex < slot.used ? slotIndex : slotIndex + 1;
      return {
        ...prev,
        spellSlots: {
          ...prev.spellSlots,
          [circle]: {
            ...slot,
            used: Math.max(0, Math.min(slot.total, newUsed)),
          },
        },
      };
    });
  };

  const handleSetSlotTotal = (circle: number, total: number) => {
    onUpdate((prev) => ({
      ...prev,
      spellSlots: {
        ...prev.spellSlots,
        [circle]: {
          circle,
          total: Math.max(0, total),
          used: Math.min(prev.spellSlots[circle]?.used || 0, Math.max(0, total)),
          shortRest: prev.spellSlots[circle]?.shortRest ?? false,
        },
      },
    }));
  };

  const handleToggleShortRestSlot = (circle: number) => {
    onUpdate((prev) => {
      const slot = prev.spellSlots[circle] || { circle, total: 0, used: 0 };
      return {
        ...prev,
        spellSlots: {
          ...prev.spellSlots,
          [circle]: {
            ...slot,
            shortRest: !slot.shortRest,
          },
        },
      };
    });
  };

  const handleShortRest = (spendHitDie = false) => {
    setIsShortResting(true);
    setRestShining(true);
    setTimeout(() => setRestShining(false), 1000);
    setTimeout(() => {
      const { updatedSheet, healedFromHitDie, spentDieRoll } = executeShortRest(sheet, { spendHitDie });
      onUpdate(() => updatedSheet);
      setIsShortResting(false);
      if (spendHitDie && spentDieRoll !== undefined) {
        onNotify?.(`Descanso curto: +${healedFromHitDie} PV (Dado ${spentDieRoll}) e pactos restaurados.`);
      } else {
        onNotify?.('Descanso curto concluído (espaços marcados como Curto restaurados).');
      }
    }, 280);
  };

  const handleLongRest = () => {
    setIsLongResting(true);
    setTimeout(() => {
      onUpdate((prev) => executeLongRest(prev));
      setIsLongResting(false);
      onNotify?.(
        (sheet.exhaustionLevel || 0) > 0
          ? 'Descanso longo concluído: PV, espaços, Dados de Vida restaurados e -1 nível de Exaustão.'
          : 'Descanso longo concluído: PV, espaços de magia e metade dos Dados de Vida restaurados.'
      );
    }, 350);
  };

  const srdClass = findSrdClassByName(sheet.profile.characterClass);
  const hasMulticlass = Boolean(sheet.profile.classes && sheet.profile.classes.length > 1);
  const canCastSpells =
    (hasMulticlass && Boolean(buildMulticlassSpellSlots(sheet.profile.classes || []))) ||
    Boolean(srdClass && srdClass.casterType !== 'none') ||
    isThirdCasterSubclass(sheet.profile.characterClass, sheet.profile.subclass);
  const preparedCap = getPreparedSpellsCap(
    sheet.profile.characterClass,
    sheet.profile.level || 1,
    sheet.profile.subclass
  );
  const currentPreparedCount = sheet.spells.filter((s) => s.level > 0 && s.prepared).length;

  const handleSyncClassSlots = () => {
    const lvl = Math.max(1, sheet.profile.level || 1);
    const nextSlots = hasMulticlass
      ? buildMulticlassSpellSlots(sheet.profile.classes || [])
      : buildSpellSlotsForClassAndLevel(
          sheet.profile.characterClass,
          lvl,
          sheet.profile.subclass
        );
    if (!nextSlots) return;
    onUpdate((prev) => ({
      ...prev,
      spellcastingAbility: srdClass?.spellcastingAbility || prev.spellcastingAbility,
      spellSlots: nextSlots,
    }));
    onNotify?.(`Espaços de ${sheet.profile.characterClass} (Nível ${lvl}) preenchidos!`);
  };

  const handleAddQuickSpell = (spellName: string) => {
    const preset = SRD_QUICK_SPELLS.find((s) => s.name === spellName);
    if (!preset) return;
    const newSpell: Spell = {
      id: `spell_${Date.now()}`,
      name: preset.name,
      level: preset.level,
      school: preset.school,
      castingTime: preset.castingTime,
      range: preset.range,
      duration: preset.duration,
      components: preset.components,
      concentration: preset.concentration,
      description: preset.summary,
      prepared: true,
    };
    onUpdate((prev) => ({ ...prev, spells: [newSpell, ...prev.spells] }));
    onNotify?.(`Magia "${preset.name}" inscrita no grimório.`);
  };

  const handleAddSpell = () => {
    const newSpell: Spell = {
      id: `spell_${Date.now()}`,
      name: 'Nova Magia',
      level: selectedFilter >= 0 ? selectedFilter : 1,
      school: 'Evocação',
      castingTime: '1 ação',
      range: '9 metros',
      duration: 'Instantânea',
      components: 'V, S',
      description: 'Efeitos arcanos ou divinos da magia...',
      prepared: true,
    };

    onUpdate((prev) => ({
      ...prev,
      spells: [newSpell, ...prev.spells],
    }));

    setExpandedSpellIds((prev) => ({
      ...prev,
      [newSpell.id]: true,
    }));
  };

  const handleRemoveSpell = (id: string) => {
    onUpdate((prev) => ({
      ...prev,
      spells: prev.spells.filter((s) => s.id !== id),
    }));
  };

  const handleUpdateSpell = (id: string, updates: Partial<Spell>) => {
    onUpdate((prev) => ({
      ...prev,
      spells: prev.spells.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    }));
  };

  const filteredSpells = sheet.spells.filter((s) => {
    if (selectedFilter !== -1 && s.level !== selectedFilter) return false;
    if (onlyPrepared && s.level > 0 && !s.prepared) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return s.name.toLowerCase().includes(q) || (s.school || '').toLowerCase().includes(q);
    }
    return true;
  });

  const hitDice = sheet.hitDice || { total: sheet.profile.level || 0, used: 0, die: 8 };
  const availableHitDice = Math.max(0, hitDice.total - hitDice.used);

  const leftPage = page === 'right' ? null : (
    <div className="relative h-full w-full px-3 sm:px-6 lg:pl-9 lg:pr-8 py-2 sm:py-3 flex flex-col justify-between bg-transparent">
      <BaroqueCorner
        position="bottom-left"
        className="hidden lg:block absolute bottom-1.5 left-5 text-[var(--ink-border)] transition-colors duration-200"
        size={68}
      />

      <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-start space-y-3 ink-multiply">
        <FolioHeader title="Conjuração" />

        {/* Status de Conjuração em Balão */}
        <FolioBalloon cornerSize={22} delay={0.04} className="py-2 px-3 sm:px-4">
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5 text-center">
          <div className="border-b border-[#3a2819]/45 pb-1">
            <span className="block font-serif italic text-[11px] text-[#5c462e]">Atributo</span>
            <select
              value={sheet.spellcastingAbility || ''}
              onChange={(e) =>
                onUpdate((p) => ({
                  ...p,
                  spellcastingAbility: (e.target.value || '') as AbilityName | '',
                }))
              }
              className="folio-select font-ink-num text-base font-bold text-[#452466] px-2 cursor-pointer"
              title="Atributo de Conjuração"
            >
              <option value="">—</option>
              <option value="INT">INT</option>
              <option value="SAB">SAB</option>
              <option value="CAR">CAR</option>
            </select>
          </div>

          <div className="border-b border-[#3a2819]/45 pb-1">
            <span className="block font-serif italic text-[11px] text-[#5c462e]">
              CD Mágica{spellDC.isOverridden ? '*' : ''}
            </span>
            <InkNumberInput
              allowEmpty
              placeholder={spellDC.dc > 0 ? String(spellDC.dc) : '—'}
              value={sheet.overrideSpellSaveDc}
              onCommit={(val) => onUpdate((p) => ({ ...p, overrideSpellSaveDc: val }))}
              aria-label="Sobrescrever CD Mágica"
              className={`w-12 bg-transparent border-b border-transparent hover:border-[#452466]/50 focus:border-[#7a1818] text-center font-ink-num text-2xl font-bold text-[#452466] focus:outline-none ${
                spellDC.dc > 0 ? 'placeholder:text-[#181009]' : 'placeholder:text-[#75624e]/55'
              }`}
              title={spellDC.dc > 0 ? `Calculado: ${spellDC.dc} (digite para ajuste manual)` : 'Digite para definir CD manual'}
            />
          </div>

          <div className="border-b border-[#3a2819]/45 pb-1">
            <span className="block font-serif italic text-[11px] text-[#5c462e]">
              Ataque{spellAtk.isOverridden ? '*' : ''}
            </span>
            <InkNumberInput
              allowEmpty
              placeholder={hasSpellCalc ? formatModifier(spellAtk.mod) : '—'}
              value={sheet.overrideSpellAttackMod}
              onCommit={(val) => onUpdate((p) => ({ ...p, overrideSpellAttackMod: val }))}
              aria-label="Sobrescrever bônus de ataque mágico"
              className={`w-12 bg-transparent border-b border-transparent hover:border-[var(--ink-accent)]/50 focus:border-[var(--ink-accent)] text-center font-ink-num text-2xl font-bold text-[var(--ink-accent)] focus:outline-none ${
                hasSpellCalc ? 'placeholder:text-[#181009]' : 'placeholder:text-[#75624e]/55'
              }`}
              title={hasSpellCalc ? `Calculado: ${formatModifier(spellAtk.mod)} (digite para ajuste manual)` : 'Digite para definir ataque mágico manual'}
            />
          </div>

          <div className="border-b border-[#3a2819]/45 pb-1">
            <span className="block font-serif italic text-[11px] text-[#5c462e]">
              Prof.{sheet.overrideProficiencyBonus !== undefined ? '*' : ''}
            </span>
            <InkNumberInput
              allowEmpty
              placeholder={profBonus > 0 ? formatModifier(profBonus) : '—'}
              value={sheet.overrideProficiencyBonus}
              onCommit={(val) => onUpdate((p) => ({ ...p, overrideProficiencyBonus: val }))}
              aria-label="Sobrescrever bônus de proficiência"
              className={`w-12 bg-transparent border-b border-transparent hover:border-[var(--ink-accent)]/50 focus:border-[var(--ink-accent)] text-center font-ink-num text-2xl font-bold text-[var(--ink-accent)] focus:outline-none ${
                profBonus > 0 ? 'placeholder:text-[var(--ink-accent)]' : 'placeholder:text-[#75624e]/55'
              }`}
              title={profBonus > 0 ? `Calculado pelo Nível: ${formatModifier(profBonus)} (digite para ajuste manual)` : 'Digite para definir proficiência manual'}
            />
          </div>
          </div>
        </FolioBalloon>

        {/* Selos de Descanso Curto & Longo */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => handleShortRest(false)}
            disabled={isShortResting}
            className="flex items-center gap-1.5 border border-[var(--ink-border-soft)] bg-[#f4e6c8]/45 px-3 py-1 font-serif italic text-xs font-bold text-[#6e460d] hover:text-[var(--ink-accent)] hover:border-[var(--ink-accent)] active:translate-y-[1px] cursor-pointer transition-colors"
            style={{ boxShadow: 'inset 0 0 0 2px rgba(244, 230, 200, 0.55), inset 0 0 0 3px var(--ink-border-soft)' }}
            title="Recupera espaços marcados como Curto (ex: Pacto de Bruxo)"
          >
            <Sun className={`h-3.5 w-3.5 transition-transform duration-500 ease-out ${isShortResting ? 'rotate-90 scale-115' : ''}`} />
            <span>Descanso Curto</span>
          </button>

          {availableHitDice > 0 && (
            <button
              type="button"
              onClick={() => handleShortRest(true)}
              disabled={isShortResting}
              className="font-serif italic text-[11px] font-semibold text-[#214b57] hover:underline cursor-pointer transition-colors"
              title={`Gasta 1 Dado de Vida (1d${hitDice.die}+CON) e conclui Descanso Curto (${availableHitDice} disponíveis)`}
            >
              + Curar 1d{hitDice.die}
            </button>
          )}

          <button
            type="button"
            onClick={handleLongRest}
            disabled={isLongResting}
            className="flex items-center gap-1.5 border border-[var(--ink-border-soft)] bg-[#f4e6c8]/45 px-3 py-1 font-serif italic text-xs font-bold text-[#452466] hover:text-[var(--ink-accent)] hover:border-[var(--ink-accent)] active:translate-y-[1px] cursor-pointer transition-colors"
            style={{ boxShadow: 'inset 0 0 0 2px rgba(244, 230, 200, 0.55), inset 0 0 0 3px var(--ink-border-soft)' }}
            title="Restaura PV para o Máximo, todos os espaços de magia, testes de morte e metade dos Dados de Vida"
          >
            <Moon className={`h-3.5 w-3.5 transition-transform duration-500 ease-out ${isLongResting ? '-rotate-15 scale-115' : ''}`} />
            <span>Descanso Longo</span>
          </button>
        </div>

        {/* Espaços de Magia (1º ao 9º Círculo) em Balão Ornamentado */}
        <FolioBalloon cornerSize={24} insetPx={3} delay={0.08} className="py-2.5 px-4">
          <div className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--ink-border-soft)] pb-1">
            <span className="font-serif italic font-bold text-sm text-[var(--ink-accent)]">
              Espaços de Magia
            </span>
            <div className="flex items-center gap-2">
              {canCastSpells && (hasMulticlass || srdClass) && (
                <button
                  type="button"
                  onClick={handleSyncClassSlots}
                  className="font-serif italic text-[10.5px] font-bold text-[var(--ink-accent)] underline hover:opacity-80 cursor-pointer"
                  title={`Preenche espaços de ${sheet.profile.characterClass || srdClass?.name} no Nível ${Math.max(1, sheet.profile.level || 1)}`}
                >
                  Auto-preencher ({hasMulticlass ? 'Multiclasse' : srdClass?.name})
                </button>
              )}
            </div>
          </div>

          {sheet.concentratingOn && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-between gap-2 rounded-sm border border-[#452466]/45 bg-[#452466]/[0.09] px-2.5 py-1 text-[11px] font-serif"
            >
              <span className="flex items-center gap-1.5 text-[#452466] font-semibold truncate">
                <span className="inline-block animate-arcane-orbit text-xs" aria-hidden="true">✦</span>
                <span>
                  Concentrando: <strong>{sheet.concentratingOn}</strong>
                </span>
              </span>
              <button
                type="button"
                onClick={() => onUpdate((p) => ({ ...p, concentratingOn: undefined }))}
                className="text-[10px] font-bold text-[#7a1818] hover:underline shrink-0 cursor-pointer"
              >
                Encerrar
              </button>
            </motion.div>
          )}

          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((circle) => {
              const slot = sheet.spellSlots[circle] || { circle, total: 0, used: 0 };
              const total = slot.total || 0;
              const used = slot.used || 0;
              const available = Math.max(0, total - used);

              return (
                <div
                  key={circle}
                  className={`border border-[var(--ink-border-soft)]/70 bg-[#f6ecd4]/28 px-1.5 py-1.5 flex flex-col items-center transition-opacity ${
                    restShining && total > 0 ? 'animate-rest-shimmer ' : ''
                  }${total > 0 && available === 0 ? 'opacity-50' : ''}`}
                >
                  <div className="flex items-baseline gap-1">
                    <span className="font-serif italic text-[11.5px] font-bold text-[#181009]">
                      {circle}º Círculo
                    </span>
                    {total > 0 && (
                      <span className="font-ink-num text-[10px] text-[#5c462e]">
                        ({available}/{total})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 text-[10px] font-serif text-[#5c462e]">
                    <span>Máx:</span>
                    <InkNumberInput
                      allowEmpty
                      min={0}
                      max={8}
                      fallbackValue={0}
                      placeholder="—"
                      value={total > 0 ? total : undefined}
                      onCommit={(val) => handleSetSlotTotal(circle, val ?? 0)}
                      aria-label={`Espaços máximos do ${circle}º círculo`}
                      className="w-6 bg-transparent border-b border-[var(--ink-border-soft)] hover:border-[var(--ink-accent)] text-center font-ink-num text-[11px] font-bold text-[#181009] placeholder:text-[#75624e]/55 focus:outline-none focus:border-[var(--ink-accent)]"
                    />
                    <button
                      type="button"
                      onClick={() => handleToggleShortRestSlot(circle)}
                      className={`ml-1 italic text-[9px] cursor-pointer ${
                        slot.shortRest ? 'font-bold text-[#6e460d] underline' : 'text-[#75624e]/75 hover:text-[#181009]'
                      }`}
                      title="Recupera também em Descanso Curto (Pacto de Bruxo)"
                    >
                      {slot.shortRest ? 'Curto' : 'Longo'}
                    </button>
                  </div>

                  {total > 0 && (
                    <div className="flex flex-wrap items-center justify-center gap-1 mt-1">
                      {Array.from({ length: total }).map((_, idx) => {
                        const isSpent = idx < used;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleToggleSlot(circle, idx)}
                            className={`h-3 w-3 rounded-full border border-[var(--ink-border)] cursor-pointer transition-all hover:scale-115 active:scale-90 ${
                              isSpent
                                ? 'bg-transparent opacity-45'
                                : 'bg-[var(--ink-accent)]'
                            }`}
                            title={isSpent ? `Espaço ${idx + 1} gasto` : `Espaço ${idx + 1} disponível`}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          </div>
        </FolioBalloon>

        <GrimoireColophonControls actions={bookActions} className="mt-auto pt-2 pb-1 lg:ml-[54px] w-full max-w-[345px]" />
      </div>
    </div>
  );

  const rightPage = page === 'left' ? null : (
    <div className="relative h-full w-full px-2 sm:px-6 lg:pl-7 lg:pr-4 py-2 sm:py-3 flex flex-col">
      <div className="relative flex-1 flex flex-col px-4 sm:px-8 pt-3 pb-5 min-h-0">
        <RightPageBaroqueFrame />

        <div className="relative z-10 text-center mb-2 ink-multiply">
          <h2 className="font-calligraphy text-[26px] xl:text-[30px] font-semibold tracking-wide text-[var(--ink-accent)] leading-none transition-colors duration-200">
            Magias
          </h2>
          {preparedCap !== null && (
            <p className="font-serif italic text-[10.5px] text-[#5c462e] mt-0.5">
              Preparadas: <strong className={currentPreparedCount > preparedCap ? 'text-[#7a1818]' : 'text-[#452466]'}>{currentPreparedCount}</strong> / {preparedCap} ({sheet.profile.characterClass})
            </p>
          )}
        </div>

        {/* Filtros Caligráficos, Busca & Botão Adicionar */}
        <div className="relative z-10 space-y-1.5 border-b border-[#261b12]/50 pb-1.5 mb-2 ink-multiply">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="relative flex-1 min-w-[110px] flex items-center gap-1.5 border-b border-[#3a2819]/30 pb-0.5">
              <Search className="h-3 w-3 text-[#6e5843] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar magia..."
                className="w-full bg-transparent font-serif italic text-xs text-[#181009] placeholder:text-[#75624e]/80 focus:outline-none"
              />
            </label>

            <select
              aria-label="Adicionar magia SRD rápida"
              value=""
              onChange={(e) => {
                if (e.target.value) handleAddQuickSpell(e.target.value);
              }}
              className="folio-select font-serif italic text-[11px] font-semibold text-[#452466] py-0.5 pl-1.5 cursor-pointer max-w-[130px]"
            >
              <option value="">+ Magia SRD...</option>
              {SRD_QUICK_SPELLS.map((sp) => (
                <option key={sp.name} value={sp.name}>
                  {sp.level === 0 ? 'T' : `${sp.level}º`} · {sp.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyPrepared((p) => !p)}
              className={`font-serif italic text-[11px] shrink-0 cursor-pointer ${
                onlyPrepared ? 'font-bold text-[#452466] underline' : 'text-[#6e5843] hover:text-[#181009]'
              }`}
            >
              Preparadas
            </button>

            <button
              type="button"
              onClick={handleAddSpell}
              className="flex items-center gap-0.5 font-serif italic text-xs font-bold text-[var(--ink-accent)] hover:opacity-80 active:translate-y-[0.5px] transition-all cursor-pointer shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Nova</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-[2px]">
            {FILTER_LEVELS.map((filter) => {
              const isSelected = selectedFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setSelectedFilter(filter.value)}
                  className={`relative font-serif italic text-xs px-1 pb-0.5 cursor-pointer transition-colors ${
                    isSelected
                      ? 'font-bold text-[var(--ink-accent)]'
                      : 'text-[#5c462e] hover:text-[#181009]'
                  }`}
                >
                  {filter.label}
                  {isSelected && (
                    <motion.span
                      layoutId="spell-filter-ink-rule"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[var(--ink-accent)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Lista de Magias em Linhas de Grimório */}
        <div className="relative z-10 flex-1 overflow-y-auto antique-scrollbar pr-1 space-y-1.5 min-h-0 ink-multiply">
          {filteredSpells.length === 0 ? (
            <div className="py-10 text-center text-[#6e5843] font-serif italic text-sm">
              Nenhuma magia.
              <div className="mt-2">
                <button
                  type="button"
                  onClick={handleAddSpell}
                  className="text-xs font-bold text-[#452466] underline cursor-pointer"
                >
                  + Nova magia
                </button>
              </div>
            </div>
          ) : (
            filteredSpells.map((spell) => {
              const isExpanded = !!expandedSpellIds[spell.id];
              return (
                <div key={spell.id} className="border-b border-[#261b12]/45 pb-1">
                  <div
                    onClick={() => toggleExpand(spell.id)}
                    className="flex items-center justify-between gap-2 py-1 cursor-pointer hover:bg-[#3a2819]/[0.04]"
                  >
                    <div className="flex items-baseline gap-2 min-w-0 flex-1">
                      <span className="font-serif italic text-[11px] font-bold text-[#452466] shrink-0">
                        {spell.level === 0 ? 'Truque' : `${spell.level}º`}
                      </span>
                      <input
                        type="text"
                        value={spell.name}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleUpdateSpell(spell.id, { name: e.target.value })}
                        className="flex-1 bg-transparent border-b border-transparent hover:border-[#3a2819]/40 focus:border-[#452466] font-serif font-bold text-sm text-[#181009] focus:outline-none min-w-0"
                      />
                      <span className="font-serif italic text-[11px] text-[#6e5843] shrink-0">
                        ({spell.school || 'Arcana'})
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (spell.level > 0) {
                            const slot = sheet.spellSlots[spell.level];
                            if (!slot || slot.total - slot.used <= 0) {
                              onNotify?.(`Sem espaços disponíveis no ${spell.level}º círculo.`, 'error');
                              return;
                            }
                            onUpdate((p) => ({
                              ...p,
                              concentratingOn:
                                spell.concentration || spell.duration.toLowerCase().includes('conc')
                                  ? spell.name
                                  : p.concentratingOn,
                              spellSlots: {
                                ...p.spellSlots,
                                [spell.level]: { ...slot, used: slot.used + 1 },
                              },
                            }));
                          } else if (
                            spell.concentration ||
                            spell.duration.toLowerCase().includes('conc')
                          ) {
                            onUpdate((p) => ({ ...p, concentratingOn: spell.name }));
                          }

                          const diceMatch = spell.description.match(/(\d+)\s*d\s*(\d+)/i);
                          if (diceMatch && onShowRollResult) {
                            const count = Math.max(1, Math.min(20, Number(diceMatch[1]) || 1));
                            const sides = Number(diceMatch[2]) || 8;
                            const rolls = Array.from(
                              { length: count },
                              () => Math.floor(Math.random() * sides) + 1
                            );
                            const sum = rolls.reduce((a, b) => a + b, 0);
                            const isAttack = spell.description.toLowerCase().includes('ataque');
                            const d20 = isAttack ? Math.floor(Math.random() * 20) + 1 : sum;
                            onShowRollResult({
                              id: `roll_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                              skillName: spell.name,
                              abilityName: sheet.spellcastingAbility || 'DADO',
                              naturalRoll: d20,
                              rolls: isAttack ? [d20] : rolls,
                              dieSides: isAttack ? 20 : sides,
                              mode: 'normal',
                              rollKind: isAttack ? 'feature-attack' : 'dice',
                              modifier: isAttack ? spellAtk.mod : 0,
                              total: isAttack ? d20 + spellAtk.mod : sum,
                              isNat20: isAttack && d20 === 20,
                              isNat1: isAttack && d20 === 1,
                              damageRoll: isAttack
                                ? {
                                    formula: `${count}d${sides}`,
                                    rolls,
                                    modifier: 0,
                                    total: sum,
                                  }
                                : undefined,
                              timestamp: Date.now(),
                            });
                          }
                          onNotify?.(
                            spell.level > 0
                              ? `${spell.name} lançada (${spell.level}º círculo).`
                              : `${spell.name} lançada.`
                          );
                        }}
                        className="inline-flex items-center gap-0.5 border border-[var(--ink-accent)]/50 bg-[var(--balloon-bg)] px-1.5 py-[1px] font-serif italic text-[10px] font-bold text-[var(--ink-accent)] hover:bg-[var(--ink-accent)] hover:text-[#f6ecd4] transition-colors cursor-pointer"
                        title={
                          spell.level > 0
                            ? `Gastar 1 espaço do ${spell.level}º círculo e lançar`
                            : 'Lançar truque'
                        }
                      >
                        <Sparkles className="h-2.5 w-2.5" />
                        <span>Lançar</span>
                      </button>
                      {(spell.concentration || spell.duration.toLowerCase().includes('conc')) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdate((p) => ({
                              ...p,
                              concentratingOn: p.concentratingOn === spell.name ? undefined : spell.name,
                            }));
                          }}
                          className={`font-serif italic text-[10px] cursor-pointer ${
                            sheet.concentratingOn === spell.name
                              ? 'font-bold text-[#7a1818] underline'
                              : 'text-[#6e5843] hover:text-[#452466]'
                          }`}
                          title="Alternar concentração ativa nesta magia"
                        >
                          {sheet.concentratingOn === spell.name ? '● Conc.' : 'Conc.'}
                        </button>
                      )}
                      {spell.level > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUpdateSpell(spell.id, { prepared: !spell.prepared });
                          }}
                          className={`font-serif italic text-[10px] cursor-pointer ${
                            spell.prepared
                              ? 'font-bold text-[#452466] underline'
                              : 'text-[#75624e]'
                          }`}
                        >
                          {spell.prepared ? 'Preparada' : 'Reserva'}
                        </button>
                      )}
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-[#5c462e] transition-transform duration-200 ease-out ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="pt-1 pb-2 pl-3 space-y-1.5 border-l border-[#3a2819]/35">
                          <div className="flex flex-wrap items-center gap-3 text-[11px] font-serif">
                            <label className="flex items-center gap-1">
                              <span className="italic text-[#5c462e]">Círculo:</span>
                              <select
                                value={spell.level}
                                onChange={(e) => handleUpdateSpell(spell.id, { level: Number(e.target.value) })}
                                className="bg-transparent border-b border-[#3a2819]/50 font-semibold text-[#452466] focus:outline-none cursor-pointer"
                              >
                                <option value={0}>Truque</option>
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => (
                                  <option key={lvl} value={lvl}>
                                    {lvl}º Círculo
                                  </option>
                                ))}
                              </select>
                            </label>

                            <label className="flex items-center gap-1">
                              <span className="italic text-[#5c462e]">Escola:</span>
                              <select
                                value={spell.school || 'Arcana'}
                                onChange={(e) => handleUpdateSpell(spell.id, { school: e.target.value })}
                                className="bg-transparent border-b border-[#3a2819]/50 font-semibold text-[#181009] focus:outline-none cursor-pointer"
                              >
                                {SPELL_SCHOOLS.map((school) => (
                                  <option key={school} value={school}>
                                    {school}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-serif">
                            <div>
                              <span className="italic text-[#5c462e]">Tempo: </span>
                              <input
                                type="text"
                                value={spell.castingTime}
                                onChange={(e) => handleUpdateSpell(spell.id, { castingTime: e.target.value })}
                                className="w-16 bg-transparent border-b border-[#3a2819]/50 text-[#181009] focus:outline-none focus:border-[#452466]"
                              />
                            </div>
                            <div>
                              <span className="italic text-[#5c462e]">Alcance: </span>
                              <input
                                type="text"
                                value={spell.range}
                                onChange={(e) => handleUpdateSpell(spell.id, { range: e.target.value })}
                                className="w-16 bg-transparent border-b border-[#3a2819]/50 text-[#181009] focus:outline-none focus:border-[#452466]"
                              />
                            </div>
                            <div>
                              <span className="italic text-[#5c462e]">Duração: </span>
                              <input
                                type="text"
                                value={spell.duration}
                                onChange={(e) => handleUpdateSpell(spell.id, { duration: e.target.value })}
                                className="w-16 bg-transparent border-b border-[#3a2819]/50 text-[#181009] focus:outline-none focus:border-[#452466]"
                              />
                            </div>
                            <div>
                              <span className="italic text-[#5c462e]">Comp: </span>
                              <input
                                type="text"
                                value={spell.components || ''}
                                onChange={(e) => handleUpdateSpell(spell.id, { components: e.target.value })}
                                className="w-12 bg-transparent border-b border-[#3a2819]/50 text-[#181009] focus:outline-none focus:border-[#452466]"
                              />
                            </div>
                          </div>

                          <textarea
                            rows={2}
                            value={spell.description}
                            onChange={(e) => handleUpdateSpell(spell.id, { description: e.target.value })}
                            className="w-full bg-transparent border-b border-[#3a2819]/40 font-serif text-xs leading-relaxed text-[#181009] focus:outline-none focus:border-[#452466] resize-none"
                          />

                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleRemoveSpell(spell.id)}
                              className="flex items-center gap-1 font-serif italic text-[11px] text-[#7a1818] hover:underline cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" /> Apagar inscrição
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );

  if (page === 'left') return leftPage;
  if (page === 'right') return rightPage;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
      {leftPage}
      {rightPage}
    </div>
  );
};
