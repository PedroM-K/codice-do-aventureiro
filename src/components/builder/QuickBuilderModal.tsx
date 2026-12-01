import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Dices, Shield, Sparkles, TrendingUp, X, Check } from 'lucide-react';
import type { AbilityName, CharacterSheet, SkillDefinition } from '../../types/dnd';
import {
  DEFAULT_SKILLS_DEF,
  createEmptySpellSlots,
} from '../../constants/defaultSheet';
import {
  SRD_ARMORS,
  SRD_BACKGROUNDS,
  SRD_CLASSES,
  SRD_ORIGIN_FEATS,
  SRD_SPECIES,
  SRD_WEAPONS,
  XP_BY_LEVEL,
  findSrdClassByName,
} from '../../constants/srd2024Data';
import {
  buildSpellSlotsForClassAndLevel,
  calcAbilityModifier,
  calcAutoBaseAC,
  calcPointBuySpent,
  calcProficiencyBonus,
  calcRecommendedMaxHp,
  formatModifier,
  rollFourD6DropLowest,
} from '../../utils/dndRules';

interface QuickBuilderModalProps {
  isOpen: boolean;
  sheet: CharacterSheet;
  onClose: () => void;
  onApply: (updater: (prev: CharacterSheet) => CharacterSheet, summaryMsg: string) => void;
}

type AbilityMethod = 'standard' | 'point-buy' | 'roll';
type OriginBonusPattern = '2-1' | '1-1-1';

const ABILITY_ORDER: AbilityName[] = ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'];

function getDefaultOriginPick(
  allowed: [AbilityName, AbilityName, AbilityName],
  primary: AbilityName[]
): { plusTwo: AbilityName; plusOne: AbilityName } {
  const sorted = [...allowed].sort((a, b) => {
    const aIdx = primary.indexOf(a);
    const bIdx = primary.indexOf(b);
    const scoreA = aIdx === -1 ? 99 : aIdx;
    const scoreB = bIdx === -1 ? 99 : bIdx;
    return scoreA - scoreB;
  });
  return {
    plusTwo: sorted[0],
    plusOne: sorted[1] !== sorted[0] ? sorted[1] : allowed.find((x) => x !== sorted[0]) || allowed[1],
  };
}

function mapScoresByPriority(
  sortedHighToLow: number[],
  priorityRef: Record<AbilityName, number>
): Record<AbilityName, number> {
  const rankedAbilities = [...ABILITY_ORDER].sort((a, b) => priorityRef[b] - priorityRef[a]);
  const out = {} as Record<AbilityName, number>;
  rankedAbilities.forEach((ab, idx) => {
    out[ab] = sortedHighToLow[idx] ?? 10;
  });
  return out;
}

export const QuickBuilderModal: React.FC<QuickBuilderModalProps> = ({
  isOpen,
  sheet,
  onClose,
  onApply,
}) => {
  const matchedExistingClass = findSrdClassByName(sheet.profile.characterClass);
  const matchedExistingSpecies = SRD_SPECIES.find(
    (s) => s.name.toLowerCase() === (sheet.profile.race || '').trim().toLowerCase()
  );
  const matchedExistingBg = SRD_BACKGROUNDS.find(
    (b) => b.name.toLowerCase() === (sheet.profile.background || '').trim().toLowerCase()
  );

  const [classId, setClassId] = useState<string>(matchedExistingClass?.id || SRD_CLASSES[7].id); // Guerreiro default
  const [subclassText, setSubclassText] = useState<string>(
    sheet.profile.subclass || matchedExistingClass?.srdSubclass || SRD_CLASSES[7].srdSubclass
  );
  const [level, setLevel] = useState<number>(Math.max(1, sheet.profile.level || 1));
  const [speciesId, setSpeciesId] = useState<string>(matchedExistingSpecies?.id || 'humano');
  const [customSpecies, setCustomSpecies] = useState<string>(
    !matchedExistingSpecies && sheet.profile.race ? sheet.profile.race : ''
  );
  const [backgroundId, setBackgroundId] = useState<string>(matchedExistingBg?.id || 'soldado');
  const [customBackground, setCustomBackground] = useState<string>(
    !matchedExistingBg && sheet.profile.background ? sheet.profile.background : ''
  );

  const selectedClass = useMemo(
    () => SRD_CLASSES.find((c) => c.id === classId) || SRD_CLASSES[0],
    [classId]
  );
  const selectedSpecies = useMemo(
    () => SRD_SPECIES.find((s) => s.id === speciesId) || SRD_SPECIES[0],
    [speciesId]
  );
  const selectedBg = useMemo(
    () => SRD_BACKGROUNDS.find((b) => b.id === backgroundId) || SRD_BACKGROUNDS[0],
    [backgroundId]
  );

  const [originFeat, setOriginFeat] = useState<string>(
    sheet.profile.originFeat || selectedBg.originFeat
  );
  const [originPattern, setOriginPattern] = useState<OriginBonusPattern>('2-1');
  const defaultOrigin = useMemo(
    () => getDefaultOriginPick(selectedBg.allowedAbilities, selectedClass.primaryAbilities),
    [selectedBg, selectedClass]
  );
  const [plusTwoAbility, setPlusTwoAbility] = useState<AbilityName>(defaultOrigin.plusTwo);
  const [plusOneAbility, setPlusOneAbility] = useState<AbilityName>(defaultOrigin.plusOne);

  const [abilityMethod, setAbilityMethod] = useState<AbilityMethod>('standard');
  const [baseScores, setBaseScores] = useState<Record<AbilityName, number>>({
    ...selectedClass.standardArrayMap,
  });
  const [selectedClassSkills, setSelectedClassSkills] = useState<string[]>(() =>
    (selectedClass.skillChoices === 'any'
      ? ['persuasao', 'atuacao', 'intuicao']
      : selectedClass.skillChoices
    )
      .filter((s) => !selectedBg.skills.includes(s))
      .slice(0, selectedClass.skillCount)
  );

  const [applyHpAndHitDice, setApplyHpAndHitDice] = useState<boolean>(true);
  const [applyAcSpeedAndSlots, setApplyAcSpeedAndSlots] = useState<boolean>(true);
  const [addStartingGear, setAddStartingGear] = useState<boolean>(
    sheet.inventory.length === 0
  );

  const handleClassSelect = (nextId: string) => {
    const nextClass = SRD_CLASSES.find((c) => c.id === nextId) || SRD_CLASSES[0];
    setClassId(nextId);
    setSubclassText(nextClass.srdSubclass);

    const pick = getDefaultOriginPick(selectedBg.allowedAbilities, nextClass.primaryAbilities);
    setPlusTwoAbility(pick.plusTwo);
    setPlusOneAbility(pick.plusOne);

    if (abilityMethod === 'standard') {
      setBaseScores({ ...nextClass.standardArrayMap });
    } else if (abilityMethod === 'roll') {
      const curVals = Object.values(baseScores).sort((a, b) => b - a);
      setBaseScores(mapScoresByPriority(curVals, nextClass.standardArrayMap));
    }

    const pool =
      nextClass.skillChoices === 'any'
        ? DEFAULT_SKILLS_DEF.map((d) => d.id)
        : nextClass.skillChoices;
    setSelectedClassSkills(
      pool.filter((id) => !selectedBg.skills.includes(id)).slice(0, nextClass.skillCount)
    );
  };

  const handleBackgroundSelect = (nextBgId: string) => {
    const nextBg = SRD_BACKGROUNDS.find((b) => b.id === nextBgId);
    setBackgroundId(nextBgId);
    if (!nextBg) return;

    setOriginFeat(nextBg.originFeat);
    const pick = getDefaultOriginPick(nextBg.allowedAbilities, selectedClass.primaryAbilities);
    setPlusTwoAbility(pick.plusTwo);
    setPlusOneAbility(pick.plusOne);

    const pool =
      selectedClass.skillChoices === 'any'
        ? DEFAULT_SKILLS_DEF.map((d) => d.id)
        : selectedClass.skillChoices;
    setSelectedClassSkills(
      pool.filter((id) => !nextBg.skills.includes(id)).slice(0, selectedClass.skillCount)
    );
  };

  const handleMethodSwitch = (method: AbilityMethod) => {
    setAbilityMethod(method);
    if (method === 'standard') {
      setBaseScores({ ...selectedClass.standardArrayMap });
    } else if (method === 'point-buy') {
      setBaseScores({ FOR: 10, DES: 10, CON: 10, INT: 10, SAB: 10, CAR: 10 });
    } else {
      const rolled = rollFourD6DropLowest();
      setBaseScores(mapScoresByPriority(rolled, selectedClass.standardArrayMap));
    }
  };

  const finalScores = useMemo(() => {
    const out = { ...baseScores };
    if (backgroundId === 'custom') return out;
    if (originPattern === '1-1-1') {
      selectedBg.allowedAbilities.forEach((ab) => {
        out[ab] = Math.min(20, (out[ab] || 10) + 1);
      });
    } else {
      out[plusTwoAbility] = Math.min(20, (out[plusTwoAbility] || 10) + 2);
      if (plusOneAbility !== plusTwoAbility) {
        out[plusOneAbility] = Math.min(20, (out[plusOneAbility] || 10) + 1);
      }
    }
    return out;
  }, [baseScores, backgroundId, originPattern, selectedBg, plusTwoAbility, plusOneAbility]);

  const pointBuyInfo = useMemo(() => calcPointBuySpent(baseScores), [baseScores]);

  const previewConMod = calcAbilityModifier(finalScores.CON);
  const previewTough = originFeat.toLowerCase().includes('vigoroso');
  const previewDwarf = speciesId === 'anao';
  const previewDraconic =
    selectedClass.id === 'feiticeiro' &&
    level >= 3 &&
    subclassText.toLowerCase().includes('dracôn');

  const previewMaxHp = useMemo(
    () =>
      calcRecommendedMaxHp(selectedClass.name, level, previewConMod, {
        toughFeat: previewTough,
        dwarfToughness: previewDwarf,
        draconicResilience: previewDraconic,
      }),
    [selectedClass.name, level, previewConMod, previewTough, previewDwarf, previewDraconic]
  );

  const previewAcFormula = previewDraconic ? 'draconic' : selectedClass.defaultAcFormula;
  const previewArmorObj = selectedClass.defaultArmorName
    ? SRD_ARMORS.find((a) => a.name === selectedClass.defaultArmorName)
    : undefined;

  const previewAc = useMemo(() => {
    const mockAbilities = {} as CharacterSheet['abilities'];
    ABILITY_ORDER.forEach((ab) => {
      mockAbilities[ab] = { name: ab, label: ab, value: finalScores[ab] };
    });
    return calcAutoBaseAC(mockAbilities, previewAcFormula, {
      shieldEquipped: selectedClass.defaultShield,
      armorBaseAc: previewArmorObj?.baseAc,
    });
  }, [finalScores, previewAcFormula, selectedClass.defaultShield, previewArmorObj]);

  const toggleClassSkill = (skillId: string) => {
    if (backgroundId !== 'custom' && selectedBg.skills.includes(skillId)) return;
    setSelectedClassSkills((prev) => {
      if (prev.includes(skillId)) {
        return prev.filter((id) => id !== skillId);
      }
      if (prev.length >= selectedClass.skillCount) {
        return [...prev.slice(1), skillId];
      }
      return [...prev, skillId];
    });
  };

  const handleQuickLevelUp = () => {
    const curLevel = Math.max(1, sheet.profile.level || 1);
    if (curLevel >= 20) return;
    const nextLevel = curLevel + 1;
    const srdClass = findSrdClassByName(sheet.profile.characterClass) || selectedClass;
    const nextSubclass =
      nextLevel >= 3 ? sheet.profile.subclass || srdClass.srdSubclass : sheet.profile.subclass;
    const isDraconicUnlock =
      srdClass.id === 'feiticeiro' &&
      nextLevel >= 3 &&
      (nextSubclass || '').toLowerCase().includes('dracôn');
    const conMod = calcAbilityModifier(
      sheet.abilities.CON?.value ?? 10,
      sheet.abilities.CON?.overrideModifier
    );
    const extraPerLevel =
      (sheet.profile.originFeat?.toLowerCase().includes('vigoroso') ? 2 : 0) +
      (sheet.profile.race?.toLowerCase().includes('anão') ? 1 : 0) +
      (isDraconicUnlock ? (nextLevel === 3 ? 3 : 1) : 0);

    const hpGain = Math.max(1, srdClass.fixedHpGain + conMod) + extraPerLevel;
    const nextSlots = buildSpellSlotsForClassAndLevel(srdClass.name, nextLevel);

    onApply(
      (prev) => {
        const mergedSlots = nextSlots ? { ...nextSlots } : { ...prev.spellSlots };
        if (nextSlots) {
          for (let c = 1; c <= 9; c++) {
            mergedSlots[c] = {
              ...nextSlots[c],
              used: Math.min(nextSlots[c].total, prev.spellSlots[c]?.used || 0),
            };
          }
        }
        const curHd = prev.hitDice || { total: curLevel, used: 0, die: srdClass.hitDie };
        const nextAcFormula =
          isDraconicUnlock && (!prev.acFormula || prev.acFormula === 'unarmored')
            ? 'draconic'
            : prev.acFormula;
        const nextAcBase =
          nextAcFormula === 'draconic'
            ? calcAutoBaseAC(prev.abilities, 'draconic', { shieldEquipped: prev.shieldEquipped })
            : prev.acBase;
        return {
          ...prev,
          profile: {
            ...prev.profile,
            characterClass: prev.profile.characterClass || srdClass.name,
            subclass: nextSubclass,
            level: nextLevel,
            xp: Math.max(prev.profile.xp || 0, XP_BY_LEVEL[nextLevel] || 0),
          },
          acFormula: nextAcFormula,
          acBase: nextAcBase,
          hpMax: (prev.hpMax || 0) + hpGain,
          hpCurrent: (prev.hpCurrent || 0) + hpGain,
          hitDice: {
            total: nextLevel,
            used: curHd.used,
            die: srdClass.hitDie,
          },
          spellSlots: mergedSlots,
        };
      },
      `Nível ${nextLevel} aplicado (+${hpGain} PV máximos, Dados de Vida e Espaços atualizados)!`
    );
    onClose();
  };

  const handleApplyFullBuild = () => {
    if (abilityMethod === 'point-buy' && !pointBuyInfo.valid) return;

    const speciesName =
      speciesId === 'custom'
        ? customSpecies.trim() || 'Personalizada'
        : selectedSpecies.name;
    const bgName =
      backgroundId === 'custom'
        ? customBackground.trim() || 'Personalizado'
        : selectedBg.name;
    const bgSkills = backgroundId === 'custom' ? [] : selectedBg.skills;

    const nextSlots = buildSpellSlotsForClassAndLevel(selectedClass.name, level);
    const profSet = new Set([...bgSkills, ...selectedClassSkills]);

    onApply(
      (prev) => {
        const nextAbilities = { ...prev.abilities };
        ABILITY_ORDER.forEach((ab) => {
          nextAbilities[ab] = {
            ...prev.abilities[ab],
            value: finalScores[ab],
            overrideModifier: undefined,
          };
        });

        const nextSaves = {
          FOR: { proficient: false },
          DES: { proficient: false },
          CON: { proficient: false },
          INT: { proficient: false },
          SAB: { proficient: false },
          CAR: { proficient: false },
        };
        selectedClass.savingThrows.forEach((st) => {
          nextSaves[st] = { proficient: true };
        });

        const nextSkills: SkillDefinition[] = prev.skills.map((sk) => ({
          ...sk,
          proficiency: profSet.has(sk.id) ? 'proficient' : 'none',
        }));

        const nextInventory = [...prev.inventory];
        if (addStartingGear) {
          if (previewArmorObj) {
            nextInventory.push({
              id: `item_${Date.now()}_armor`,
              name: previewArmorObj.name,
              quantity: 1,
              equipped: true,
              weight: previewArmorObj.weight,
              category: 'Armadura',
              armorBaseAc: previewArmorObj.baseAc,
              armorCategory: previewArmorObj.category,
              armorMinStr: previewArmorObj.minStr,
              description: `CA ${previewArmorObj.baseAc} (${previewArmorObj.category})`,
            });
          }
          if (selectedClass.defaultShield) {
            const shieldObj = SRD_ARMORS.find((a) => a.category === 'shield');
            if (shieldObj) {
              nextInventory.push({
                id: `item_${Date.now()}_shield`,
                name: shieldObj.name,
                quantity: 1,
                equipped: true,
                weight: shieldObj.weight,
                category: 'Escudo',
                armorBaseAc: 2,
                armorCategory: 'shield',
                description: '+2 na Classe de Armadura',
              });
            }
          }
          selectedClass.startingWeapons.forEach((wName, wIdx) => {
            const wObj = SRD_WEAPONS.find((w) => w.name === wName);
            if (wObj) {
              nextInventory.push({
                id: `item_${Date.now()}_wpn_${wIdx}`,
                name: wObj.name,
                quantity: 1,
                equipped: wIdx === 0,
                weight: wObj.weight,
                category: 'Arma',
                weaponDamage: wObj.damage,
                weaponMastery: wObj.mastery,
                description: `${wObj.damage} · ${wObj.properties} · Maestria: ${wObj.mastery}`,
              });
            }
          });
        }

        const speedLabel =
          speciesId === 'custom'
            ? prev.speed || '9 m'
            : selectedSpecies.speedLabel;

        return {
          ...prev,
          profile: {
            ...prev.profile,
            characterClass: selectedClass.name,
            subclass: level >= 3 ? subclassText.trim() || selectedClass.srdSubclass : undefined,
            race: speciesName,
            level,
            xp:
              prev.profile.xp && prev.profile.xp > (XP_BY_LEVEL[level] || 0)
                ? prev.profile.xp
                : XP_BY_LEVEL[level] || 0,
            background: bgName,
            originFeat: originFeat.trim() || undefined,
            weaponMasteries:
              selectedClass.weaponMasteriesAtLv1 > 0
                ? selectedClass.startingWeapons.slice(0, selectedClass.weaponMasteriesAtLv1)
                : prev.profile.weaponMasteries,
          },
          abilities: nextAbilities,
          savingThrows: nextSaves,
          skills: nextSkills,
          hpMax: applyHpAndHitDice ? previewMaxHp : prev.hpMax,
          hpCurrent: applyHpAndHitDice ? previewMaxHp : prev.hpCurrent,
          hitDice: applyHpAndHitDice
            ? { total: level, used: 0, die: selectedClass.hitDie }
            : prev.hitDice,
          speed: applyAcSpeedAndSlots ? speedLabel : prev.speed,
          acBase: applyAcSpeedAndSlots ? previewAc : prev.acBase,
          acFormula: applyAcSpeedAndSlots ? previewAcFormula : prev.acFormula,
          shieldEquipped: applyAcSpeedAndSlots ? selectedClass.defaultShield : prev.shieldEquipped,
          heavyArmorMinStr:
            applyAcSpeedAndSlots && previewArmorObj?.category === 'heavy'
              ? previewArmorObj.minStr
              : prev.heavyArmorMinStr,
          spellcastingAbility: selectedClass.spellcastingAbility,
          spellSlots: applyAcSpeedAndSlots
            ? nextSlots || createEmptySpellSlots()
            : prev.spellSlots,
          heroicInspiration:
            speciesId === 'humano' ? true : prev.heroicInspiration,
          inventory: nextInventory,
          currencies:
            addStartingGear && prev.currencies.po === 0
              ? {
                  ...prev.currencies,
                  po: selectedClass.startingGoldPo + (backgroundId === 'custom' ? 0 : selectedBg.startingGoldPo),
                }
              : prev.currencies,
        };
      },
      `Ficha 5.5e configurada: ${selectedClass.name} (Nv ${level}) · ${speciesName} · ${bgName}!`
    );
    onClose();
  };

  const skillPool = useMemo(() => {
    if (selectedClass.skillChoices === 'any') return DEFAULT_SKILLS_DEF;
    return DEFAULT_SKILLS_DEF.filter((d) => selectedClass.skillChoices.includes(d.id));
  }, [selectedClass]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[130] flex items-center justify-center bg-[#0d0804]/75 backdrop-blur-xs p-3 sm:p-5"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto antique-scrollbar rounded-sm border-2 border-[#7b5d34] bg-[#efe2c4] text-[#1c1209] shadow-[0_24px_70px_rgba(0,0,0,0.85)] p-4 sm:p-6"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3a2819]/30 pb-3 mb-4">
              <div>
                <h2 className="font-calligraphy text-2xl sm:text-[28px] font-bold text-[#181009] leading-none flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-[#7a1818]" />
                  <span>Assistente de Ficha D&D 5.5e (2024)</span>
                </h2>
                <p className="font-serif italic text-xs text-[#5c462e] mt-1">
                  Preenchimento automático (SRD 5.2 · CC-BY-4.0) para criação rápida ou evolução sem esforço.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {sheet.profile.level >= 1 && sheet.profile.level < 20 && (
                  <button
                    type="button"
                    onClick={handleQuickLevelUp}
                    className="flex items-center gap-1.5 border border-[#7a1818] bg-[#7a1818] px-3 py-1.5 font-serif text-xs font-bold text-[#f4ead2] hover:bg-[#5e1111] transition-colors cursor-pointer"
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>Subir p/ Nível {sheet.profile.level + 1}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fechar assistente"
                  className="p-1.5 text-[#5c462e] hover:text-[#181009] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {/* Row 1: Classe, Nível, Subclasse */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-serif italic text-[11px] font-bold text-[#5c462e] mb-1">
                    Classe (SRD 5.2)
                  </label>
                  <select
                    value={classId}
                    onChange={(e) => handleClassSelect(e.target.value)}
                    className="w-full border border-[#3a2819]/40 bg-[#f6ecd4] px-2.5 py-1.5 font-serif text-sm font-semibold text-[#181009] focus:outline-none focus:border-[#7a1818]"
                  >
                    {SRD_CLASSES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (d{c.hitDie} · {c.savingThrows.join('/')})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-serif italic text-[11px] font-bold text-[#5c462e] mb-1">
                    Nível (Proficiência {formatModifier(calcProficiencyBonus(level))})
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(Number(e.target.value))}
                    className="w-full border border-[#3a2819]/40 bg-[#f6ecd4] px-2.5 py-1.5 font-ink-num text-sm font-bold text-[#181009] focus:outline-none focus:border-[#7a1818]"
                  >
                    {Array.from({ length: 20 }, (_, i) => i + 1).map((lv) => (
                      <option key={lv} value={lv}>
                        Nível {lv} ({(XP_BY_LEVEL[lv] || 0).toLocaleString('pt-BR')} XP)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-serif italic text-[11px] font-bold text-[#5c462e] mb-1">
                    Subclasse {level < 3 ? '(desbloqueia no Nv 3)' : '(SRD / livre)'}
                  </label>
                  <input
                    type="text"
                    disabled={level < 3}
                    value={level < 3 ? 'Disponível no Nível 3' : subclassText}
                    onChange={(e) => setSubclassText(e.target.value)}
                    className="w-full border border-[#3a2819]/40 bg-[#f6ecd4] disabled:opacity-55 px-2.5 py-1.5 font-serif text-sm text-[#181009] focus:outline-none focus:border-[#7a1818]"
                  />
                </div>
              </div>

              {/* Row 2: Espécie & Antecedente (2024 Origem) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border border-[#3a2819]/25 bg-[#e6d5b2]/55 p-3">
                <div className="space-y-2">
                  <label className="block font-serif italic text-[11px] font-bold text-[#5c462e]">
                    Espécie (SRD 5.2 ou personalizada)
                  </label>
                  <select
                    value={speciesId}
                    onChange={(e) => setSpeciesId(e.target.value)}
                    className="w-full border border-[#3a2819]/40 bg-[#f6ecd4] px-2.5 py-1.5 font-serif text-sm font-semibold text-[#181009]"
                  >
                    {SRD_SPECIES.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.name} ({sp.speedLabel} · {sp.size})
                      </option>
                    ))}
                    <option value="custom">Outra (digitar manualmente)</option>
                  </select>
                  {speciesId === 'custom' ? (
                    <input
                      type="text"
                      value={customSpecies}
                      onChange={(e) => setCustomSpecies(e.target.value)}
                      placeholder="Nome da espécie..."
                      className="w-full border border-[#3a2819]/40 bg-[#f6ecd4] px-2.5 py-1 font-serif text-xs"
                    />
                  ) : (
                    <p className="font-serif italic text-[11px] text-[#5c462e]">
                      {selectedSpecies.mechanicalSummary}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block font-serif italic text-[11px] font-bold text-[#5c462e]">
                    Antecedente de Origem 2024 (concede +2/+1, 2 perícias e talento)
                  </label>
                  <select
                    value={backgroundId}
                    onChange={(e) => handleBackgroundSelect(e.target.value)}
                    className="w-full border border-[#3a2819]/40 bg-[#f6ecd4] px-2.5 py-1.5 font-serif text-sm font-semibold text-[#181009]"
                  >
                    {SRD_BACKGROUNDS.map((bg) => (
                      <option key={bg.id} value={bg.id}>
                        {bg.name} — {bg.originFeat}
                      </option>
                    ))}
                    <option value="custom">Outro antecedente (livre)</option>
                  </select>
                  {backgroundId === 'custom' ? (
                    <input
                      type="text"
                      value={customBackground}
                      onChange={(e) => setCustomBackground(e.target.value)}
                      placeholder="Nome do antecedente..."
                      className="w-full border border-[#3a2819]/40 bg-[#f6ecd4] px-2.5 py-1 font-serif text-xs"
                    />
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-serif">
                      <span className="text-[#5c462e] italic">Bônus 2024:</span>
                      <button
                        type="button"
                        onClick={() => setOriginPattern('2-1')}
                        className={`px-2 py-0.5 border cursor-pointer ${
                          originPattern === '2-1'
                            ? 'border-[#7a1818] bg-[#7a1818] text-[#f4ead2] font-bold'
                            : 'border-[#3a2819]/35 bg-[#f6ecd4]'
                        }`}
                      >
                        +2 e +1
                      </button>
                      <button
                        type="button"
                        onClick={() => setOriginPattern('1-1-1')}
                        className={`px-2 py-0.5 border cursor-pointer ${
                          originPattern === '1-1-1'
                            ? 'border-[#7a1818] bg-[#7a1818] text-[#f4ead2] font-bold'
                            : 'border-[#3a2819]/35 bg-[#f6ecd4]'
                        }`}
                      >
                        +1 / +1 / +1 ({selectedBg.allowedAbilities.join(', ')})
                      </button>
                      {originPattern === '2-1' && (
                        <div className="flex items-center gap-1.5 w-full mt-1">
                          <span className="text-[#5c462e]">+2 em</span>
                          <select
                            value={plusTwoAbility}
                            onChange={(e) => {
                              const next = e.target.value as AbilityName;
                              setPlusTwoAbility(next);
                              if (next === plusOneAbility) {
                                setPlusOneAbility(
                                  selectedBg.allowedAbilities.find((a) => a !== next) || next
                                );
                              }
                            }}
                            className="border border-[#3a2819]/35 bg-[#f6ecd4] px-1.5 py-0.5 font-bold"
                          >
                            {selectedBg.allowedAbilities.map((ab) => (
                              <option key={ab} value={ab}>
                                {ab}
                              </option>
                            ))}
                          </select>
                          <span className="text-[#5c462e]">+1 em</span>
                          <select
                            value={plusOneAbility}
                            onChange={(e) => setPlusOneAbility(e.target.value as AbilityName)}
                            className="border border-[#3a2819]/35 bg-[#f6ecd4] px-1.5 py-0.5 font-bold"
                          >
                            {selectedBg.allowedAbilities
                              .filter((ab) => ab !== plusTwoAbility)
                              .map((ab) => (
                                <option key={ab} value={ab}>
                                  {ab}
                                </option>
                              ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Row 3: Atributos (Conjunto Padrão / Compra 27 / 4d6↓) */}
              <div className="border border-[#3a2819]/25 bg-[#f5e8cc]/65 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-serif italic text-xs font-bold text-[#181009]">
                      Atributos Base (somam origem depois):
                    </span>
                    {abilityMethod === 'point-buy' && (
                      <span
                        className={`font-ink-num text-xs font-bold px-2 py-0.5 border ${
                          pointBuyInfo.valid
                            ? 'border-[#3a5a3a]/50 bg-[#3a5a3a]/10 text-[#1d3b1d]'
                            : 'border-[#7a1818] bg-[#7a1818]/15 text-[#7a1818]'
                        }`}
                      >
                        Restam {pointBuyInfo.remaining} / 27 pts
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-serif">
                    <button
                      type="button"
                      onClick={() => handleMethodSwitch('standard')}
                      className={`px-2 py-1 border cursor-pointer ${
                        abilityMethod === 'standard'
                          ? 'border-[#181009] bg-[#2a1b0e] text-[#f4ead2] font-bold'
                          : 'border-[#3a2819]/35 bg-[#f6ecd4]'
                      }`}
                    >
                      Padrão (15..8)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMethodSwitch('point-buy')}
                      className={`px-2 py-1 border cursor-pointer ${
                        abilityMethod === 'point-buy'
                          ? 'border-[#181009] bg-[#2a1b0e] text-[#f4ead2] font-bold'
                          : 'border-[#3a2819]/35 bg-[#f6ecd4]'
                      }`}
                    >
                      Compra 27 pts
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMethodSwitch('roll')}
                      className={`flex items-center gap-1 px-2 py-1 border cursor-pointer ${
                        abilityMethod === 'roll'
                          ? 'border-[#181009] bg-[#2a1b0e] text-[#f4ead2] font-bold'
                          : 'border-[#3a2819]/35 bg-[#f6ecd4]'
                      }`}
                    >
                      <Dices className="h-3.5 w-3.5" />
                      <span>Rolar 4d6↓</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {ABILITY_ORDER.map((ab) => {
                    const baseVal = baseScores[ab];
                    const finalVal = finalScores[ab];
                    const bonus = finalVal - baseVal;
                    const mod = calcAbilityModifier(finalVal);
                    const isPrimary = selectedClass.primaryAbilities.includes(ab);
                    return (
                      <div
                        key={ab}
                        className={`border p-2 text-center ${
                          isPrimary
                            ? 'border-[#7a1818]/65 bg-[#7a1818]/[0.07]'
                            : 'border-[#3a2819]/30 bg-[#f6ecd4]/80'
                        }`}
                      >
                        <div className="font-serif text-[11px] font-bold text-[#5c462e]">
                          {ab} {isPrimary && '★'}
                        </div>
                        <div className="flex items-center justify-center gap-1 my-1">
                          {abilityMethod === 'point-buy' && (
                            <button
                              type="button"
                              onClick={() =>
                                setBaseScores((p) => ({ ...p, [ab]: Math.max(8, p[ab] - 1) }))
                              }
                              className="w-5 h-5 border border-[#3a2819]/40 text-xs font-bold hover:bg-[#e5d2af] cursor-pointer"
                            >
                              -
                            </button>
                          )}
                          <span className="font-ink-num text-lg font-bold text-[#181009]">
                            {finalVal}
                          </span>
                          {abilityMethod === 'point-buy' && (
                            <button
                              type="button"
                              onClick={() =>
                                setBaseScores((p) => ({ ...p, [ab]: Math.min(15, p[ab] + 1) }))
                              }
                              className="w-5 h-5 border border-[#3a2819]/40 text-xs font-bold hover:bg-[#e5d2af] cursor-pointer"
                            >
                              +
                            </button>
                          )}
                        </div>
                        <div className="font-ink-num text-xs font-bold text-[#7a1818]">
                          {formatModifier(mod)}
                          {bonus > 0 && (
                            <span className="text-[10px] text-[#5c462e] ml-1">(+{bonus})</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Row 4: Talento de Origem & Perícias da Classe */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-serif italic text-[11px] font-bold text-[#5c462e] mb-1">
                    Talento de Origem (2024)
                  </label>
                  <select
                    value={originFeat}
                    onChange={(e) => setOriginFeat(e.target.value)}
                    className="w-full border border-[#3a2819]/40 bg-[#f6ecd4] px-2.5 py-1.5 font-serif text-xs font-semibold text-[#181009]"
                  >
                    {SRD_ORIGIN_FEATS.map((f) => (
                      <option key={f.name} value={f.name}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                  <p className="font-serif italic text-[11px] text-[#5c462e] mt-1">
                    {SRD_ORIGIN_FEATS.find((f) => f.name === originFeat)?.mechanicNote}
                  </p>
                </div>

                <div>
                  <label className="block font-serif italic text-[11px] font-bold text-[#5c462e] mb-1">
                    Perícias da Classe ({selectedClassSkills.length}/{selectedClass.skillCount} escolhidas)
                  </label>
                  <div className="flex flex-wrap gap-1">
                    {skillPool.map((sk) => {
                      const fromBg = backgroundId !== 'custom' && selectedBg.skills.includes(sk.id);
                      const chosen = fromBg || selectedClassSkills.includes(sk.id);
                      return (
                        <button
                          key={sk.id}
                          type="button"
                          disabled={fromBg}
                          onClick={() => toggleClassSkill(sk.id)}
                          className={`px-2 py-0.5 text-[11px] font-serif border transition-colors cursor-pointer ${
                            fromBg
                              ? 'border-[#3a2819]/40 bg-[#3a2819]/20 text-[#181009] font-bold cursor-not-allowed'
                              : chosen
                                ? 'border-[#7a1818] bg-[#7a1818] text-[#f4ead2] font-bold'
                                : 'border-[#3a2819]/30 bg-[#f6ecd4] text-[#5c462e]'
                          }`}
                          title={fromBg ? 'Concedida pelo Antecedente' : undefined}
                        >
                          {sk.name} {fromBg ? '(Origem)' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Preview & Apply Options */}
              <div className="border-t border-[#3a2819]/30 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 text-xs font-serif text-[#181009]">
                  <div className="flex flex-wrap items-center gap-3 font-bold">
                    <span className="flex items-center gap-1 text-[#7a1818]">
                      <Shield className="h-3.5 w-3.5" /> PV Máx: {previewMaxHp} (d{selectedClass.hitDie})
                    </span>
                    <span>C.A. Est.: {previewAc}</span>
                    <span>Desloc.: {speciesId === 'custom' ? '9 m' : selectedSpecies.speedLabel}</span>
                    {selectedClass.casterType !== 'none' && (
                      <span>Conjuração: {selectedClass.spellcastingAbility}</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11px] italic text-[#5c462e]">
                    <label className="inline-flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={applyHpAndHitDice}
                        onChange={(e) => setApplyHpAndHitDice(e.target.checked)}
                      />
                      Atualizar PV & Dados de Vida
                    </label>
                    <label className="inline-flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={applyAcSpeedAndSlots}
                        onChange={(e) => setApplyAcSpeedAndSlots(e.target.checked)}
                      />
                      Atualizar C.A., Deslocamento e Espaços
                    </label>
                    <label className="inline-flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={addStartingGear}
                        onChange={(e) => setAddStartingGear(e.target.checked)}
                      />
                      Incluir armas/armadura iniciais SRD
                    </label>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={abilityMethod === 'point-buy' && !pointBuyInfo.valid}
                  onClick={handleApplyFullBuild}
                  className="flex items-center justify-center gap-2 border border-[#7a1818] bg-[#7a1818] px-4 py-2 font-serif text-sm font-bold text-[#f4ead2] hover:bg-[#5e1111] disabled:opacity-45 cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  <span>Aplicar Ficha Automatizada</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
