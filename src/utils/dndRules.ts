import type {
  AbilityName,
  AbilityScore,
  ACBonus,
  AcFormulaType,
  CharacterClassEntry,
  CharacterSheet,
  HitDiceState,
  InventoryItem,
  RollMode,
  RollResult,
  SavingThrowEntry,
  SkillDefinition,
  SpellSlotLevel,
  StructuredFeature,
} from '../types/dnd';
import {
  findSrdClassByName,
  FULL_CASTER_SLOTS,
  HALF_CASTER_SLOTS_2024,
  isThirdCasterSubclass,
  PACT_MAGIC_SLOTS_2024,
  POINT_BUY_BUDGET,
  POINT_BUY_COSTS,
  THIRD_CASTER_SLOTS_2024,
  XP_BY_LEVEL,
} from '../constants/srd2024Data';

export interface D20CalcOptions {
  exhaustionLevel?: number;
  jackOfAllTrades?: boolean;
  alertFeat?: boolean;
  profBonus?: number;
}

export function calcExhaustionD20Penalty(exhaustionLevel?: number): number {
  const lvl = Math.max(0, Math.min(6, Math.floor(exhaustionLevel || 0)));
  return lvl === 0 ? 0 : -(lvl * 2);
}

export function hasFeatNamed(sheet: CharacterSheet, keyword: string): boolean {
  const needle = keyword.trim().toLowerCase();
  const list = [sheet.profile.originFeat || '', ...(sheet.profile.feats || [])];
  return list.some((entry) => entry.trim().toLowerCase().includes(needle));
}

export function isBardJackOfAllTrades(sheet: CharacterSheet): boolean {
  return (
    sheet.profile.characterClass.trim().toLowerCase() === 'bardo' &&
    (sheet.profile.level || 0) >= 2
  );
}

export function calcSheetD20Options(sheet: CharacterSheet): D20CalcOptions {
  const profBonus = calcProficiencyBonus(sheet.profile.level, sheet.overrideProficiencyBonus);
  return {
    exhaustionLevel: sheet.exhaustionLevel || 0,
    jackOfAllTrades: isBardJackOfAllTrades(sheet),
    alertFeat: hasFeatNamed(sheet, 'alerta'),
    profBonus,
  };
}

/**
 * Bônus de deslocamento por característica de classe 2024 (Monge sem armadura/escudo; Bárbaro nv 5+ sem armadura pesada).
 */
export function calcClassSpeedBonusMeters(sheet: CharacterSheet): number {
  const srdClass = findSrdClassByName(sheet.profile.characterClass);
  const lvl = sheet.profile.level || 0;
  if (!srdClass || lvl <= 0) return 0;

  if (srdClass.id === 'monge' && lvl >= 2) {
    const wearingArmor = sheet.inventory.some(
      (i) => i.equipped && i.armorCategory && i.armorCategory !== 'shield'
    );
    const hasShield = Boolean(sheet.shieldEquipped) || sheet.inventory.some((i) => i.equipped && i.armorCategory === 'shield');
    if (wearingArmor || hasShield) return 0;
    if (lvl >= 18) return 9;
    if (lvl >= 14) return 7.5;
    if (lvl >= 10) return 6;
    if (lvl >= 6) return 4.5;
    return 3;
  }

  if (srdClass.id === 'barbaro' && lvl >= 5) {
    const wearingHeavy =
      sheet.acFormula === 'heavy' ||
      sheet.inventory.some((i) => i.equipped && i.armorCategory === 'heavy');
    return wearingHeavy ? 0 : 3;
  }

  return 0;
}

/**
 * Redução automática por Exaustão (-1,5 m × nível) e armadura pesada (-3 m), somando bônus de classe.
 */
export function calcEffectiveSpeed(
  baseSpeed: string | undefined,
  exhaustionLevel?: number,
  heavyArmorPenalty = false,
  bonusMeters = 0
): {
  label: string;
  baseMeters: number | null;
  effectiveMeters: number | null;
  reducedBy: number;
  bonusMeters: number;
  isModified: boolean;
} {
  const raw = (baseSpeed || '').trim();
  const exh = Math.max(0, Math.min(6, Math.floor(exhaustionLevel || 0)));
  const reducedBy = exh * 1.5 + (heavyArmorPenalty ? 3 : 0);

  if (!raw) {
    return { label: '—', baseMeters: null, effectiveMeters: null, reducedBy, bonusMeters, isModified: false };
  }

  const match = raw.match(/(\d+(?:[.,]\d+)?)/);
  if (!match) {
    return { label: raw, baseMeters: null, effectiveMeters: null, reducedBy, bonusMeters, isModified: false };
  }

  const baseMeters = parseFloat(match[1].replace(',', '.'));
  const effectiveMeters = Math.max(0, Math.round((baseMeters + bonusMeters - reducedBy) * 10) / 10);
  const formatted = Number.isInteger(effectiveMeters)
    ? `${effectiveMeters} m`
    : `${effectiveMeters.toString().replace('.', ',')} m`;
  const isModified = reducedBy > 0 || bonusMeters > 0;

  return {
    label: isModified ? formatted : raw,
    baseMeters,
    effectiveMeters,
    reducedBy,
    bonusMeters,
    isModified,
  };
}

/**
 * Bônus de Proficiência baseado no nível do personagem (SRD 5.2):
 * Níveis 1-4: +2, 5-8: +3, 9-12: +4, 13-16: +5, 17-20: +6
 * Fórmula: Math.ceil(nivel / 4) + 1
 */
export function calcProficiencyBonus(level: number, override?: number): number {
  if (override !== undefined && !isNaN(override)) {
    return override;
  }
  if (!level || level <= 0) {
    return 0;
  }
  const lvl = Math.min(20, level);
  return Math.ceil(lvl / 4) + 1;
}

/**
 * Modificador de Atributo (SRD 5.2):
 * Se o atributo for 0 (ficha zerada), o modificador retorna 0.
 * A partir de 1, calcula Math.floor((valor - 10) / 2).
 */
export function calcAbilityModifier(score: number, override?: number): number {
  if (override !== undefined && !isNaN(override)) {
    return override;
  }
  if (!score || score <= 0) {
    return 0;
  }
  return Math.floor((score - 10) / 2);
}

/**
 * Formata modificador com sinal (+X ou -X)
 */
export function formatModifier(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

/**
 * Cálculo total de perícia (suporta Exaustão 2024 e Pau pra Toda Obra de Bardo)
 */
export function calcSkillTotal(
  skill: SkillDefinition,
  abilities: Record<AbilityName, AbilityScore>,
  profBonus: number,
  options?: D20CalcOptions
): { total: number; abilityMod: number; trainingBonus: number; isOverridden: boolean } {
  const abilityScore = abilities[skill.ability]?.value ?? 0;
  const abilityMod = calcAbilityModifier(abilityScore, abilities[skill.ability]?.overrideModifier);

  let trainingBonus = 0;
  if (skill.proficiency === 'proficient') {
    trainingBonus = profBonus;
  } else if (skill.proficiency === 'expert') {
    trainingBonus = profBonus * 2;
  } else if (options?.jackOfAllTrades && profBonus > 0) {
    trainingBonus = Math.floor(profBonus / 2);
  }

  const exhPenalty = calcExhaustionD20Penalty(options?.exhaustionLevel);
  const calculated = abilityMod + trainingBonus + (skill.extraBonus || 0) + exhPenalty;

  if (skill.overrideTotal !== undefined && !isNaN(skill.overrideTotal)) {
    return {
      total: skill.overrideTotal,
      abilityMod,
      trainingBonus,
      isOverridden: true,
    };
  }

  return {
    total: calculated,
    abilityMod,
    trainingBonus,
    isOverridden: false,
  };
}

/**
 * Cálculo total da Classe de Armadura (C.A.)
 */
export function calcACTotal(
  acBase: number,
  bonuses: ACBonus[],
  overrideAc?: number
): { total: number; bonusSum: number; isOverridden: boolean } {
  const activeBonuses = bonuses.filter((b) => b.active);
  const bonusSum = activeBonuses.reduce((acc, b) => acc + (b.value || 0), 0);
  const calculated = acBase + bonusSum;

  if (overrideAc !== undefined && !isNaN(overrideAc)) {
    return {
      total: overrideAc,
      bonusSum,
      isOverridden: true,
    };
  }

  return {
    total: calculated,
    bonusSum,
    isOverridden: false,
  };
}

/**
 * CD de Salvaguarda de Magia: 8 + Bônus de Proficiência + Modificador de Conjuração
 */
export function calcSpellSaveDC(
  spellcastingAbility: AbilityName | '',
  abilities: Record<AbilityName, AbilityScore>,
  profBonus: number,
  overrideDc?: number
): { dc: number; isOverridden: boolean } {
  if (overrideDc !== undefined && !isNaN(overrideDc)) {
    return { dc: overrideDc, isOverridden: true };
  }
  if (!spellcastingAbility) {
    return { dc: 0, isOverridden: false };
  }
  const abilityScore = abilities[spellcastingAbility]?.value ?? 0;
  if (abilityScore === 0 && profBonus === 0) {
    return { dc: 0, isOverridden: false };
  }
  const mod = calcAbilityModifier(abilityScore, abilities[spellcastingAbility]?.overrideModifier);
  return { dc: 8 + profBonus + mod, isOverridden: false };
}

/**
 * Bônus de Ataque Mágico: Bônus de Proficiência + Modificador de Conjuração
 */
export function calcSpellAttackMod(
  spellcastingAbility: AbilityName | '',
  abilities: Record<AbilityName, AbilityScore>,
  profBonus: number,
  overrideAtk?: number
): { mod: number; isOverridden: boolean } {
  if (overrideAtk !== undefined && !isNaN(overrideAtk)) {
    return { mod: overrideAtk, isOverridden: true };
  }
  if (!spellcastingAbility) {
    return { mod: 0, isOverridden: false };
  }
  const abilityScore = abilities[spellcastingAbility]?.value ?? 0;
  if (abilityScore === 0 && profBonus === 0) {
    return { mod: 0, isOverridden: false };
  }
  const abilityMod = calcAbilityModifier(abilityScore, abilities[spellcastingAbility]?.overrideModifier);
  return { mod: profBonus + abilityMod, isOverridden: false };
}

/**
 * Aplicação de Dano de acordo com as regras abertas (SRD 5.2):
 */
export function applyDamageRule(
  currentHp: number,
  tempHpActive: boolean,
  tempHpCurrent: number,
  damageAmount: number
): {
  newCurrentHp: number;
  newTempHpActive: boolean;
  newTempHpCurrent: number;
  tempHpAbsorbed: number;
  currentHpDamage: number;
} {
  const dmg = Math.max(0, damageAmount);
  if (dmg === 0) {
    return {
      newCurrentHp: currentHp,
      newTempHpActive: tempHpActive,
      newTempHpCurrent: tempHpCurrent,
      tempHpAbsorbed: 0,
      currentHpDamage: 0,
    };
  }

  if (tempHpActive && tempHpCurrent > 0) {
    if (dmg < tempHpCurrent) {
      return {
        newCurrentHp: currentHp,
        newTempHpActive: true,
        newTempHpCurrent: tempHpCurrent - dmg,
        tempHpAbsorbed: dmg,
        currentHpDamage: 0,
      };
    } else {
      const absorbed = tempHpCurrent;
      const excessDamage = dmg - tempHpCurrent;
      return {
        newCurrentHp: Math.max(0, currentHp - excessDamage),
        newTempHpActive: false,
        newTempHpCurrent: 0,
        tempHpAbsorbed: absorbed,
        currentHpDamage: excessDamage,
      };
    }
  }

  return {
    newCurrentHp: Math.max(0, currentHp - dmg),
    newTempHpActive: tempHpActive,
    newTempHpCurrent: tempHpCurrent,
    tempHpAbsorbed: 0,
    currentHpDamage: dmg,
  };
}

/**
 * Aplicação de Cura (não zera o PV caso hpMax ainda esteja em 0)
 */
export function applyHealingRule(currentHp: number, maxHp: number, healAmount: number): number {
  const heal = Math.max(0, healAmount);
  if (maxHp <= 0) {
    return currentHp + heal;
  }
  return Math.min(maxHp, currentHp + heal);
}

/**
 * Cálculo de Salvaguarda (Teste de Resistência) por atributo
 */
export function calcSavingThrowTotal(
  ability: AbilityScore | undefined,
  entry: SavingThrowEntry | undefined,
  profBonus: number,
  options?: D20CalcOptions
): { total: number; proficient: boolean; isOverridden: boolean } {
  const mod = calcAbilityModifier(ability?.value ?? 0, ability?.overrideModifier);
  const proficient = !!entry?.proficient;
  if (entry?.override !== undefined && !isNaN(entry.override)) {
    return { total: entry.override, proficient, isOverridden: true };
  }
  const exhPenalty = calcExhaustionD20Penalty(options?.exhaustionLevel);
  return {
    total: mod + (proficient ? profBonus : 0) + exhPenalty,
    proficient,
    isOverridden: false,
  };
}

/**
 * Iniciativa (Modificador de Destreza + Alerta 2024 + Exaustão ou ajuste manual)
 */
export function calcInitiativeTotal(
  abilities: Record<AbilityName, AbilityScore>,
  override?: number,
  options?: D20CalcOptions
): { total: number; isOverridden: boolean } {
  if (override !== undefined && !isNaN(override)) {
    return { total: override, isOverridden: true };
  }
  const des = abilities.DES;
  const dexMod = calcAbilityModifier(des?.value ?? 0, des?.overrideModifier);
  const alertBonus = options?.alertFeat ? options.profBonus || 0 : 0;
  const exhPenalty = calcExhaustionD20Penalty(options?.exhaustionLevel);
  return {
    total: dexMod + alertBonus + exhPenalty,
    isOverridden: false,
  };
}

/**
 * Percepção Passiva: 10 + Perícia Percepção (ou ajuste manual)
 */
export function calcPassivePerception(
  skills: SkillDefinition[],
  abilities: Record<AbilityName, AbilityScore>,
  profBonus: number,
  override?: number,
  options?: D20CalcOptions
): { total: number; isOverridden: boolean } {
  if (override !== undefined && !isNaN(override)) {
    return { total: override, isOverridden: true };
  }
  const perception = skills.find((s) => s.id === 'percepcao');
  const sabScore = abilities.SAB?.value ?? 0;
  const sabOverride = abilities.SAB?.overrideModifier;
  const hasInput =
    sabScore > 0 ||
    sabOverride !== undefined ||
    profBonus > 0 ||
    Boolean(
      perception &&
        (perception.proficiency !== 'none' ||
          (perception.extraBonus || 0) !== 0 ||
          perception.overrideTotal !== undefined)
    );
  if (!hasInput) {
    return { total: 0, isOverridden: false };
  }
  const percBonus = perception ? calcSkillTotal(perception, abilities, profBonus, options).total : 0;
  return { total: 10 + percBonus, isOverridden: false };
}

/**
 * Soma peso total do inventário (peso * quantidade)
 */
export function calcInventoryTotalWeight(inventory: InventoryItem[]): number {
  const sum = inventory.reduce(
    (acc, item) => acc + Math.max(0, item.weight || 0) * Math.max(0, item.quantity || 0),
    0
  );
  return Math.round(sum * 100) / 100;
}

/**
 * Rola dados com suporte a Normal, Vantagem (2d20↑) e Desvantagem (2d20↓)
 */
export function rollDiceWithMode(
  dieSides = 20,
  mode: RollMode = 'normal'
): { chosen: number; rolls: number[] } {
  const r1 = Math.floor(Math.random() * dieSides) + 1;
  if (dieSides !== 20 || mode === 'normal') {
    return { chosen: r1, rolls: [r1] };
  }
  const r2 = Math.floor(Math.random() * 20) + 1;
  const chosen = mode === 'advantage' ? Math.max(r1, r2) : Math.min(r1, r2);
  return { chosen, rolls: [r1, r2] };
}

export function recoverFeaturesForRest(
  features: StructuredFeature[] | undefined,
  restType: 'short' | 'long'
): StructuredFeature[] {
  if (!features) return [];
  return features.map((f) => {
    if (f.maxUses <= 0) return f;
    if (restType === 'long') {
      if (f.recharge === 'short' || f.recharge === 'long' || f.recharge === 'short-one-long-all') {
        return { ...f, currentUses: f.maxUses };
      }
      return f;
    }
    if (f.recharge === 'short') {
      return { ...f, currentUses: f.maxUses };
    }
    if (f.recharge === 'short-one-long-all') {
      return { ...f, currentUses: Math.min(f.maxUses, f.currentUses + 1) };
    }
    return f;
  });
}

/**
 * Executa Descanso Curto (recupera espaços marcados como Pacto/Curto, cargas curtas e opcionalmente gasta 1 Dado de Vida)
 */
export function executeShortRest(
  sheet: CharacterSheet,
  options?: { spendHitDie?: boolean }
): { updatedSheet: CharacterSheet; healedFromHitDie: number; spentDieRoll?: number } {
  const newSlots = { ...sheet.spellSlots };
  Object.keys(newSlots).forEach((circleKey) => {
    const c = Number(circleKey);
    if (newSlots[c]?.shortRest) {
      newSlots[c] = { ...newSlots[c], used: 0 };
    }
  });

  const hitDice = sheet.hitDice || { total: sheet.profile.level || 0, used: 0, die: 8 };
  let nextHitDice = { ...hitDice };
  let nextHp = sheet.hpCurrent;
  let healedFromHitDie = 0;
  let spentDieRoll: number | undefined;

  if (options?.spendHitDie && hitDice.total > hitDice.used) {
    spentDieRoll = Math.floor(Math.random() * hitDice.die) + 1;
    const conMod = calcAbilityModifier(sheet.abilities.CON?.value ?? 0, sheet.abilities.CON?.overrideModifier);
    healedFromHitDie = Math.max(1, spentDieRoll + conMod);
    nextHp = applyHealingRule(sheet.hpCurrent, sheet.hpMax, healedFromHitDie);
    nextHitDice = { ...hitDice, used: hitDice.used + 1 };
  }

  return {
    updatedSheet: {
      ...sheet,
      hpCurrent: nextHp,
      hitDice: nextHitDice,
      deathSaves: nextHp > 0 ? { successes: 0, failures: 0 } : sheet.deathSaves,
      spellSlots: newSlots,
      features: recoverFeaturesForRest(sheet.features, 'short'),
      updatedAt: Date.now(),
    },
    healedFromHitDie,
    spentDieRoll,
  };
}

/**
 * Executa Descanso Longo (Long Rest 2024): restaura PV, espaços, cargas longas, testes de morte, metade dos Dados de Vida e reduz Exaustão em 1 nível
 */
export function executeLongRest(sheet: CharacterSheet): CharacterSheet {
  const newSlots = { ...sheet.spellSlots };
  Object.keys(newSlots).forEach((circleKey) => {
    const c = Number(circleKey);
    newSlots[c] = {
      ...newSlots[c],
      used: 0,
    };
  });

  const currentHitDice = sheet.hitDice || { total: sheet.profile.level || 0, used: 0, die: 8 };
  const recovered = currentHitDice.total > 0 ? Math.max(1, Math.floor(currentHitDice.total / 2)) : 0;
  const nextExhaustion = Math.max(0, (sheet.exhaustionLevel || 0) - 1);

  let nextPools = sheet.hitDicePools;
  if (sheet.hitDicePools && sheet.hitDicePools.length > 0) {
    const totalAllPools = sheet.hitDicePools.reduce((sum, p) => sum + p.total, 0);
    let budget = totalAllPools > 0 ? Math.max(1, Math.floor(totalAllPools / 2)) : 0;
    // Recupera primeiro os dados maiores (d12 -> d10 -> d8 -> d6)
    const order = [...sheet.hitDicePools]
      .map((p, idx) => ({ p, idx }))
      .sort((a, b) => b.p.die - a.p.die);
    const updated = sheet.hitDicePools.map((p) => ({ ...p }));
    for (const { idx } of order) {
      if (budget <= 0) break;
      const take = Math.min(updated[idx].used, budget);
      updated[idx].used -= take;
      budget -= take;
    }
    nextPools = updated;
  }

  return {
    ...sheet,
    hpCurrent: sheet.hpMax,
    hitDice: nextPools && nextPools.length > 0
      ? { ...nextPools[0] }
      : {
          ...currentHitDice,
          used: Math.max(0, currentHitDice.used - recovered),
        },
    hitDicePools: nextPools,
    deathSaves: { successes: 0, failures: 0 },
    exhaustionLevel: nextExhaustion,
    spellSlots: newSlots,
    features: recoverFeaturesForRest(sheet.features, 'long'),
    updatedAt: Date.now(),
  };
}

/**
 * Calcula CA base automática pela fórmula selecionada (regras SRD 5.2 / 2024)
 */
export function calcAutoBaseAC(
  abilities: Record<AbilityName, AbilityScore>,
  formula: AcFormulaType,
  options?: { shieldEquipped?: boolean; armorBaseAc?: number }
): number {
  const dex = calcAbilityModifier(abilities.DES?.value ?? 10, abilities.DES?.overrideModifier);
  const con = calcAbilityModifier(abilities.CON?.value ?? 10, abilities.CON?.overrideModifier);
  const sab = calcAbilityModifier(abilities.SAB?.value ?? 10, abilities.SAB?.overrideModifier);
  const car = calcAbilityModifier(abilities.CAR?.value ?? 10, abilities.CAR?.overrideModifier);
  const shield = options?.shieldEquipped ? 2 : 0;

  switch (formula) {
    case 'unarmored':
      return 10 + dex + shield;
    case 'light':
      return (options?.armorBaseAc || 11) + dex + shield;
    case 'medium':
      return (options?.armorBaseAc || 14) + Math.min(2, dex) + shield;
    case 'heavy':
      return (options?.armorBaseAc || 16) + shield;
    case 'barbarian':
      return 10 + dex + con + shield;
    case 'monk':
      return 10 + dex + sab; // Monge 2024 não usa escudo com Defesa sem Armadura
    case 'draconic':
      return 10 + dex + car + shield; // Feiticeiro Dracônico 2024: 10 + DES + CAR
    default:
      return 10 + dex + shield;
  }
}

/**
 * Calcula PV máximos recomendados pelas regras abertas do SRD 5.2 (2024)
 */
export function calcRecommendedMaxHp(
  className: string,
  level: number,
  conMod: number,
  options?: {
    toughFeat?: boolean;
    draconicResilience?: boolean;
    dwarfToughness?: boolean;
    hitDie?: 6 | 8 | 10 | 12;
  }
): number {
  const lvl = Math.max(1, Math.min(20, Math.floor(level || 1)));
  const srdClass = findSrdClassByName(className);
  const hitDie = options?.hitDie ?? srdClass?.hitDie ?? 8;
  const fixedGain = srdClass?.fixedHpGain ?? (hitDie / 2 + 1);

  const lv1Hp = Math.max(1, hitDie + conMod);
  const higherLevelsHp = Math.max(0, lvl - 1) * Math.max(1, fixedGain + conMod);
  let bonus = 0;

  if (options?.toughFeat) bonus += lvl * 2;
  if (options?.dwarfToughness) bonus += lvl;
  if (options?.draconicResilience && lvl >= 3) bonus += 3 + Math.max(0, lvl - 3);

  return Math.max(1, lv1Hp + higherLevelsHp + bonus);
}

/**
 * Agrupa Dados de Vida por tipo de dado para personagens multiclasse (ex: 5d10 + 2d8).
 */
export function buildMulticlassHitDicePools(classes: CharacterClassEntry[]): HitDiceState[] {
  const byDie = new Map<6 | 8 | 10 | 12, number>();
  for (const cls of classes) {
    const lv = Math.max(1, Math.min(20, Math.floor(cls.level || 1)));
    byDie.set(cls.hitDie, (byDie.get(cls.hitDie) || 0) + lv);
  }
  const pools: HitDiceState[] = [];
  for (const [die, total] of byDie.entries()) {
    pools.push({ total, used: 0, die });
  }
  return pools;
}

/**
 * Calcula PV máximos recomendados considerando todas as classes em multiclasse.
 * A 1ª classe recebe dado cheio no nível 1; os demais níveis recebem média fixa (d/2 + 1).
 */
export function calcMulticlassMaxHp(
  classes: CharacterClassEntry[],
  conMod: number,
  options?: {
    toughFeat?: boolean;
    dwarfToughness?: boolean;
  }
): number {
  if (classes.length === 0) return Math.max(1, 8 + conMod);
  let totalHp = 0;
  let totalLevel = 0;

  classes.forEach((cls, idx) => {
    const lv = Math.max(1, Math.min(20, Math.floor(cls.level || 1)));
    totalLevel += lv;
    const srdClass = findSrdClassByName(cls.className);
    const die = cls.hitDie || srdClass?.hitDie || 8;
    const fixedGain = srdClass?.fixedHpGain ?? (die / 2 + 1);

    if (idx === 0) {
      totalHp += Math.max(1, die + conMod);
      totalHp += Math.max(0, lv - 1) * Math.max(1, fixedGain + conMod);
    } else {
      totalHp += lv * Math.max(1, fixedGain + conMod);
    }

    // Feiticeiro Dracônico (+1 PV por nível de Feiticeiro a partir do Nv 3)
    const isDraconic =
      (srdClass?.id === 'feiticeiro' || cls.className.toLowerCase().includes('feiticeiro')) &&
      lv >= 3 &&
      (cls.subclass || '').toLowerCase().includes('dracôn');
    if (isDraconic) {
      totalHp += lv;
    }
  });

  if (options?.toughFeat) totalHp += totalLevel * 2;
  if (options?.dwarfToughness) totalHp += totalLevel;

  return Math.max(1, totalHp);
}

export interface RolledHpLevelEntry {
  className: string;
  die: 6 | 8 | 10 | 12;
  rolled: number;
  isFirstLevel: boolean;
}

/**
 * Rola os Dados de Vida nível a nível (nível 1 da classe inicial sempre cheio; níveis seguintes 1dX).
 */
export function rollMulticlassHpDice(classes: CharacterClassEntry[]): RolledHpLevelEntry[] {
  const entries: RolledHpLevelEntry[] = [];
  classes.forEach((cls, cIdx) => {
    const lv = Math.max(1, Math.min(20, Math.floor(cls.level || 1)));
    for (let i = 0; i < lv; i++) {
      const isFirst = cIdx === 0 && i === 0;
      entries.push({
        className: cls.className,
        die: cls.hitDie,
        rolled: isFirst ? cls.hitDie : Math.floor(Math.random() * cls.hitDie) + 1,
        isFirstLevel: isFirst,
      });
    }
  });
  return entries;
}

/**
 * Calcula espaços de magia combinados para multiclasse (SRD 5.2 / 2024):
 * - Conjuradores completos somam nível inteiro;
 * - Meio-conjuradores somam metade arredondada para cima (regra 2024);
 * - Conjuradores 1/3 somam um terço arredondado para baixo;
 * - Magia de Pacto (Bruxo) soma seus espaços separadamente no círculo correspondente.
 */
export function buildMulticlassSpellSlots(
  classes: CharacterClassEntry[]
): Record<number, SpellSlotLevel> | null {
  if (classes.length === 0) return null;

  const resolved = classes.map((cls) => {
    const srd = findSrdClassByName(cls.className);
    const lv = Math.max(1, Math.min(20, Math.floor(cls.level || 1)));
    let casterType = cls.casterType;
    if (!casterType) {
      if (srd) {
        casterType =
          lv >= 3 && isThirdCasterSubclass(srd.name, cls.subclass)
            ? 'third'
            : srd.casterType;
      } else {
        casterType = 'none';
      }
    }
    return { lv, casterType };
  });

  const nonPact = resolved.filter((r) => r.casterType !== 'none' && r.casterType !== 'pact');
  const pactClasses = resolved.filter((r) => r.casterType === 'pact');

  if (nonPact.length === 0 && pactClasses.length === 0) return null;

  const combined: Record<number, SpellSlotLevel> = {};
  for (let c = 1; c <= 9; c++) {
    combined[c] = { circle: c, total: 0, used: 0, shortRest: false };
  }

  if (nonPact.length === 1) {
    const single = buildSpellSlotsByProgression(nonPact[0].casterType, nonPact[0].lv);
    if (single) {
      for (let c = 1; c <= 9; c++) {
        combined[c] = { ...single[c] };
      }
    }
  } else if (nonPact.length > 1) {
    let effectiveLevel = 0;
    for (const r of nonPact) {
      if (r.casterType === 'full') effectiveLevel += r.lv;
      else if (r.casterType === 'half') effectiveLevel += Math.ceil(r.lv / 2);
      else if (r.casterType === 'third') effectiveLevel += Math.floor(r.lv / 3);
    }
    if (effectiveLevel > 0) {
      const fullSlots = buildSpellSlotsByProgression('full', Math.min(20, effectiveLevel));
      if (fullSlots) {
        for (let c = 1; c <= 9; c++) {
          combined[c] = { ...fullSlots[c] };
        }
      }
    }
  }

  // Magia de Pacto (Bruxo) soma seus espaços no círculo do pacto
  for (const p of pactClasses) {
    const pactSlots = buildSpellSlotsByProgression('pact', p.lv);
    if (!pactSlots) continue;
    for (let c = 1; c <= 9; c++) {
      if (pactSlots[c].total > 0) {
        const hadStandard = combined[c].total > 0;
        combined[c] = {
          circle: c,
          total: combined[c].total + pactSlots[c].total,
          used: 0,
          shortRest: !hadStandard,
        };
      }
    }
  }

  return combined;
}

export function formatClassSummary(classes: CharacterClassEntry[]): string {
  if (classes.length === 0) return '';
  if (classes.length === 1) return classes[0].className;
  return classes.map((c) => `${c.className} ${c.level}`).join(' / ');
}

export function buildSpellSlotsByProgression(
  casterType: 'none' | 'full' | 'half' | 'pact' | 'third',
  level: number
): Record<number, SpellSlotLevel> | null {
  if (casterType === 'none') return null;
  const idx = Math.max(0, Math.min(19, Math.floor((level || 1) - 1)));
  const result: Record<number, SpellSlotLevel> = {};

  for (let c = 1; c <= 9; c++) {
    result[c] = { circle: c, total: 0, used: 0, shortRest: false };
  }

  if (casterType === 'pact') {
    const pact = PACT_MAGIC_SLOTS_2024[idx];
    result[pact.circle] = {
      circle: pact.circle,
      total: pact.slots,
      used: 0,
      shortRest: true,
    };
    return result;
  }

  const row =
    casterType === 'third'
      ? THIRD_CASTER_SLOTS_2024[idx]
      : casterType === 'full'
        ? FULL_CASTER_SLOTS[idx]
        : HALF_CASTER_SLOTS_2024[idx];

  for (let c = 1; c <= 9; c++) {
    result[c] = {
      circle: c,
      total: row[c - 1] ?? 0,
      used: 0,
      shortRest: false,
    };
  }
  return result;
}

/**
 * Constrói os espaços de magia do nível 1..20 (2024: Paladino e Guardião começam no Nível 1; Bruxo usa Pacto; 1/3 conjuradores no Nv 3)
 */
export function buildSpellSlotsForClassAndLevel(
  className: string,
  level: number,
  subclass?: string,
  forceThirdCaster?: boolean
): Record<number, SpellSlotLevel> | null {
  const srdClass = findSrdClassByName(className);
  const isThird = Boolean(forceThirdCaster) || isThirdCasterSubclass(className, subclass);
  if (!srdClass || (srdClass.casterType === 'none' && !isThird)) {
    return null;
  }
  return buildSpellSlotsByProgression(isThird ? 'third' : srdClass.casterType, level);
}

export function getPreparedSpellsCap(
  className: string,
  level: number,
  subclass?: string,
  forceThirdCaster?: boolean
): number | null {
  const srdClass = findSrdClassByName(className);
  if (!srdClass?.preparedCountByLevel) return null;
  if (
    srdClass.casterType === 'none' &&
    !forceThirdCaster &&
    !isThirdCasterSubclass(className, subclass)
  ) {
    return null;
  }
  const idx = Math.max(0, Math.min(19, Math.floor((level || 1) - 1)));
  const cap = srdClass.preparedCountByLevel[idx] ?? null;
  return cap && cap > 0 ? cap : null;
}

export function calcPointBuySpent(scores: Record<AbilityName, number>): {
  spent: number;
  remaining: number;
  valid: boolean;
} {
  let spent = 0;
  let valid = true;
  (Object.keys(scores) as AbilityName[]).forEach((k) => {
    const val = scores[k];
    if (val < 8 || val > 15 || POINT_BUY_COSTS[val] === undefined) {
      valid = false;
    } else {
      spent += POINT_BUY_COSTS[val];
    }
  });
  return {
    spent,
    remaining: POINT_BUY_BUDGET - spent,
    valid: valid && spent <= POINT_BUY_BUDGET,
  };
}

export function rollFourD6DropLowest(): number[] {
  const rolls: number[] = [];
  for (let i = 0; i < 6; i++) {
    const dice = [1, 2, 3, 4].map(() => Math.floor(Math.random() * 6) + 1);
    dice.sort((a, b) => a - b);
    rolls.push(dice[1] + dice[2] + dice[3]);
  }
  return rolls.sort((a, b) => b - a);
}

export function getLevelForXp(xp: number): number {
  const safeXp = Math.max(0, xp || 0);
  let matched = 1;
  for (let lvl = 1; lvl <= 20; lvl++) {
    if (safeXp >= (XP_BY_LEVEL[lvl] ?? Infinity)) {
      matched = lvl;
    }
  }
  return matched;
}

export function getNextLevelXp(level: number): number | null {
  if (level >= 20) return null;
  return XP_BY_LEVEL[Math.max(2, level + 1)] ?? null;
}

export function calcAttunedCount(inventory: InventoryItem[]): number {
  return inventory.filter((item) => item.attuned).length;
}

export interface FeaturePreviewResult {
  formulaLabel: string;
  flatTotal: number;
  attackBonus: number;
  saveDc: number;
  min: number;
  max: number;
  avg: number;
}

/**
 * Calcula ao vivo a fórmula numérica e faixa de resultado de uma habilidade estruturada.
 */
export function calcFeaturePreview(
  feature: StructuredFeature,
  sheet: CharacterSheet
): FeaturePreviewResult {
  const lvl = Math.max(0, sheet.profile.level || 0);
  const profBonus = calcProficiencyBonus(lvl, sheet.overrideProficiencyBonus);
  const exhPenalty = calcExhaustionD20Penalty(sheet.exhaustionLevel);

  const abMod =
    feature.abilityMod && feature.abilityMod !== 'none'
      ? calcAbilityModifier(
          sheet.abilities[feature.abilityMod]?.value ?? 0,
          sheet.abilities[feature.abilityMod]?.overrideModifier
        )
      : 0;

  const isSave = feature.effectType === 'save-cd';
  const flatDamageBonus =
    (feature.flatBonus || 0) +
    (!isSave ? abMod : 0) +
    (feature.addLevel ? lvl : 0) +
    (feature.effectType !== 'attack' && !isSave && feature.addProficiency ? profBonus : 0);

  const attackBonus =
    abMod +
    (feature.addProficiency ? profBonus : 0) +
    exhPenalty;

  const saveDc =
    8 +
    abMod +
    (feature.addProficiency ? profBonus : 0) +
    (feature.saveDcBonus || 0);

  const diceCount = Math.max(0, Math.floor(feature.diceCount || 0));
  const diceSides = feature.diceSides || 0;
  const hasDice = diceCount > 0 && diceSides > 0;

  if (feature.effectType === 'ac-buff') {
    const acVal = feature.acBonusValue ?? 2;
    return {
      formulaLabel: `${acVal >= 0 ? '+' : ''}${acVal} C.A.`,
      flatTotal: acVal,
      attackBonus: 0,
      saveDc: 0,
      min: acVal,
      max: acVal,
      avg: acVal,
    };
  }

  if (feature.effectType === 'pool-heal') {
    return {
      formulaLabel: `Reserva ${feature.currentUses}/${feature.maxUses} PV`,
      flatTotal: feature.currentUses,
      attackBonus: 0,
      saveDc: 0,
      min: 1,
      max: feature.currentUses,
      avg: Math.min(5, feature.currentUses),
    };
  }

  const diceText = hasDice ? `${diceCount}d${diceSides}` : '';
  const signPart =
    flatDamageBonus === 0
      ? ''
      : hasDice
        ? flatDamageBonus > 0
          ? ` + ${flatDamageBonus}`
          : ` − ${Math.abs(flatDamageBonus)}`
        : `${flatDamageBonus}`;
  const formulaLabel = `${diceText}${signPart}`.trim() || '0';

  const min = hasDice ? diceCount + flatDamageBonus : flatDamageBonus;
  const max = hasDice ? diceCount * diceSides + flatDamageBonus : flatDamageBonus;
  const avg = hasDice
    ? Math.floor(diceCount * ((diceSides + 1) / 2)) + flatDamageBonus
    : flatDamageBonus;

  return {
    formulaLabel,
    flatTotal: flatDamageBonus,
    attackBonus,
    saveDc,
    min,
    max,
    avg,
  };
}

/**
 * Executa uma habilidade estruturada e aplica automaticamente seu efeito na ficha (PV, Vida Temp., C.A., cargas ou rolagem).
 */
export function executeStructuredFeature(
  sheet: CharacterSheet,
  featureId: string,
  options?: { poolAmount?: number; useFixedAverage?: boolean; mode?: RollMode }
): {
  updatedSheet: CharacterSheet;
  summaryText: string;
  rollResult?: RollResult;
  hpDelta?: number;
  tempHpApplied?: number;
} {
  const features = sheet.features || [];
  const target = features.find((f) => f.id === featureId);
  if (!target) {
    return { updatedSheet: sheet, summaryText: 'Habilidade não encontrada.' };
  }

  if (target.maxUses > 0 && target.currentUses <= 0 && target.effectType !== 'ac-buff') {
    return { updatedSheet: sheet, summaryText: `"${target.name}" sem cargas restantes.` };
  }

  const preview = calcFeaturePreview(target, sheet);
  const diceCount = Math.max(0, Math.floor(target.diceCount || 0));
  const diceSides = target.diceSides || 0;

  const rollMany = (count: number, sides: number) => {
    const out: number[] = [];
    for (let i = 0; i < count; i++) {
      out.push(Math.floor(Math.random() * sides) + 1);
    }
    return out;
  };

  if (target.effectType === 'ac-buff') {
    const nextActive = !target.acBuffActive;
    const bonusId = `feat_ac_${target.id}`;
    const acVal = target.acBonusValue ?? 2;
    const nextBonuses = sheet.acBonuses.filter((b) => b.id !== bonusId);
    if (nextActive) {
      nextBonuses.push({ id: bonusId, name: target.name, value: acVal, active: true });
    }
    const consumeUse = nextActive && target.maxUses > 0 ? Math.max(0, target.currentUses - 1) : target.currentUses;
    const nextFeatures = features.map((f) =>
      f.id === target.id ? { ...f, acBuffActive: nextActive, currentUses: consumeUse } : f
    );
    return {
      updatedSheet: {
        ...sheet,
        acBonuses: nextBonuses,
        features: nextFeatures,
        updatedAt: Date.now(),
      },
      summaryText: nextActive
        ? `${target.name} ativado (${acVal >= 0 ? '+' : ''}${acVal} C.A.).`
        : `${target.name} desativado da C.A.`,
    };
  }

  if (target.effectType === 'pool-heal') {
    const spend = Math.max(1, Math.min(target.currentUses, Math.floor(options?.poolAmount ?? 5)));
    const nextHp = applyHealingRule(sheet.hpCurrent, sheet.hpMax, spend);
    const healed = nextHp - sheet.hpCurrent;
    const nextFeatures = features.map((f) =>
      f.id === target.id ? { ...f, currentUses: Math.max(0, f.currentUses - spend) } : f
    );
    return {
      updatedSheet: {
        ...sheet,
        hpCurrent: nextHp,
        deathSaves: nextHp > 0 ? { successes: 0, failures: 0 } : sheet.deathSaves,
        features: nextFeatures,
        updatedAt: Date.now(),
      },
      hpDelta: healed,
      summaryText: `${target.name}: +${healed} PV restaurados (${Math.max(0, target.currentUses - spend)} restantes na reserva).`,
    };
  }

  if (target.effectType === 'attack') {
    const mode = options?.mode || 'normal';
    const { chosen, rolls } = rollDiceWithMode(20, mode);
    const isNat20 = chosen === 20;
    const isNat1 = chosen === 1;
    const totalDice = isNat20 ? diceCount * 2 : diceCount;
    const dmgRolls = totalDice > 0 && diceSides > 0 ? rollMany(totalDice, diceSides) : [];
    const dmgSum = dmgRolls.reduce((acc, v) => acc + v, 0) + preview.flatTotal;

    const nextFeatures =
      target.maxUses > 0
        ? features.map((f) =>
            f.id === target.id ? { ...f, currentUses: Math.max(0, f.currentUses - 1) } : f
          )
        : features;

    const abilityName: AbilityName | 'DADO' =
      target.abilityMod && target.abilityMod !== 'none' ? target.abilityMod : 'DADO';

    const rollResult: RollResult = {
      id: `roll_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      skillName: target.name,
      abilityName,
      naturalRoll: chosen,
      rolls,
      dieSides: 20,
      mode,
      rollKind: 'feature-attack',
      modifier: preview.attackBonus,
      total: chosen + preview.attackBonus,
      isNat20,
      isNat1,
      damageType: target.damageType,
      damageRoll:
        totalDice > 0 || preview.flatTotal !== 0
          ? {
              formula:
                isNat20 && totalDice > 0
                  ? `${totalDice}d${diceSides}${preview.flatTotal > 0 ? ` + ${preview.flatTotal}` : preview.flatTotal < 0 ? ` − ${Math.abs(preview.flatTotal)}` : ''}`
                  : preview.formulaLabel,
              rolls: dmgRolls,
              modifier: preview.flatTotal,
              total: Math.max(0, dmgSum),
              isCritical: isNat20,
            }
          : undefined,
      timestamp: Date.now(),
    };

    return {
      updatedSheet: {
        ...sheet,
        features: nextFeatures,
        updatedAt: Date.now(),
      },
      rollResult,
      summaryText: `${target.name}: acerto ${rollResult.total}${rollResult.damageRoll ? ` · dano ${rollResult.damageRoll.total}` : ''}.`,
    };
  }

  if (target.effectType === 'save-cd') {
    const saveRolls = diceCount > 0 && diceSides > 0 ? rollMany(diceCount, diceSides) : [];
    const totalEffect = Math.max(0, saveRolls.reduce((acc, v) => acc + v, 0) + preview.flatTotal);
    const nextFeatures =
      target.maxUses > 0
        ? features.map((f) =>
            f.id === target.id ? { ...f, currentUses: Math.max(0, f.currentUses - 1) } : f
          )
        : features;
    const saveTargetAbility = target.saveTargetAbility || 'DES';
    const rollResult: RollResult = {
      id: `roll_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      skillName: target.name,
      abilityName:
        target.abilityMod && target.abilityMod !== 'none' ? target.abilityMod : saveTargetAbility,
      naturalRoll: totalEffect,
      rolls: saveRolls,
      dieSides: diceSides || 6,
      mode: 'normal',
      rollKind: 'feature-save',
      modifier: preview.flatTotal,
      total: totalEffect,
      isNat20: false,
      isNat1: false,
      saveDc: preview.saveDc,
      saveTargetAbility,
      damageType: target.damageType,
      damageRoll:
        diceCount > 0 || preview.flatTotal !== 0
          ? {
              formula: preview.formulaLabel,
              rolls: saveRolls,
              modifier: preview.flatTotal,
              total: totalEffect,
            }
          : undefined,
      timestamp: Date.now(),
    };
    return {
      updatedSheet: {
        ...sheet,
        features: nextFeatures,
        updatedAt: Date.now(),
      },
      rollResult,
      summaryText: `${target.name}: CD ${preview.saveDc} (${saveTargetAbility})${diceCount > 0 ? ` · ${totalEffect}` : ''}.`,
    };
  }

  // Rolagem/Valor para 'heal', 'damage-self', 'temp-hp' e 'resource'
  const rolledDice = diceCount > 0 && diceSides > 0 ? rollMany(diceCount, diceSides) : [];
  const rolledTotal = Math.max(
    0,
    options?.useFixedAverage
      ? preview.avg
      : rolledDice.reduce((acc, v) => acc + v, 0) + preview.flatTotal
  );
  const diceDetail = rolledDice.length > 0 ? ` [${rolledDice.join('+')}]` : '';

  const nextFeatures =
    target.maxUses > 0
      ? features.map((f) =>
          f.id === target.id ? { ...f, currentUses: Math.max(0, f.currentUses - 1) } : f
        )
      : features;

  if (target.effectType === 'heal') {
    const nextHp = applyHealingRule(sheet.hpCurrent, sheet.hpMax, rolledTotal);
    const actualHeal = nextHp - sheet.hpCurrent;
    return {
      updatedSheet: {
        ...sheet,
        hpCurrent: nextHp,
        deathSaves: nextHp > 0 ? { successes: 0, failures: 0 } : sheet.deathSaves,
        features: nextFeatures,
        updatedAt: Date.now(),
      },
      hpDelta: actualHeal,
      summaryText: `${target.name}: +${actualHeal} PV curados (${preview.formulaLabel}${diceDetail} = ${rolledTotal}).`,
    };
  }

  if (target.effectType === 'damage-self') {
    const dmgRes = applyDamageRule(sheet.hpCurrent, sheet.tempHpActive, sheet.tempHpCurrent, rolledTotal);
    return {
      updatedSheet: {
        ...sheet,
        hpCurrent: dmgRes.newCurrentHp,
        tempHpActive: dmgRes.newTempHpActive,
        tempHpCurrent: dmgRes.newTempHpCurrent,
        features: nextFeatures,
        updatedAt: Date.now(),
      },
      hpDelta: -dmgRes.currentHpDamage,
      summaryText: `${target.name}: −${rolledTotal} PV sofridos (${preview.formulaLabel}${diceDetail}).`,
    };
  }

  if (target.effectType === 'temp-hp') {
    const finalTemp = Math.max(sheet.tempHpCurrent || 0, rolledTotal);
    return {
      updatedSheet: {
        ...sheet,
        tempHpActive: true,
        tempHpCurrent: finalTemp,
        features: nextFeatures,
        updatedAt: Date.now(),
      },
      tempHpApplied: finalTemp,
      summaryText: `${target.name}: ${finalTemp} PV Temporários ativos (${preview.formulaLabel}${diceDetail}).`,
    };
  }

  return {
    updatedSheet: {
      ...sheet,
      features: nextFeatures,
      updatedAt: Date.now(),
    },
    summaryText: `${target.name} utilizada${rolledTotal > 0 ? ` (${preview.formulaLabel}${diceDetail} = ${rolledTotal})` : ''}.`,
  };
}
