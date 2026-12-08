import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Plus, Sun, Trash2 } from 'lucide-react';
import type {
  AbilityName,
  AcFormulaType,
  CharacterSheet,
  RollMode,
  SkillDefinition,
  SkillProficiencyLevel,
} from '../../types/dnd';
import {
  calcAbilityModifier,
  calcACTotal,
  calcAutoBaseAC,
  calcClassSpeedBonusMeters,
  calcEffectiveSpeed,
  calcExhaustionD20Penalty,
  calcInitiativeTotal,
  calcPassivePerception,
  calcProficiencyBonus,
  calcSavingThrowTotal,
  calcSheetD20Options,
  calcSkillTotal,
  formatModifier,
  applyDamageRule,
  applyHealingRule,
  executeLongRest,
  executeShortRest,
} from '../../utils/dndRules';
import {
  BaroqueCorner,
  CameoRingIcon,
  HandDrawnD20Icon,
  RightPageBaroqueFrame,
} from '../common/GrimoireIcons';
import { InkNumberInput } from '../common/InkNumberInput';
import { VitalityHeartBadge, WaxSealToggle } from '../common/ManuscriptControls';
import { COMBAT_CONDITIONS } from '../../constants/srd2024Data';
import {
  GrimoireColophonControls,
  type GrimoireBookActions,
} from '../common/GrimoireColophonControls';

interface AttributesAndSkillsTabProps {
  sheet: CharacterSheet;
  page?: 'left' | 'right' | 'both';
  bookActions?: GrimoireBookActions;
  onUpdate: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onRollSkill: (skill: SkillDefinition, mode?: RollMode) => void;
  onRollAbility?: (ability: AbilityName, mode?: RollMode) => void;
  onRollSavingThrow?: (ability: AbilityName, mode?: RollMode) => void;
  onRollInitiative?: (mode?: RollMode) => void;
  onNotify?: (text: string, type?: 'error' | 'info') => void;
}

const ABILITIES_LIST: Array<{ key: AbilityName; label: string; fullName: string }> = [
  { key: 'FOR', label: 'FOR', fullName: 'Força' },
  { key: 'DES', label: 'DES', fullName: 'Destreza' },
  { key: 'CON', label: 'CON', fullName: 'Constituição' },
  { key: 'INT', label: 'INT', fullName: 'Inteligência' },
  { key: 'SAB', label: 'SAB', fullName: 'Sabedoria' },
  { key: 'CAR', label: 'CAR', fullName: 'Carisma' },
];

const D20_FACE_LABELS = ['20', '14', '8', '18', '10', '20', '11', '18', '20', '20', '12', '16', '9', '20', '15', '7', '19', '20'];

export const AttributesAndSkillsTab: React.FC<AttributesAndSkillsTabProps> = ({
  sheet,
  page = 'both',
  bookActions,
  onUpdate,
  onRollSkill,
  onRollAbility,
  onRollSavingThrow,
  onRollInitiative,
  onNotify,
}) => {
  const [customHpAmount, setCustomHpAmount] = useState<number | undefined>(undefined);
  const [newBonusName, setNewBonusName] = useState('');
  const [newBonusValue, setNewBonusValue] = useState<number | undefined>(undefined);
  const [rollingSkillId, setRollingSkillId] = useState<string | null>(null);
  const [justCycledSkillId, setJustCycledSkillId] = useState<string | null>(null);
  const [editingSkillId, setEditingSkillId] = useState<string | null>(null);
  const [editingAbilityKey, setEditingAbilityKey] = useState<AbilityName | null>(null);
  const [editingInitiative, setEditingInitiative] = useState(false);
  const [hpFeedback, setHpFeedback] = useState<{ id: number; text: string; isDamage: boolean } | null>(null);
  const [isDamageShaking, setIsDamageShaking] = useState(false);
  const [concentrationPrompt, setConcentrationPrompt] = useState<{ spellName: string; dc: number } | null>(null);

  const profBonus = calcProficiencyBonus(sheet.profile.level, sheet.overrideProficiencyBonus);
  const d20Opts = calcSheetD20Options(sheet);
  const exhPenalty = calcExhaustionD20Penalty(sheet.exhaustionLevel);
  const equippedArmor = sheet.inventory.find(
    (it) => it.equipped && it.armorCategory && it.armorCategory !== 'shield'
  );
  const equippedArmorBaseAc = equippedArmor?.armorBaseAc;
  const heavyMinStr =
    sheet.heavyArmorMinStr ??
    (equippedArmor?.armorCategory === 'heavy' ? equippedArmor.armorMinStr : undefined);
  const hasHeavyStrPenalty = Boolean(
    sheet.acFormula === 'heavy' &&
      heavyMinStr &&
      (sheet.abilities.FOR?.value ?? 10) < heavyMinStr
  );
  const classSpeedBonus = calcClassSpeedBonusMeters(sheet);
  const acInfo = calcACTotal(sheet.acBase, sheet.acBonuses, sheet.overrideAc);
  const initInfo = calcInitiativeTotal(sheet.abilities, sheet.initiativeOverride, d20Opts);
  const passivePerc = calcPassivePerception(
    sheet.skills,
    sheet.abilities,
    profBonus,
    sheet.passivePerceptionOverride,
    d20Opts
  );
  const speedInfo = calcEffectiveSpeed(
    sheet.speed,
    sheet.exhaustionLevel,
    hasHeavyStrPenalty,
    classSpeedBonus
  );
  const hitDice = sheet.hitDice || { total: sheet.profile.level || 0, used: 0, die: 8 as const };
  const availableHitDice = Math.max(0, hitDice.total - hitDice.used);
  const hasExplicitHitDice = Boolean(sheet.hitDice);

  const handleShortRest = (spendHitDie = false) => {
    const { updatedSheet, healedFromHitDie, spentDieRoll } = executeShortRest(sheet, { spendHitDie });
    onUpdate(() => updatedSheet);
    if (spendHitDie && spentDieRoll !== undefined) {
      pushHpFeedback(`+${healedFromHitDie}`, false);
      onNotify?.(`Descanso curto: +${healedFromHitDie} PV (Dado ${spentDieRoll}) e recursos restaurados.`);
    } else {
      onNotify?.('Descanso curto concluído.');
    }
  };

  const handleLongRest = () => {
    const hadExh = (sheet.exhaustionLevel || 0) > 0;
    onUpdate((prev) => executeLongRest(prev));
    onNotify?.(
      hadExh
        ? 'Descanso longo concluído: PV, espaços, Dados de Vida restaurados e −1 Exaustão.'
        : 'Descanso longo concluído: PV, espaços e metade dos Dados de Vida restaurados.'
    );
  };
  const hasInitiativeData =
    (sheet.abilities.DES?.value ?? 0) > 0 ||
    sheet.abilities.DES?.overrideModifier !== undefined ||
    initInfo.isOverridden ||
    initInfo.total !== 0;
  const deathSaves = sheet.deathSaves || { successes: 0, failures: 0 };
  const isCriticalHp = sheet.hpMax > 0 && sheet.hpCurrent <= 0;
  const isLowHp = sheet.hpMax > 0 && sheet.hpCurrent > 0 && sheet.hpCurrent / sheet.hpMax <= 0.35;
  const showDeathSaves =
    isCriticalHp ||
    deathSaves.successes > 0 ||
    deathSaves.failures > 0;

  const pushHpFeedback = (text: string, isDamage: boolean) => {
    const id = Date.now();
    setHpFeedback({ id, text, isDamage });
    window.setTimeout(() => {
      setHpFeedback((cur) => (cur?.id === id ? null : cur));
    }, 1300);
  };

  const handleApplyDamage = (amount: number) => {
    if (amount > 0) {
      setIsDamageShaking(false);
      window.requestAnimationFrame(() => setIsDamageShaking(true));
      window.setTimeout(() => setIsDamageShaking(false), 320);
      pushHpFeedback(`−${amount}`, true);
      if (sheet.concentratingOn) {
        setConcentrationPrompt({
          spellName: sheet.concentratingOn,
          dc: Math.max(10, Math.floor(amount / 2)),
        });
      }
    }
    onUpdate((prev) => {
      const result = applyDamageRule(
        prev.hpCurrent,
        prev.tempHpActive,
        prev.tempHpCurrent,
        amount
      );
      return {
        ...prev,
        hpCurrent: result.newCurrentHp,
        tempHpActive: result.newTempHpActive,
        tempHpCurrent: result.newTempHpCurrent,
      };
    });
  };

  const handleApplyHeal = (amount: number) => {
    if (amount > 0) {
      pushHpFeedback(`+${amount}`, false);
    }
    onUpdate((prev) => {
      const nextHp = applyHealingRule(prev.hpCurrent, prev.hpMax, amount);
      return {
        ...prev,
        hpCurrent: nextHp,
        deathSaves: nextHp > 0 ? { successes: 0, failures: 0 } : prev.deathSaves,
      };
    });
  };

  const handleToggleTempHp = () => {
    onUpdate((prev) => ({
      ...prev,
      tempHpActive: !prev.tempHpActive,
      tempHpCurrent: !prev.tempHpActive && prev.tempHpCurrent === 0 ? 5 : prev.tempHpCurrent,
    }));
  };

  const handleCycleProficiency = (skillId: string) => {
    setJustCycledSkillId(skillId);
    window.setTimeout(() => {
      setJustCycledSkillId((cur) => (cur === skillId ? null : cur));
    }, 320);
    onUpdate((prev) => ({
      ...prev,
      skills: prev.skills.map((s) => {
        if (s.id === skillId) {
          let nextLevel: SkillProficiencyLevel = 'proficient';
          if (s.proficiency === 'proficient') nextLevel = 'expert';
          else if (s.proficiency === 'expert') nextLevel = 'none';
          return { ...s, proficiency: nextLevel };
        }
        return s;
      }),
    }));
  };

  const handleToggleAcBonus = (bonusId: string) => {
    onUpdate((prev) => ({
      ...prev,
      acBonuses: prev.acBonuses.map((b) =>
        b.id === bonusId ? { ...b, active: !b.active } : b
      ),
    }));
  };

  const handleAddAcBonus = () => {
    if (!newBonusName.trim()) return;
    onUpdate((prev) => ({
      ...prev,
      acBonuses: [
        ...prev.acBonuses,
        {
          id: `bonus_${Date.now()}`,
          name: newBonusName.trim(),
          value: isNaN(Number(newBonusValue)) ? 0 : Number(newBonusValue),
          active: true,
        },
      ],
    }));
    setNewBonusName('');
    setNewBonusValue(undefined);
  };

  const handleToggleSavingThrow = (key: AbilityName) => {
    onUpdate((prev) => {
      const currentSaves = prev.savingThrows || {
        FOR: { proficient: false },
        DES: { proficient: false },
        CON: { proficient: false },
        INT: { proficient: false },
        SAB: { proficient: false },
        CAR: { proficient: false },
      };
      const entry = currentSaves[key] || { proficient: false };
      return {
        ...prev,
        savingThrows: {
          ...currentSaves,
          [key]: { ...entry, proficient: !entry.proficient },
        },
      };
    });
  };

  const handleSetDeathSave = (kind: 'successes' | 'failures', idx: number) => {
    onUpdate((prev) => {
      const current = prev.deathSaves || { successes: 0, failures: 0 };
      const curCount = current[kind];
      const nextCount = idx < curCount ? idx : idx + 1;
      return {
        ...prev,
        deathSaves: {
          ...current,
          [kind]: Math.max(0, Math.min(3, nextCount)),
        },
      };
    });
  };

  const handleRemoveAcBonus = (bonusId: string) => {
    onUpdate((prev) => ({
      ...prev,
      acBonuses: prev.acBonuses.filter((b) => b.id !== bonusId),
    }));
  };

  const handleAbilityChange = (key: AbilityName, val: number) => {
    onUpdate((prev) => {
      const nextAbilities = {
        ...prev.abilities,
        [key]: {
          ...prev.abilities[key],
          value: val,
        },
      };
      const formula = prev.acFormula || 'custom';
      return {
        ...prev,
        abilities: nextAbilities,
        acBase:
          formula === 'custom'
            ? prev.acBase
            : calcAutoBaseAC(nextAbilities, formula, {
                shieldEquipped: prev.shieldEquipped,
                armorBaseAc: equippedArmorBaseAc,
              }),
      };
    });
  };

  const activeConditions = sheet.conditions || [];
  const hasDisadvantageCondition = COMBAT_CONDITIONS.some(
    (c) => c.disadvantageD20 && activeConditions.includes(c.id)
  );

  const handleToggleCondition = (condId: string) => {
    onUpdate((prev) => {
      const current = prev.conditions || [];
      const exists = current.includes(condId);
      return {
        ...prev,
        conditions: exists ? current.filter((c) => c !== condId) : [...current, condId],
      };
    });
  };

  const handleTriggerSkillRoll = (skill: SkillDefinition) => {
    setRollingSkillId(skill.id);
    setTimeout(() => setRollingSkillId(null), 450);
    onRollSkill(skill);
  };

  const hpPercent = Math.max(0, Math.min(100, Math.round((sheet.hpCurrent / (sheet.hpMax || 1)) * 100)));

  // =========================================================================
  // PÁGINA ESQUERDA — RESPIRO AUTÊNTICO + STATUS VITAIS EM TINTA + ATRIBUTOS
  // =========================================================================
  const leftPage = page === 'right' ? null : (
    <div className="relative h-full w-full px-3 sm:px-6 lg:pl-10 lg:pr-8 py-2.5 sm:py-3 flex flex-col justify-between gap-2 bg-transparent">
      {/* Ornamento barroco no canto inferior esquerdo */}
      <BaroqueCorner
        position="bottom-left"
        className="hidden lg:block absolute bottom-1.5 left-5 text-[var(--ink-border)] transition-colors duration-200"
        size={64}
      />

      <div className="relative z-10 flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_136px] xl:grid-cols-[minmax(0,1fr)_144px] sm:grid-rows-[minmax(0,1fr)] gap-4 lg:gap-5 items-stretch">
        {/* Área Esquerda: 3 Balões Simétricos (PV, C.A., Salvaguardas) */}
        <div className="h-full min-h-0 flex flex-col justify-between gap-3 py-1 overflow-y-auto antique-scrollbar pr-0.5 ink-multiply">
            {/* 1. PONTOS DE VIDA (PV), VIDA TEMPORÁRIA, DADOS DE VIDA & CONTRA A MORTE */}
            <section
              style={
                !isCriticalHp && !isLowHp
                  ? { backgroundColor: 'var(--balloon-bg)' }
                  : undefined
              }
              className={`relative px-4 py-2.5 transition-colors duration-200 animate-balloon-enter ${
                isDamageShaking ? 'animate-hp-shake ' : ''
              }${
                isCriticalHp
                  ? 'bg-[#e8c6ba]/50 animate-vital-critical'
                  : isLowHp
                    ? 'bg-[#ebd0be]/45'
                    : ''
              }`}
            >
              <RightPageBaroqueFrame cornerSize={22} insetPx={3} />

              <div className="relative z-10 space-y-1.5">
                <div className="relative flex items-center justify-center gap-2 border-b border-[#3a2819]/35 pb-0.5">
                  <VitalityHeartBadge hpCurrent={sheet.hpCurrent} hpMax={sheet.hpMax} size={17} />
                  <h3 className="font-calligraphy text-[20px] leading-tight tracking-wide text-[var(--ink-accent)]">
                    Pontos de Vida
                  </h3>
                  <AnimatePresence>
                    {hpFeedback && (
                      <motion.span
                        key={hpFeedback.id}
                        initial={{ opacity: 0, y: 4, scale: 0.85 }}
                        animate={{ opacity: 1, y: -4, scale: 1.05 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.35 }}
                        className={`absolute right-0 font-ink-num text-sm font-bold ${
                          hpFeedback.isDamage ? 'text-[#8b1414]' : 'text-[#1c5937]'
                        }`}
                      >
                        {hpFeedback.text}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>

                <div className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1">
                  <div className="flex items-baseline gap-1">
                    <InkNumberInput
                      allowEmpty
                      min={0}
                      fallbackValue={0}
                      placeholder="—"
                      value={sheet.hpMax === 0 && sheet.hpCurrent === 0 ? undefined : sheet.hpCurrent}
                      onCommit={(val) => onUpdate((p) => ({ ...p, hpCurrent: Math.max(0, val ?? 0) }))}
                      aria-label="PV Atual"
                      className={`w-12 bg-transparent border-b border-transparent hover:border-[#2b1f14]/45 focus:border-[#7a1818] text-center font-ink-num font-bold text-[28px] leading-none placeholder:text-[#75624e]/50 focus:outline-none transition-colors duration-300 ${
                        isCriticalHp
                          ? 'text-[#a11616]'
                          : isLowHp
                            ? 'text-[#8c3214]'
                            : 'text-[#1c1209]'
                      }`}
                      title="PV Atual (clique para editar)"
                    />
                    <span className="font-serif text-lg text-[#5c462e]">/</span>
                    <InkNumberInput
                      allowEmpty
                      min={0}
                      fallbackValue={0}
                      placeholder="—"
                      value={sheet.hpMax > 0 ? sheet.hpMax : undefined}
                      onCommit={(val) => onUpdate((p) => ({ ...p, hpMax: Math.max(0, val ?? 0) }))}
                      aria-label="PV Máximo"
                      className="w-11 bg-transparent border-b border-transparent hover:border-[#2b1f14]/45 focus:border-[#7a1818] text-center font-ink-num font-semibold text-xl text-[#4a3826] placeholder:text-[#75624e]/50 focus:outline-none"
                      title="PV Máximo (clique para editar)"
                    />
                    <span className="font-serif italic text-[11px] text-[#6e5843] ml-0.5">máx</span>
                  </div>

                  <AnimatePresence initial={false}>
                    {sheet.tempHpActive && (
                      <motion.div
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: 'auto' }}
                        exit={{ opacity: 0, width: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden flex items-baseline gap-1 text-[#7a4f0a]"
                      >
                        <span className="font-serif italic text-xs">Temp:</span>
                        <InkNumberInput
                          min={0}
                          fallbackValue={0}
                          value={sheet.tempHpCurrent}
                          onCommit={(val) => onUpdate((p) => ({ ...p, tempHpCurrent: Math.max(0, val ?? 0) }))}
                          aria-label="Vida temporária atual"
                          className="w-10 bg-transparent border-b border-[#7a4f0a]/60 focus:border-[#7a1818] text-center font-ink-num font-bold text-lg focus:outline-none"
                          title="Vida Temporária atual"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Traço de Pena como Medidor de Vitalidade */}
                <div className="relative h-[5px] w-full border-t border-b border-[#3a2819]/50 overflow-hidden">
                  <div
                    className="h-full bg-[var(--ink-accent)]/85 transition-[width] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ width: `${hpPercent}%` }}
                  />
                </div>

                {/* Ações Rápidas em Tinta Pura */}
                <div className="flex items-center justify-between text-[12px] font-serif">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleApplyDamage(1)}
                      className="cursor-pointer font-semibold text-[#6e1717] hover:underline active:translate-y-[1px] transition-transform duration-100"
                      title="Aplicar 1 de dano"
                    >
                      −1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyDamage(5)}
                      className="cursor-pointer font-semibold text-[#6e1717] hover:underline active:translate-y-[1px] transition-transform duration-100"
                      title="Aplicar 5 de dano"
                    >
                      −5
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleApplyDamage(customHpAmount ?? 0)}
                      className="cursor-pointer italic font-bold text-[#6e1717] border-b border-[#6e1717]/40 hover:border-[#6e1717] active:translate-y-[1px] transition-transform duration-100"
                    >
                      Dano
                    </button>
                    <InkNumberInput
                      allowEmpty
                      min={1}
                      placeholder="—"
                      value={customHpAmount}
                      onCommit={(val) => setCustomHpAmount(val !== undefined ? Math.max(1, val) : undefined)}
                      aria-label="Quantidade de dano ou cura"
                      className="w-8 bg-transparent border-b border-[#3a2819]/50 text-center font-ink-num text-[12px] font-bold text-[#1c1209] placeholder:text-[#75624e]/55 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyHeal(customHpAmount ?? 0)}
                      className="cursor-pointer italic font-bold text-[#214b57] border-b border-[#214b57]/40 hover:border-[#214b57] active:translate-y-[1px] transition-transform duration-100"
                    >
                      Cura
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleApplyHeal(1)}
                      className="cursor-pointer font-semibold text-[#214b57] hover:underline active:translate-y-[1px] transition-transform duration-100"
                      title="Curar 1"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyHeal(5)}
                      className="cursor-pointer font-semibold text-[#214b57] hover:underline active:translate-y-[1px] transition-transform duration-100"
                      title="Curar 5"
                    >
                      +5
                    </button>
                  </div>
                </div>

                {/* Rodapé discreto: Vida Temporária + Dados de Vida */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#3a2819]/25 pt-1 text-[10.5px] font-serif">
                  <button
                    type="button"
                    onClick={handleToggleTempHp}
                    className={`italic cursor-pointer transition-colors ${
                      sheet.tempHpActive
                        ? 'text-[#7a1818] font-bold underline decoration-[#7a1818]/60'
                        : 'text-[#6e5843] hover:text-[#1e160f]'
                    }`}
                  >
                    {sheet.tempHpActive ? 'Ocultar Temp.' : '+ Vida Temp.'}
                  </button>

                  <div className="flex items-center gap-1 text-[#5c462e]">
                    <span className="italic" title="Dados de Vida disponíveis / totais">DV:</span>
                    <InkNumberInput
                      allowEmpty
                      min={0}
                      max={20}
                      fallbackValue={0}
                      placeholder="—"
                      value={hitDice.total > 0 ? Math.max(0, hitDice.total - hitDice.used) : undefined}
                      onCommit={(avail) => {
                        const a = Math.max(0, Math.min(hitDice.total || 20, avail ?? 0));
                        onUpdate((p) => {
                          const hd = p.hitDice || { total: p.profile.level || 0, used: 0, die: 8 };
                          const total = Math.max(hd.total, a);
                          return { ...p, hitDice: { ...hd, total, used: Math.max(0, total - a) } };
                        });
                      }}
                      aria-label="Dados de vida disponíveis"
                      className="w-5 bg-transparent border-b border-[#3a2819]/30 text-center font-ink-num font-bold text-[#1c1209] placeholder:text-[#75624e]/55 focus:outline-none"
                    />
                    <span>/</span>
                    <InkNumberInput
                      allowEmpty
                      min={0}
                      max={20}
                      fallbackValue={0}
                      placeholder="—"
                      value={hitDice.total > 0 ? hitDice.total : undefined}
                      onCommit={(tot) => {
                        const total = Math.max(0, Math.min(20, tot ?? 0));
                        onUpdate((p) => {
                          const hd = p.hitDice || { total: 0, used: 0, die: 8 };
                          return { ...p, hitDice: { ...hd, total, used: Math.min(hd.used, total) } };
                        });
                      }}
                      aria-label="Dados de vida totais"
                      className="w-5 bg-transparent border-b border-[#3a2819]/30 text-center font-ink-num font-bold text-[#4a3826] placeholder:text-[#75624e]/55 focus:outline-none"
                    />
                    <select
                      value={hasExplicitHitDice ? hitDice.die : ''}
                      onChange={(e) => {
                        if (!e.target.value) {
                          onUpdate((p) => ({ ...p, hitDice: undefined }));
                          return;
                        }
                        const die = Number(e.target.value) as 6 | 8 | 10 | 12;
                        onUpdate((p) => ({
                          ...p,
                          hitDice: { ...(p.hitDice || { total: 0, used: 0, die: 8 }), die },
                        }));
                      }}
                      aria-label="Tipo de dado de vida"
                      className="folio-select text-[11px] font-ink-num font-bold text-[#1f444f] pr-4 pl-1 cursor-pointer"
                    >
                      <option value="">—</option>
                      <option value={6}>d6</option>
                      <option value={8}>d8</option>
                      <option value={10}>d10</option>
                      <option value={12}>d12</option>
                    </select>
                  </div>
                </div>

                {/* Dados de Vida secundários (Multiclasse com dados diferentes) */}
                {sheet.hitDicePools && sheet.hitDicePools.length > 1 && (
                  <div className="flex flex-wrap items-center justify-end gap-2 text-[10.5px] font-ink-num text-[#5c462e]">
                    {sheet.hitDicePools.slice(1).map((pool, poolIdx) => {
                      const avail = Math.max(0, pool.total - pool.used);
                      return (
                        <button
                          key={`${pool.die}-${poolIdx}`}
                          type="button"
                          onClick={() =>
                            onUpdate((p) => ({
                              ...p,
                              hitDicePools: (p.hitDicePools || []).map((entry, idx) =>
                                idx === poolIdx + 1
                                  ? {
                                      ...entry,
                                      used: entry.used >= entry.total ? 0 : entry.used + 1,
                                    }
                                  : entry
                              ),
                            }))
                          }
                          className="border border-[var(--ink-border-soft)] bg-[#f6ecd4]/55 px-1.5 py-[0.5px] text-[#1f444f] hover:border-[var(--ink-accent)] cursor-pointer transition-colors"
                          title={`Multiclasse: ${avail}/${pool.total} d${pool.die} disponíveis (clique para gastar/restaurar)`}
                        >
                          +{avail}/{pool.total} d{pool.die}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Alerta de Concentração ao sofrer dano */}
                <AnimatePresence>
                  {concentrationPrompt && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="flex items-center justify-between gap-2 border border-[#452466]/45 bg-[#452466]/10 px-2 py-1 text-[10.5px] font-serif">
                        <span className="text-[#452466] font-semibold truncate">
                          Concentração ({concentrationPrompt.spellName}) · CD{' '}
                          <strong className="font-ink-num">{concentrationPrompt.dc}</strong>
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onRollSavingThrow?.('CON');
                              setConcentrationPrompt(null);
                            }}
                            className="border border-[#452466] bg-[#452466] px-1.5 py-0.5 text-[10px] font-bold text-[#f6ecd4] hover:opacity-90 cursor-pointer"
                          >
                            Testar CON
                          </button>
                          <button
                            type="button"
                            onClick={() => setConcentrationPrompt(null)}
                            className="text-[#5c462e] hover:text-[#181009] cursor-pointer px-0.5"
                            aria-label="Dispensar aviso de concentração"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Testes Contra a Morte (destaque dramático quando chega a 0 PV) */}
                <AnimatePresence initial={false}>
                  {showDeathSaves && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div
                        className={`flex items-center justify-between gap-2 border-t pt-1 px-1 text-[10.5px] font-serif ${
                          isCriticalHp
                            ? 'border-[#8e1010]/60 bg-[#7a1818]/[0.08]'
                            : 'border-[#7a1818]/30'
                        }`}
                      >
                        <div className="flex items-center gap-1 text-[#214b57]">
                          <span className="italic font-semibold">Sucessos</span>
                          {[0, 1, 2].map((idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleSetDeathSave('successes', idx)}
                              aria-label={`Marcar sucesso contra a morte ${idx + 1}`}
                              className={`h-2.5 w-2.5 rounded-full border border-[#214b57] cursor-pointer transition-all duration-150 hover:scale-115 active:scale-90 ${
                                idx < deathSaves.successes ? 'bg-[#214b57]' : 'bg-transparent'
                              }`}
                            />
                          ))}
                        </div>
                        <div className="flex items-center gap-1 text-[#7a1818]">
                          <span className="italic font-semibold">Falhas</span>
                          {[0, 1, 2].map((idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleSetDeathSave('failures', idx)}
                              aria-label={`Marcar falha contra a morte ${idx + 1}`}
                              className={`h-2.5 w-2.5 rounded-full border border-[#7a1818] cursor-pointer transition-all duration-150 hover:scale-115 active:scale-90 ${
                                idx < deathSaves.failures ? 'bg-[#7a1818]' : 'bg-transparent'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Regras 2024: Inspiração Heroica & Nível de Exaustão (-2 × nível nos d20) */}
                <div className="flex items-center justify-between gap-2 border-t border-[#3a2819]/25 pt-1 text-[10.5px] font-serif">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate((p) => ({ ...p, heroicInspiration: !p.heroicInspiration }))
                    }
                    className={`flex items-center gap-1.5 cursor-pointer transition-colors ${
                      sheet.heroicInspiration
                        ? 'font-bold text-[#8c5e14] animate-gold-shimmer'
                        : 'italic text-[#6e5843] hover:text-[#1c1209]'
                    }`}
                    title="Inspiração Heroica (2024): gaste para jogar novamente qualquer dado."
                  >
                    <motion.span
                      animate={sheet.heroicInspiration ? { rotate: [45, 225, 45] } : { rotate: 45 }}
                      transition={{ duration: 0.4 }}
                      className={`inline-block h-2.5 w-2.5 border ${
                        sheet.heroicInspiration
                          ? 'border-[#8c5e14] bg-[#c29b59]'
                          : 'border-[#5c462e] bg-transparent'
                      }`}
                    />
                    <span>Inspiração</span>
                  </button>

                  <div
                    className="flex items-center gap-1"
                    title="Exaustão 2024: cada nível reduz Testes de D20 em -2 e Deslocamento em -1,5 m."
                  >
                    <span className="italic text-[#5c462e]">Exaustão:</span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdate((p) => ({
                          ...p,
                          exhaustionLevel: Math.max(0, (p.exhaustionLevel || 0) - 1),
                        }))
                      }
                      aria-label="Reduzir exaustão"
                      className="px-1 text-[#5c462e] hover:text-[#1c1209] cursor-pointer"
                    >
                      −
                    </button>
                    <span
                      className={`font-ink-num font-bold ${
                        (sheet.exhaustionLevel || 0) > 0 ? 'text-[#7a1818]' : 'text-[#1c1209]'
                      }`}
                    >
                      {sheet.exhaustionLevel || 0}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdate((p) => ({
                          ...p,
                          exhaustionLevel: Math.min(6, (p.exhaustionLevel || 0) + 1),
                        }))
                      }
                      aria-label="Aumentar exaustão"
                      className="px-1 text-[#5c462e] hover:text-[#7a1818] cursor-pointer"
                    >
                      +
                    </button>
                    {exhPenalty < 0 && (
                      <motion.span
                        key={exhPenalty}
                        initial={{ scale: 1.25 }}
                        animate={{ scale: 1 }}
                        className="font-ink-num text-[10px] font-bold text-[#7a1818]"
                      >
                        ({exhPenalty})
                      </motion.span>
                    )}
                  </div>
                </div>

                {/* Descanso Curto & Longo discretos integrados à Vitalidade */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#3a2819]/20 pt-1 text-[10.5px] font-serif">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleShortRest(false)}
                      className="inline-flex items-center gap-1 italic font-semibold text-[#6e460d] hover:text-[var(--ink-accent)] hover:underline cursor-pointer transition-colors"
                      title="Descanso Curto: recupera recursos e espaços de recarga curta"
                    >
                      <Sun className="h-3 w-3" />
                      <span>Desc. Curto</span>
                    </button>
                    {availableHitDice > 0 && (
                      <button
                        type="button"
                        onClick={() => handleShortRest(true)}
                        className="italic text-[#214b57] hover:underline cursor-pointer"
                        title={`Gasta 1 Dado de Vida (1d${hitDice.die}+CON) no Descanso Curto`}
                      >
                        (+1d{hitDice.die})
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleLongRest}
                    className="inline-flex items-center gap-1 italic font-semibold text-[#452466] hover:text-[var(--ink-accent)] hover:underline cursor-pointer transition-colors"
                    title="Descanso Longo: restaura PV ao máximo, espaços, metade dos Dados de Vida e −1 Exaustão"
                  >
                    <Moon className="h-3 w-3" />
                    <span>Desc. Longo</span>
                  </button>
                </div>
              </div>
            </section>

            {/* 2. CLASSE DE ARMADURA (C.A.), INICIATIVA, DESLOCAMENTO & PERCEPÇÃO PASSIVA */}
            <section
              style={{
                backgroundColor: 'var(--balloon-bg)',
                animationDelay: '45ms',
              }}
              className="relative px-4 py-2 transition-colors duration-200 animate-balloon-enter"
            >
              <RightPageBaroqueFrame cornerSize={22} insetPx={3} />

              <div className="relative z-10 space-y-1.5">
                <div className="text-center border-b border-[#3a2819]/35 pb-0.5">
                  <h3 className="font-calligraphy text-[20px] leading-tight tracking-wide text-[var(--ink-accent)]">
                    Classe de Armadura
                    {acInfo.isOverridden && (
                      <span className="ml-1.5 font-serif text-[10px] italic text-[#7a1818]" title="Valor ajustado manualmente">
                        (ajuste)
                      </span>
                    )}
                  </h3>
                </div>

                <div className="grid grid-cols-3 items-baseline text-center pt-0.5">
                  <label className="flex items-center justify-start gap-1 font-serif italic text-xs text-[#5c462e]">
                    <span>Base</span>
                    <InkNumberInput
                      allowEmpty
                      min={0}
                      fallbackValue={0}
                      placeholder="—"
                      value={sheet.acBase > 0 ? sheet.acBase : undefined}
                      onCommit={(val) => onUpdate((p) => ({ ...p, acBase: val ?? 0 }))}
                      aria-label="C.A. Base"
                      className="w-8 bg-transparent border-b border-transparent hover:border-[#3a2819]/60 focus:border-[#7a1818] text-center font-ink-num text-xs font-bold text-[#1c1209] placeholder:text-[#75624e]/55 focus:outline-none"
                      title="C.A. Base (ex: Armadura)"
                    />
                  </label>

                  <span
                    className={`font-ink-num font-bold text-[30px] leading-none ${
                      acInfo.total > 0 || acInfo.isOverridden ? 'text-[#1c1209]' : 'text-[#75624e]/55'
                    }`}
                  >
                    {acInfo.total > 0 || acInfo.isOverridden ? acInfo.total : '—'}
                  </span>

                  <label className="flex items-center justify-end gap-1 text-[11px] font-serif italic text-[#5c462e]" title="Ajuste manual (override) de C.A.">
                    <span>Ajuste:</span>
                    <InkNumberInput
                      allowEmpty
                      placeholder="—"
                      value={sheet.overrideAc}
                      onCommit={(val) => onUpdate((p) => ({ ...p, overrideAc: val }))}
                      aria-label="Ajuste manual de C.A."
                      className="w-8 bg-transparent border-b border-[#3a2819]/25 hover:border-[#7a1818]/60 focus:border-[#7a1818] text-center font-ink-num text-xs font-bold text-[#7a1818] focus:outline-none"
                    />
                  </label>
                </div>

                {/* Fórmula Automática de C.A. & Escudo (SRD 5.2) */}
                <div className="flex items-center justify-between gap-2 text-[10.5px] font-serif border-t border-[#3a2819]/20 pt-1">
                  <select
                    aria-label="Fórmula de Classe de Armadura"
                    value={sheet.acFormula || 'custom'}
                    onChange={(e) => {
                      const nextFormula = e.target.value as AcFormulaType;
                      onUpdate((p) => {
                        const shieldAllowed = nextFormula !== 'monk' ? p.shieldEquipped : false;
                        return {
                          ...p,
                          acFormula: nextFormula,
                          shieldEquipped: shieldAllowed,
                          acBase:
                            nextFormula === 'custom'
                              ? p.acBase
                              : calcAutoBaseAC(p.abilities, nextFormula, {
                                  shieldEquipped: shieldAllowed,
                                  armorBaseAc: equippedArmorBaseAc,
                                }),
                        };
                      });
                    }}
                    className="folio-select min-w-0 flex-1 text-[11px] font-serif italic text-[#3b2816] py-0.5 pl-1.5 cursor-pointer"
                  >
                    <option value="custom">C.A. Manual</option>
                    <option value="unarmored">Sem Armadura (10+DES)</option>
                    <option value="light">Armadura Leve (+DES)</option>
                    <option value="medium">Armadura Média (+DES máx 2)</option>
                    <option value="heavy">Armadura Pesada</option>
                    <option value="barbarian">Bárbaro (10+DES+CON)</option>
                    <option value="monk">Monge (10+DES+SAB)</option>
                    <option value="draconic">Dracônica (10+DES+CAR)</option>
                  </select>
                  <WaxSealToggle
                    disabled={sheet.acFormula === 'monk'}
                    checked={sheet.acFormula !== 'monk' && Boolean(sheet.shieldEquipped)}
                    label="Escudo (+2)"
                    title={
                      sheet.acFormula === 'monk'
                        ? 'Monge 2024 não usa Escudo com Defesa sem Armadura'
                        : 'Somar +2 de Escudo à C.A.'
                    }
                    onChange={(shieldEquipped) => {
                      onUpdate((p) => {
                        const f = p.acFormula || 'custom';
                        return {
                          ...p,
                          shieldEquipped,
                          acBase:
                            f === 'custom'
                              ? Math.max(0, p.acBase + (shieldEquipped ? 2 : -2))
                              : calcAutoBaseAC(p.abilities, f, {
                                  shieldEquipped,
                                  armorBaseAc: equippedArmorBaseAc,
                                }),
                        };
                      });
                    }}
                  />
                </div>

                {/* Bônus extras marcáveis integrados diretamente no pergaminho */}
                {sheet.acBonuses.length > 0 && (
                  <div className="space-y-0.5 pt-0.5 max-h-[54px] overflow-y-auto antique-scrollbar">
                    {sheet.acBonuses.map((bonus) => (
                      <div
                        key={bonus.id}
                        className="group/bonus flex items-center justify-between text-xs border-b border-[#3a2819]/20 py-0.5"
                      >
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={bonus.active}
                            onChange={() => handleToggleAcBonus(bonus.id)}
                            className="accent-[#241a11] cursor-pointer"
                          />
                          <span className={bonus.active ? 'font-serif text-[#1e160f]' : 'font-serif line-through text-[#7d6a54]'}>
                            {bonus.name} ({bonus.value >= 0 ? `+${bonus.value}` : bonus.value})
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() => handleRemoveAcBonus(bonus.id)}
                          className="text-[#7a1818] opacity-60 group-hover/bonus:opacity-100 hover:scale-110 transition-all cursor-pointer"
                          title="Remover bônus"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-1.5 text-xs">
                  <input
                    type="text"
                    placeholder="+ Bônus (ex: Escudo)"
                    value={newBonusName}
                    onChange={(e) => setNewBonusName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddAcBonus();
                    }}
                    className="flex-1 min-w-0 bg-transparent border-b border-[#3a2819]/25 hover:border-[#3a2819]/60 focus:border-[#7a1818] font-serif italic text-[11.5px] text-[#1c1209] placeholder:text-[#75624e]/75 focus:outline-none"
                  />
                  <InkNumberInput
                    allowEmpty
                    min={-10}
                    max={20}
                    placeholder="—"
                    value={newBonusValue}
                    onCommit={(val) => setNewBonusValue(val)}
                    aria-label="Valor do bônus de C.A."
                    className="w-7 bg-transparent border-b border-[#3a2819]/25 hover:border-[#3a2819]/60 text-center font-ink-num text-xs font-bold text-[#1c1209] placeholder:text-[#75624e]/55 focus:outline-none focus:border-[#7a1818]"
                  />
                  <button
                    type="button"
                    onClick={handleAddAcBonus}
                    className="flex items-center gap-0.5 font-serif italic font-bold text-[11.5px] text-[#1f444f] hover:underline active:translate-y-[0.5px] cursor-pointer"
                    title="Adicionar bônus de C.A."
                  >
                    <Plus className="h-3 w-3" /> Add
                  </button>
                </div>

                {/* Iniciativa, Deslocamento e Percepção Passiva */}
                <div className="grid grid-cols-3 gap-1 border-t border-[#3a2819]/25 pt-1 text-center text-[10.5px]">
                  <div className="flex flex-col items-center">
                    <span className="font-serif italic text-[#5c462e]">Iniciativa</span>
                    {editingInitiative ? (
                      <InkNumberInput
                        allowEmpty
                        autoFocus
                        placeholder={formatModifier(initInfo.total)}
                        value={sheet.initiativeOverride}
                        onCommit={(val) => onUpdate((p) => ({ ...p, initiativeOverride: val }))}
                        onBlurComplete={() => setEditingInitiative(false)}
                        onCancel={() => setEditingInitiative(false)}
                        aria-label="Sobrescrever iniciativa"
                        className="w-10 bg-transparent border-b border-[#7a1818] text-center font-ink-num text-xs font-bold text-[#7a1818] focus:outline-none"
                      />
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onRollInitiative?.()}
                          className={`font-ink-num text-xs font-bold hover:text-[#7a1818] cursor-pointer ${
                            hasInitiativeData ? 'text-[#1c1209]' : 'text-[#75624e]/65'
                          }`}
                          title="Rolar Iniciativa (1d20)"
                        >
                          {hasInitiativeData ? `${formatModifier(initInfo.total)}${initInfo.isOverridden ? '*' : ''}` : '—'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingInitiative(true)}
                          className="font-serif italic text-[9px] text-[#6e5843] hover:text-[#7a1818] cursor-pointer"
                          title="Ajustar iniciativa manualmente"
                        >
                          (adj)
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-center">
                    <span className="font-serif italic text-[#5c462e]">
                      Desloc.{speedInfo.isModified ? '*' : ''}
                    </span>
                    <div className="flex items-center justify-center gap-0.5 whitespace-nowrap">
                      <input
                        type="text"
                        value={sheet.speed || ''}
                        onChange={(e) => onUpdate((p) => ({ ...p, speed: e.target.value }))}
                        placeholder="—"
                        aria-label="Deslocamento"
                        title={
                          speedInfo.isModified
                            ? `Efetivo: ${speedInfo.label}${speedInfo.bonusMeters > 0 ? ` (+${speedInfo.bonusMeters} m classe)` : ''}${speedInfo.reducedBy > 0 ? ` (−${speedInfo.reducedBy} m Exaustão/Carga)` : ''}`
                            : 'Deslocamento base'
                        }
                        className={`${
                          speedInfo.isModified ? 'w-9' : 'w-12'
                        } bg-transparent border-b border-transparent hover:border-[#3a2819]/40 focus:border-[var(--ink-accent)] text-center font-ink-num text-xs font-bold text-[#1c1209] placeholder:text-[#75624e]/75 focus:outline-none`}
                      />
                      {speedInfo.isModified && (
                        <span
                          className={`font-ink-num text-[10px] font-bold whitespace-nowrap ${
                            speedInfo.reducedBy > speedInfo.bonusMeters ? 'text-[#7a1818]' : 'text-[#1c5937]'
                          }`}
                        >
                          →{speedInfo.label}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-center" title="10 + Percepção">
                    <span className="font-serif italic text-[#5c462e]">Perc. Pass.</span>
                    <span
                      className={`font-ink-num text-xs font-bold ${
                        passivePerc.total > 0 || passivePerc.isOverridden ? 'text-[#1c1209]' : 'text-[#75624e]/65'
                      }`}
                    >
                      {passivePerc.total > 0 || passivePerc.isOverridden ? passivePerc.total : '—'}
                    </span>
                  </div>
                </div>

                {/* Descanso Curto & Longo discretos integrados à Vitalidade */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#3a2819]/20 pt-1 text-[10.5px] font-serif">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleShortRest(false)}
                      className="inline-flex items-center gap-1 italic font-semibold text-[#6e460d] hover:text-[var(--ink-accent)] hover:underline cursor-pointer transition-colors"
                      title="Descanso Curto: recupera recursos e espaços de recarga curta"
                    >
                      <Sun className="h-3 w-3" />
                      <span>Desc. Curto</span>
                    </button>
                    {availableHitDice > 0 && (
                      <button
                        type="button"
                        onClick={() => handleShortRest(true)}
                        className="italic text-[#214b57] hover:underline cursor-pointer"
                        title={`Gasta 1 Dado de Vida (1d${hitDice.die}+CON) no Descanso Curto`}
                      >
                        (+1d{hitDice.die})
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleLongRest}
                    className="inline-flex items-center gap-1 italic font-semibold text-[#452466] hover:text-[var(--ink-accent)] hover:underline cursor-pointer transition-colors"
                    title="Descanso Longo: restaura PV ao máximo, espaços, metade dos Dados de Vida e −1 Exaustão"
                  >
                    <Moon className="h-3 w-3" />
                    <span>Desc. Longo</span>
                  </button>
                </div>
              </div>
            </section>

            {/* 3. SALVAGUARDAS & CONDIÇÕES */}
            <section
              style={{
                backgroundColor: 'var(--balloon-bg)',
                animationDelay: '90ms',
              }}
              className="relative px-4 py-2 transition-colors duration-200 animate-balloon-enter"
            >
              <RightPageBaroqueFrame cornerSize={20} insetPx={3} />

              <div className="relative z-10 space-y-1">
                <div className="flex items-center justify-center gap-2 border-b border-[#3a2819]/30 pb-0.5">
                  <h3 className="font-calligraphy text-[16.5px] leading-none tracking-wide text-[var(--ink-accent)]">
                    Salvaguardas
                  </h3>
                  {hasDisadvantageCondition && (
                    <span className="font-serif italic text-[9.5px] font-bold text-[#8b1414] animate-pulse">
                      (Desv. d20)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-x-2.5 gap-y-1 pt-0.5">
                  {ABILITIES_LIST.map(({ key, fullName }) => {
                    const ability = sheet.abilities[key];
                    const entry = sheet.savingThrows?.[key];
                    const { total, proficient, isOverridden } = calcSavingThrowTotal(
                      ability,
                      entry,
                      profBonus,
                      d20Opts
                    );
                    const hasSaveData =
                      (ability?.value ?? 0) > 0 ||
                      ability?.overrideModifier !== undefined ||
                      proficient ||
                      isOverridden ||
                      exhPenalty !== 0;
                    return (
                      <div key={key} className="flex items-center justify-between gap-1 text-xs">
                        <button
                          type="button"
                          onClick={() => handleToggleSavingThrow(key)}
                          className="shrink-0 inline-flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
                          title={`Alternar proficiência em salvaguarda de ${fullName}`}
                          aria-label={`Salvaguarda ${fullName} proficiente`}
                        >
                          <CameoRingIcon state={proficient ? 'proficient' : 'none'} size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRollSavingThrow?.(key)}
                          className="flex-1 flex items-baseline justify-between border-b border-[var(--ink-border-soft)] pb-[1px] font-ink-num text-[11px] hover:text-[var(--ink-accent)] cursor-pointer transition-colors"
                          title={`Rolar Salvaguarda de ${fullName} (1d20 ${formatModifier(total)})`}
                        >
                          <span className="font-semibold">{key}</span>
                          <span className={`font-bold ${hasSaveData ? '' : 'text-[#75624e]/65'}`}>
                            {hasSaveData ? formatModifier(total) : '—'}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Condições Rápidas em grade 3x2 simétrica */}
                <div className="grid grid-cols-3 gap-1.5 border-t border-[var(--ink-border-soft)]/50 pt-1.5">
                  {COMBAT_CONDITIONS.map((cond) => {
                    const active = activeConditions.includes(cond.id);
                    return (
                      <button
                        key={cond.id}
                        type="button"
                        onClick={() => handleToggleCondition(cond.id)}
                        title={cond.effectHint}
                        className={`w-full py-[1.5px] text-center font-serif italic text-[10px] border transition-colors cursor-pointer ${
                          active
                            ? 'border-[var(--ink-accent)] bg-[var(--ink-accent)] text-[#f6ecd4] font-bold'
                            : 'border-[var(--ink-border-soft)]/60 bg-transparent text-[#5c462e] hover:border-[var(--ink-accent)]'
                        }`}
                      >
                        {cond.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
        </div>

        {/* Coluna Direita da Página Esquerda: ATRIBUTOS EM CARTUCHOS DOURADOS SIMÉTRICOS (3x2 no mobile, coluna no desktop) */}
        <div className="h-full min-h-0 flex flex-col items-center justify-between py-1 overflow-hidden">
          <h2 className="shrink-0 font-calligraphy text-[22px] xl:text-[26px] font-semibold tracking-wide text-[var(--ink-accent)] leading-none mb-2 text-center transition-colors duration-200">
            Atributos
          </h2>

          <div className="flex-1 min-h-0 w-full grid grid-cols-3 sm:flex sm:flex-col sm:items-center sm:justify-between gap-2 sm:gap-1.5">
            {ABILITIES_LIST.map(({ key, fullName }) => {
              const ability = sheet.abilities[key];
              const score = ability?.value ?? 0;
              const modifier = calcAbilityModifier(score, ability?.overrideModifier);
              const isOverridden = ability?.overrideModifier !== undefined;

              return (
                <div
                  key={key}
                  className="relative w-full h-[70px] sm:h-auto sm:flex-1 min-h-0 sm:max-h-[88px] flex flex-col items-center justify-center px-1.5 sm:px-2 py-0.5 select-none transition-transform duration-150 hover:-translate-y-[1.5px] active:translate-y-[0.5px]"
                  style={{
                    backgroundImage: 'url(./textures/attribute-cartouche.webp)',
                    backgroundSize: '100% 100%',
                    backgroundPosition: 'center',
                  }}
                  title={`${fullName}: Valor ${score} (${formatModifier(modifier)})`}
                >
                  {/* Sigla manuscrita em tinta preta suavizada — clique para rolar atributo */}
                  <button
                    type="button"
                    onClick={() => onRollAbility?.(key)}
                    className="font-ink-num font-bold text-[18px] xl:text-[21px] tracking-[0.07em] text-[#1c130a] hover:text-[var(--ink-accent)] leading-none cursor-pointer transition-colors"
                    title={`Rolar ${fullName} (1d20 ${formatModifier(modifier)})`}
                  >
                    {key}
                  </button>

                  {/* Valor e Modificador integrados diretamente abaixo da sigla em tinta */}
                  <div className="mt-0.5 flex items-center justify-center gap-0.5 font-ink-num leading-none text-[#2c1e11]">
                    {editingAbilityKey === key ? (
                      <InkNumberInput
                        allowEmpty
                        autoFocus
                        placeholder={formatModifier(modifier)}
                        value={ability?.overrideModifier}
                        onCommit={(val) =>
                          onUpdate((p) => {
                            const nextAbilities = {
                              ...p.abilities,
                              [key]: { ...p.abilities[key], overrideModifier: val },
                            };
                            const formula = p.acFormula || 'custom';
                            return {
                              ...p,
                              abilities: nextAbilities,
                              acBase:
                                formula === 'custom'
                                  ? p.acBase
                                  : calcAutoBaseAC(nextAbilities, formula, {
                                      shieldEquipped: p.shieldEquipped,
                                      armorBaseAc: equippedArmorBaseAc,
                                    }),
                            };
                          })
                        }
                        onBlurComplete={() => setEditingAbilityKey(null)}
                        onCancel={() => setEditingAbilityKey(null)}
                        aria-label={`Sobrescrever modificador de ${fullName}`}
                        className="w-8 bg-transparent border-b border-[#7a1818] text-center font-ink-num text-[12px] font-bold text-[#7a1818] focus:outline-none"
                        title="Ajuste manual de modificador (apague para automático)"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditingAbilityKey(key)}
                        className={`text-[13.5px] font-bold cursor-pointer hover:text-[#7a1818] transition-colors ${
                          isOverridden
                            ? 'text-[#7a1818] underline decoration-[#7a1818]/45'
                            : score === 0
                              ? 'text-[#75624e]/65'
                              : ''
                        }`}
                        title="Clique para ajuste manual (override) de modificador"
                      >
                        {score > 0 || isOverridden ? `${formatModifier(modifier)}${isOverridden ? '*' : ''}` : '—'}
                      </button>
                    )}

                    <span className="text-[11px] text-[#5c462e] inline-flex items-center">
                      (
                      <InkNumberInput
                        allowEmpty
                        min={0}
                        max={30}
                        fallbackValue={0}
                        placeholder="—"
                        value={score > 0 ? score : undefined}
                        onCommit={(val) => handleAbilityChange(key, Math.max(0, Math.min(30, val ?? 0)))}
                        aria-label={`Valor base de ${fullName}`}
                        className="w-5 bg-transparent border-b border-transparent hover:border-[#3a2819]/60 focus:border-[#7a1818] text-center font-ink-num text-[11.5px] text-[#5c462e] placeholder:text-[#75624e]/55 focus:text-[#1c1209] focus:outline-none"
                        title={`Valor base de ${fullName} (clique para digitar)`}
                      />
                      )
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <GrimoireColophonControls actions={bookActions} className="relative z-10 shrink-0 pt-1.5 lg:ml-[46px]" />
    </div>
  );

  // =========================================================================
  // PÁGINA DIREITA — MOLDURA BARROCA + PERÍCIAS EM LINHAS DE TINTA E D20
  // =========================================================================
  const rightPage = page === 'left' ? null : (
    <div className="relative h-full w-full px-2 sm:px-6 lg:pl-7 lg:pr-5 py-2 sm:py-3 flex flex-col">
      {/* Caixa interna da moldura barroca */}
      <div className="relative flex-1 flex flex-col px-4 sm:px-7 pt-3 pb-5 min-h-0">
        <RightPageBaroqueFrame />

        {/* Título centralizado em caligrafia */}
        <div className="relative z-10 text-center mb-1.5 ink-multiply">
          <h2 className="font-calligraphy text-[26px] xl:text-[30px] font-semibold tracking-wide text-[var(--ink-accent)] leading-none transition-colors duration-200">
            Perícias
          </h2>
        </div>

        {/* Lista de todas as 18 Perícias com espaçamento limpo, anéis vazados, linhas contínuas e D20s */}
        <div className="relative z-10 flex-1 flex flex-col justify-between py-0.5 ink-multiply">
          {sheet.skills.map((skill, idx) => {
            const { total, isOverridden } = calcSkillTotal(skill, sheet.abilities, profBonus, d20Opts);
            const hasSkillData =
              (sheet.abilities[skill.ability]?.value ?? 0) > 0 ||
              sheet.abilities[skill.ability]?.overrideModifier !== undefined ||
              skill.proficiency !== 'none' ||
              (skill.extraBonus || 0) !== 0 ||
              isOverridden ||
              exhPenalty !== 0 ||
              Boolean(d20Opts.jackOfAllTrades && profBonus > 0);
            const isRolling = rollingSkillId === skill.id;
            const isJustCycled = justCycledSkillId === skill.id;
            const isRowEditing = editingSkillId === skill.id;
            const faceNum = D20_FACE_LABELS[idx % D20_FACE_LABELS.length];

            return (
              <div
                key={skill.id}
                className="group relative flex items-center justify-between gap-2.5 px-1 py-1 sm:py-0 transition-colors hover:bg-[#3a2819]/[0.05]"
              >
                {/* Anel Cameo Ornamental Vazado à Esquerda — Alterna treino direto */}
                <button
                  type="button"
                  onClick={() => handleCycleProficiency(skill.id)}
                  className="shrink-0 inline-flex items-center justify-center cursor-pointer hover:scale-105 active:scale-90 transition-transform duration-150"
                  title={`Alternar treino de ${skill.name} (${skill.proficiency === 'none' ? 'Nenhum' : skill.proficiency === 'proficient' ? 'Proficiente' : 'Especialista'})`}
                >
                  <span
                    className={`inline-flex transition-transform duration-200 ${
                      isJustCycled ? 'scale-115 -rotate-6' : 'scale-100 rotate-0'
                    }`}
                  >
                    <CameoRingIcon state={skill.proficiency} size={23} />
                  </span>
                </button>

                {/* Linha Sólida Horizontal de Tinta com Botão Semântico do Nome e Modificador Editável */}
                <div className="flex-1 flex items-baseline justify-between border-b-[1.2px] border-[var(--ink-border-soft)] pb-[1px] min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (!isRowEditing) handleTriggerSkillRoll(skill);
                    }}
                    className="flex-1 text-left flex items-baseline gap-1 min-w-0 cursor-pointer focus:outline-none"
                    title={`Rolar ${skill.name}: 1d20 ${formatModifier(total)}`}
                  >
                    <span className="font-serif text-[14px] xl:text-[14.5px] font-normal text-[#1b130c] group-hover:text-[var(--ink-accent)] truncate transition-colors leading-[1.18]">
                      {skill.name}
                    </span>
                    <span className="font-ink-num text-[10px] text-[#5e4a36] shrink-0">
                      ({skill.ability})
                    </span>
                  </button>

                  {isRowEditing ? (
                    <div className="flex items-center gap-1 text-[10px] font-serif">
                      <span className="italic text-[#5c462e]">+Bônus:</span>
                      <InkNumberInput
                        fallbackValue={0}
                        value={skill.extraBonus}
                        onCommit={(val) =>
                          onUpdate((p) => ({
                            ...p,
                            skills: p.skills.map((sk) => (sk.id === skill.id ? { ...sk, extraBonus: val ?? 0 } : sk)),
                          }))
                        }
                        aria-label={`Bônus extra de ${skill.name}`}
                        className="w-7 bg-transparent border-b border-[#3a2819] text-center font-ink-num text-[11px] font-bold focus:outline-none"
                      />
                      <span className="italic text-[#7a1818]">Total:</span>
                      <InkNumberInput
                        allowEmpty
                        placeholder="Auto"
                        value={skill.overrideTotal}
                        onCommit={(val) =>
                          onUpdate((p) => ({
                            ...p,
                            skills: p.skills.map((sk) =>
                              sk.id === skill.id ? { ...sk, overrideTotal: val } : sk
                            ),
                          }))
                        }
                        onCancel={() => setEditingSkillId(null)}
                        aria-label={`Total manual de ${skill.name}`}
                        className="w-8 bg-transparent border-b border-[#7a1818] text-center font-ink-num text-[11px] font-bold text-[#7a1818] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setEditingSkillId(null)}
                        className="ml-0.5 font-sans text-[10px] font-bold text-[#5c462e] hover:text-[#7a1818] cursor-pointer"
                        title="Concluir ajuste"
                      >
                        ✓
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditingSkillId(skill.id)}
                      className={`font-ink-num text-[13px] font-bold shrink-0 ml-2 cursor-pointer hover:text-[#7a1818] hover:underline ${
                        isOverridden
                          ? 'text-[#7a1818]'
                          : hasSkillData
                            ? 'text-[#1b130c]'
                            : 'text-[#75624e]/60'
                      }`}
                      title="Clique para ajustar bônus extra ou override desta perícia"
                    >
                      {hasSkillData ? `${formatModifier(total)}${isOverridden ? '*' : ''}` : '—'}
                    </button>
                  )}
                </div>

                {/* D20 Ilustrado à Direita */}
                <button
                  type="button"
                  onClick={() => handleTriggerSkillRoll(skill)}
                  className="shrink-0 cursor-pointer hover:scale-115 active:scale-90 transition-transform duration-150"
                  title={`Rolar ${skill.name} (1d20 ${formatModifier(total)})`}
                >
                  <HandDrawnD20Icon size={22} faceLabel={faceNum} isRolling={isRolling} />
                </button>
              </div>
            );
          })}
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
