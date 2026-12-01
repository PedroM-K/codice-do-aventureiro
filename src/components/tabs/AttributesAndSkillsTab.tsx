import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Trash2, Plus } from 'lucide-react';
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
} from '../../utils/dndRules';
import {
  BaroqueCorner,
  CameoRingIcon,
  HandDrawnD20Icon,
  RightPageBaroqueFrame,
} from '../common/GrimoireIcons';
import { InkNumberInput } from '../common/InkNumberInput';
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
}) => {
  const [customHpAmount, setCustomHpAmount] = useState<number>(5);
  const [newBonusName, setNewBonusName] = useState('');
  const [newBonusValue, setNewBonusValue] = useState(2);
  const [rollingSkillId, setRollingSkillId] = useState<string | null>(null);
  const [justCycledSkillId, setJustCycledSkillId] = useState<string | null>(null);
  const [editingSkillId, setEditingSkillId] = useState<string | null>(null);
  const [editingAbilityKey, setEditingAbilityKey] = useState<AbilityName | null>(null);
  const [editingInitiative, setEditingInitiative] = useState(false);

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
  const acInfo = calcACTotal(sheet.acBase, sheet.acBonuses, sheet.overrideAc);
  const initInfo = calcInitiativeTotal(sheet.abilities, sheet.initiativeOverride, d20Opts);
  const passivePerc = calcPassivePerception(
    sheet.skills,
    sheet.abilities,
    profBonus,
    sheet.passivePerceptionOverride,
    d20Opts
  );
  const speedInfo = calcEffectiveSpeed(sheet.speed, sheet.exhaustionLevel, hasHeavyStrPenalty);
  const hitDice = sheet.hitDice || { total: sheet.profile.level || 0, used: 0, die: 8 as const };
  const deathSaves = sheet.deathSaves || { successes: 0, failures: 0 };
  const showDeathSaves =
    (sheet.hpMax > 0 && sheet.hpCurrent === 0) ||
    deathSaves.successes > 0 ||
    deathSaves.failures > 0;

  const handleApplyDamage = (amount: number) => {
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
    onUpdate((prev) => ({
      ...prev,
      hpCurrent: applyHealingRule(prev.hpCurrent, prev.hpMax, amount),
    }));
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
    setNewBonusValue(2);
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

  const handleTriggerSkillRoll = (skill: SkillDefinition) => {
    setRollingSkillId(skill.id);
    setTimeout(() => setRollingSkillId(null), 450);
    onRollSkill(skill);
  };

  const hpPercent = Math.max(0, Math.min(100, Math.round((sheet.hpCurrent / (sheet.hpMax || 1)) * 100)));

  // =========================================================================
  // PÁGINA ESQUERDA — RESPIRO AUTÊNTICO + STATUS VITAIS EM TINTA + ATRIBUTOS
  // =========================================================================
  const leftPage = (
    <div className="relative h-full w-full px-3 sm:px-5 lg:pl-9 lg:pr-7 py-2 sm:py-3 flex flex-col justify-between bg-transparent">
      {/* Ornamento barroco EXCLUSIVAMENTE no canto inferior esquerdo (1:1 com a referência) */}
      <BaroqueCorner
        position="bottom-left"
        className="hidden lg:block absolute bottom-1.5 left-5 text-[#241a11]/90 ink-multiply"
        size={68}
      />

      <div className="relative z-10 h-full grid grid-cols-1 sm:grid-cols-12 gap-3 lg:gap-4 items-stretch">
        {/* Área Esquerda: Molduras Barrocas Centradas para Pontos de Vida & Classe de Armadura */}
        <div className="sm:col-span-7 flex flex-col justify-between pt-2 pb-1 px-1 sm:pl-4 sm:pr-2 ink-multiply">
          <div className="flex-1 flex flex-col justify-center gap-3 xl:gap-4 py-1">
            {/* 1. PONTOS DE VIDA (PV), VIDA TEMPORÁRIA, DADOS DE VIDA & CONTRA A MORTE */}
            <section className="relative px-5 py-3 bg-[#e8d5b3]/25">
              <RightPageBaroqueFrame cornerSize={26} insetPx={3} />

              <div className="relative z-10 space-y-2">
                <div className="text-center border-b border-[#3a2819]/35 pb-0.5">
                  <h3 className="font-calligraphy text-[20px] leading-tight tracking-wide text-[#5a1414]">
                    Pontos de Vida
                  </h3>
                </div>

                <div className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1">
                  <div className="flex items-baseline gap-1">
                    <InkNumberInput
                      min={0}
                      fallbackValue={0}
                      value={sheet.hpCurrent}
                      onCommit={(val) => onUpdate((p) => ({ ...p, hpCurrent: Math.max(0, val ?? 0) }))}
                      aria-label="PV Atual"
                      className="w-12 bg-transparent border-b border-transparent hover:border-[#2b1f14]/45 focus:border-[#7a1818] text-center font-ink-num font-bold text-[28px] leading-none text-[#1c1209] focus:outline-none"
                      title="PV Atual (clique para editar)"
                    />
                    <span className="font-serif text-lg text-[#5c462e]">/</span>
                    <InkNumberInput
                      min={0}
                      fallbackValue={0}
                      value={sheet.hpMax}
                      onCommit={(val) => onUpdate((p) => ({ ...p, hpMax: Math.max(0, val ?? 0) }))}
                      aria-label="PV Máximo"
                      className="w-11 bg-transparent border-b border-transparent hover:border-[#2b1f14]/45 focus:border-[#7a1818] text-center font-ink-num font-semibold text-xl text-[#4a3826] focus:outline-none"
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
                    className="h-full bg-[#7a1818]/80 transition-[width] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]"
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
                      onClick={() => handleApplyDamage(customHpAmount)}
                      className="cursor-pointer italic font-bold text-[#6e1717] border-b border-[#6e1717]/40 hover:border-[#6e1717] active:translate-y-[1px] transition-transform duration-100"
                    >
                      Dano
                    </button>
                    <InkNumberInput
                      min={1}
                      fallbackValue={5}
                      value={customHpAmount}
                      onCommit={(val) => setCustomHpAmount(Math.max(1, val ?? 5))}
                      aria-label="Quantidade de dano ou cura"
                      className="w-8 bg-transparent border-b border-[#3a2819]/50 text-center font-ink-num text-[12px] font-bold text-[#1c1209] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyHeal(customHpAmount)}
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
                      min={0}
                      max={20}
                      fallbackValue={0}
                      value={Math.max(0, hitDice.total - hitDice.used)}
                      onCommit={(avail) => {
                        const a = Math.max(0, Math.min(hitDice.total || 20, avail ?? 0));
                        onUpdate((p) => {
                          const hd = p.hitDice || { total: p.profile.level || 0, used: 0, die: 8 };
                          const total = Math.max(hd.total, a);
                          return { ...p, hitDice: { ...hd, total, used: Math.max(0, total - a) } };
                        });
                      }}
                      aria-label="Dados de vida disponíveis"
                      className="w-5 bg-transparent border-b border-[#3a2819]/30 text-center font-ink-num font-bold text-[#1c1209] focus:outline-none"
                    />
                    <span>/</span>
                    <InkNumberInput
                      min={0}
                      max={20}
                      fallbackValue={0}
                      value={hitDice.total}
                      onCommit={(tot) => {
                        const total = Math.max(0, Math.min(20, tot ?? 0));
                        onUpdate((p) => {
                          const hd = p.hitDice || { total: 0, used: 0, die: 8 };
                          return { ...p, hitDice: { ...hd, total, used: Math.min(hd.used, total) } };
                        });
                      }}
                      aria-label="Dados de vida totais"
                      className="w-5 bg-transparent border-b border-[#3a2819]/30 text-center font-ink-num font-bold text-[#4a3826] focus:outline-none"
                    />
                    <select
                      value={hitDice.die}
                      onChange={(e) => {
                        const die = Number(e.target.value) as 6 | 8 | 10 | 12;
                        onUpdate((p) => ({
                          ...p,
                          hitDice: { ...(p.hitDice || { total: 0, used: 0, die: 8 }), die },
                        }));
                      }}
                      aria-label="Tipo de dado de vida"
                      className="bg-transparent font-ink-num font-bold text-[#1f444f] focus:outline-none cursor-pointer"
                    >
                      <option value={6}>d6</option>
                      <option value={8}>d8</option>
                      <option value={10}>d10</option>
                      <option value={12}>d12</option>
                    </select>
                  </div>
                </div>

                {/* Testes Contra a Morte (exibido suavemente quando cai a 0 PV) */}
                <AnimatePresence initial={false}>
                  {showDeathSaves && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="flex items-center justify-between gap-2 border-t border-[#7a1818]/30 pt-1 text-[10.5px] font-serif">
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
                    className={`flex items-center gap-1 cursor-pointer transition-colors ${
                      sheet.heroicInspiration
                        ? 'font-bold text-[#8c5e14]'
                        : 'italic text-[#6e5843] hover:text-[#1c1209]'
                    }`}
                    title="Inspiração Heroica (2024): gaste para jogar novamente qualquer dado."
                  >
                    <span
                      className={`inline-block h-2.5 w-2.5 rotate-45 border ${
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
                      <span className="font-ink-num text-[10px] font-bold text-[#7a1818]">
                        ({exhPenalty})
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* 2. CLASSE DE ARMADURA (C.A.), INICIATIVA, DESLOCAMENTO & PERCEPÇÃO PASSIVA */}
            <section className="relative px-5 py-3 bg-[#e8d5b3]/25">
              <RightPageBaroqueFrame cornerSize={26} insetPx={3} />

              <div className="relative z-10 space-y-1.5">
                <div className="text-center border-b border-[#3a2819]/35 pb-0.5">
                  <h3 className="font-calligraphy text-[20px] leading-tight tracking-wide text-[#1f444f]">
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
                      min={0}
                      fallbackValue={0}
                      value={sheet.acBase}
                      onCommit={(val) => onUpdate((p) => ({ ...p, acBase: val ?? 0 }))}
                      aria-label="C.A. Base"
                      className="w-8 bg-transparent border-b border-transparent hover:border-[#3a2819]/60 focus:border-[#7a1818] text-center font-ink-num text-xs font-bold text-[#1c1209] focus:outline-none"
                      title="C.A. Base (ex: Armadura)"
                    />
                  </label>

                  <span className="font-ink-num font-bold text-[30px] leading-none text-[#1c1209]">
                    {acInfo.total}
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

                {/* Fórmula Automática de C.A. & Escudo (5.5e) */}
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
                    className="min-w-0 flex-1 bg-transparent border-b border-[#3a2819]/25 font-serif italic text-[#3b2816] focus:outline-none cursor-pointer"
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
                  <label
                    className={`inline-flex items-center gap-1 shrink-0 font-semibold ${
                      sheet.acFormula === 'monk'
                        ? 'opacity-45 cursor-not-allowed text-[#5c462e]'
                        : 'cursor-pointer text-[#1f444f]'
                    }`}
                    title={
                      sheet.acFormula === 'monk'
                        ? 'Monge 2024 não usa Escudo com Defesa sem Armadura'
                        : 'Somar +2 de Escudo à C.A.'
                    }
                  >
                    <input
                      type="checkbox"
                      disabled={sheet.acFormula === 'monk'}
                      checked={sheet.acFormula !== 'monk' && Boolean(sheet.shieldEquipped)}
                      onChange={(e) => {
                        const shieldEquipped = e.target.checked;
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
                      className="accent-[#1f444f]"
                    />
                    <span>Escudo (+2)</span>
                  </label>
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
                    min={-10}
                    max={20}
                    fallbackValue={2}
                    value={newBonusValue}
                    onCommit={(val) => setNewBonusValue(val ?? 0)}
                    aria-label="Valor do bônus de C.A."
                    className="w-7 bg-transparent border-b border-[#3a2819]/25 hover:border-[#3a2819]/60 text-center font-ink-num text-xs font-bold text-[#1c1209] focus:outline-none focus:border-[#7a1818]"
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
                          className="font-ink-num text-xs font-bold text-[#1c1209] hover:text-[#7a1818] cursor-pointer"
                          title="Rolar Iniciativa (1d20)"
                        >
                          {formatModifier(initInfo.total)}{initInfo.isOverridden ? '*' : ''}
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
                      Desloc.{speedInfo.reducedBy > 0 ? '*' : ''}
                    </span>
                    <div className="flex items-center justify-center gap-0.5 whitespace-nowrap">
                      <input
                        type="text"
                        value={sheet.speed || ''}
                        onChange={(e) => onUpdate((p) => ({ ...p, speed: e.target.value }))}
                        placeholder="9 m"
                        aria-label="Deslocamento"
                        title={
                          speedInfo.reducedBy > 0
                            ? `Efetivo: ${speedInfo.label} (−${speedInfo.reducedBy} m por Exaustão/Carga)`
                            : 'Deslocamento base'
                        }
                        className={`${
                          speedInfo.reducedBy > 0 ? 'w-9' : 'w-12'
                        } bg-transparent border-b border-transparent hover:border-[#3a2819]/40 focus:border-[#7a1818] text-center font-ink-num text-xs font-bold text-[#1c1209] placeholder:text-[#75624e]/75 focus:outline-none`}
                      />
                      {speedInfo.reducedBy > 0 && (
                        <span className="font-ink-num text-[10px] font-bold text-[#7a1818] whitespace-nowrap">
                          →{speedInfo.label}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-center" title="10 + Percepção">
                    <span className="font-serif italic text-[#5c462e]">Perc. Pass.</span>
                    <span className="font-ink-num text-xs font-bold text-[#1c1209]">
                      {passivePerc.total}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. SALVAGUARDAS (TESTES DE RESISTÊNCIA) */}
            <section className="relative px-5 py-2.5 bg-[#e8d5b3]/25">
              <RightPageBaroqueFrame cornerSize={22} insetPx={3} />

              <div className="relative z-10 space-y-1">
                <div className="text-center border-b border-[#3a2819]/30 pb-0.5">
                  <h3 className="font-calligraphy text-[16.5px] leading-none tracking-wide text-[#3b2816]">
                    Salvaguardas
                  </h3>
                </div>

                <div className="grid grid-cols-3 gap-x-2.5 gap-y-1 pt-0.5">
                  {ABILITIES_LIST.map(({ key, fullName }) => {
                    const entry = sheet.savingThrows?.[key];
                    const { total, proficient } = calcSavingThrowTotal(
                      sheet.abilities[key],
                      entry,
                      profBonus,
                      d20Opts
                    );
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
                          className="flex-1 flex items-baseline justify-between border-b border-[#261b12]/35 pb-[1px] font-ink-num text-[11px] hover:text-[#7a1818] cursor-pointer"
                          title={`Rolar Salvaguarda de ${fullName} (1d20 ${formatModifier(total)})`}
                        >
                          <span className="font-semibold">{key}</span>
                          <span className="font-bold">{formatModifier(total)}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          <GrimoireColophonControls actions={bookActions} className="mt-auto pt-1 w-full max-w-[244px] lg:ml-14" />
        </div>

        {/* Coluna Direita da Página Esquerda: ATRIBUTOS EM CARTUCHOS DOURADOS QUADRADOS (1:1 COM REFERÊNCIA) */}
        <div className="sm:col-span-5 flex flex-col items-center justify-between py-0.5">
          <h2 className="font-calligraphy text-[24px] xl:text-[28px] font-semibold tracking-wide text-[#19110a] leading-none mb-1.5 text-center ink-multiply">
            Atributos
          </h2>

          <div className="flex-1 w-full flex flex-col items-center justify-between gap-1.5">
            {ABILITIES_LIST.map(({ key, fullName }) => {
              const ability = sheet.abilities[key];
              const score = ability?.value ?? 0;
              const modifier = calcAbilityModifier(score, ability?.overrideModifier);
              const isOverridden = ability?.overrideModifier !== undefined;

              return (
                <div
                  key={key}
                  className="relative w-full max-w-[134px] flex-1 min-h-[68px] flex flex-col items-center justify-center px-2 py-1 select-none transition-transform duration-150 hover:-translate-y-[1.5px] active:translate-y-[0.5px]"
                  style={{
                    backgroundImage: 'url(./textures/attribute-cartouche.webp)',
                    backgroundSize: '100% 100%',
                    backgroundPosition: 'center',
                    filter: 'drop-shadow(0 2px 4px rgba(32, 18, 8, 0.35))',
                  }}
                  title={`${fullName}: Valor ${score} (${formatModifier(modifier)})`}
                >
                  {/* Sigla manuscrita em tinta preta suavizada — clique para rolar atributo */}
                  <button
                    type="button"
                    onClick={() => onRollAbility?.(key)}
                    className="font-ink-num font-bold text-[18px] xl:text-[21px] tracking-[0.07em] text-[#1c130a] hover:text-[#7a1818] leading-none cursor-pointer transition-colors"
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
                          isOverridden ? 'text-[#7a1818] underline decoration-[#7a1818]/45' : ''
                        }`}
                        title="Clique para ajuste manual (override) de modificador"
                      >
                        {formatModifier(modifier)}
                        {isOverridden ? '*' : ''}
                      </button>
                    )}

                    <span className="text-[11px] text-[#5c462e] inline-flex items-center">
                      (
                      <InkNumberInput
                        min={0}
                        max={30}
                        fallbackValue={0}
                        value={score}
                        onCommit={(val) => handleAbilityChange(key, Math.max(0, Math.min(30, val ?? 0)))}
                        aria-label={`Valor base de ${fullName}`}
                        className="w-5 bg-transparent border-b border-transparent hover:border-[#3a2819]/60 focus:border-[#7a1818] text-center font-ink-num text-[11.5px] text-[#5c462e] focus:text-[#1c1209] focus:outline-none"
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
    </div>
  );

  // =========================================================================
  // PÁGINA DIREITA — MOLDURA BARROCA + PERÍCIAS EM LINHAS DE TINTA E D20
  // =========================================================================
  const rightPage = (
    <div className="relative h-full w-full px-3 sm:px-6 lg:pl-7 lg:pr-5 py-2 sm:py-3 flex flex-col">
      {/* Caixa interna da moldura barroca com margem orgânica idêntica à referência */}
      <div className="relative flex-1 flex flex-col px-5 sm:px-7 pt-3 pb-5 min-h-0">
        <RightPageBaroqueFrame />

        {/* Título Centralizado em Caligrafia Pura (SEM linha abaixo, idêntico à referência) */}
        <div className="relative z-10 text-center mb-1.5 ink-multiply">
          <h2 className="font-calligraphy text-[26px] xl:text-[30px] font-semibold tracking-wide text-[#181009] leading-none">
            Perícias
          </h2>
        </div>

        {/* Lista de todas as 18 Perícias com espaçamento limpo, anéis vazados, linhas contínuas e D20s */}
        <div className="relative z-10 flex-1 flex flex-col justify-between py-0.5 ink-multiply">
          {sheet.skills.map((skill, idx) => {
            const { total, isOverridden } = calcSkillTotal(skill, sheet.abilities, profBonus, d20Opts);
            const isRolling = rollingSkillId === skill.id;
            const isJustCycled = justCycledSkillId === skill.id;
            const isRowEditing = editingSkillId === skill.id;
            const faceNum = D20_FACE_LABELS[idx % D20_FACE_LABELS.length];

            return (
              <div
                key={skill.id}
                className="group relative flex items-center justify-between gap-2.5 px-1 transition-colors hover:bg-[#3a2819]/[0.05]"
              >
                {/* Anel Cameo Ornamental Vazado à Esquerda — Alterna treino direto */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  onClick={() => handleCycleProficiency(skill.id)}
                  className="shrink-0 inline-flex items-center justify-center cursor-pointer hover:scale-105 transition-transform"
                  title={`Alternar treino de ${skill.name} (${skill.proficiency === 'none' ? 'Nenhum' : skill.proficiency === 'proficient' ? 'Proficiente' : 'Especialista'})`}
                >
                  <motion.span
                    className="inline-flex"
                    initial={false}
                    animate={
                      isJustCycled
                        ? { scale: [0.82, 1.18, 1], rotate: [0, -7, 0] }
                        : { scale: 1, rotate: 0 }
                    }
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <CameoRingIcon state={skill.proficiency} size={23} />
                  </motion.span>
                </motion.button>

                {/* Linha Sólida Horizontal de Tinta com Botão Semântico do Nome e Modificador Editável */}
                <div className="flex-1 flex items-baseline justify-between border-b-[1.2px] border-[#261b12]/75 pb-[1px] min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (!isRowEditing) handleTriggerSkillRoll(skill);
                    }}
                    className="flex-1 text-left flex items-baseline gap-1 min-w-0 cursor-pointer focus:outline-none"
                    title={`Rolar ${skill.name}: 1d20 ${formatModifier(total)}`}
                  >
                    <span className="font-serif text-[14px] xl:text-[14.5px] font-normal text-[#1b130c] group-hover:text-[#7a1818] truncate transition-colors leading-[1.18]">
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
                        isOverridden ? 'text-[#7a1818]' : 'text-[#1b130c]'
                      }`}
                      title="Clique para ajustar bônus extra ou override desta perícia"
                    >
                      {formatModifier(total)}
                      {isOverridden ? '*' : ''}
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
