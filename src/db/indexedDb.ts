import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AbilityName,
  ActiveTab,
  CharacterSheet,
  MetaStore,
  SavingThrowEntry,
  SpellSlotLevel,
} from '../types/dnd';
import { createNewCharacterSheet } from '../constants/defaultSheet';

interface GrimoireDB extends DBSchema {
  sheets: {
    key: string;
    value: CharacterSheet;
    indexes: { 'by-updated': number };
  };
  meta: {
    key: string;
    value: MetaStore | string;
  };
}

const DB_NAME = 'dnd_grimoire_db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<GrimoireDB>> | null = null;

export function getDatabase(): Promise<IDBPDatabase<GrimoireDB>> {
  if (!dbPromise) {
    dbPromise = openDB<GrimoireDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('sheets')) {
          const sheetStore = db.createObjectStore('sheets', { keyPath: 'id' });
          sheetStore.createIndex('by-updated', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta');
        }
      },
    });
  }
  return dbPromise;
}

const VALID_TABS: ActiveTab[] = ['profile', 'attributes-skills', 'spells', 'inventory'];
const ABILITY_KEYS: AbilityName[] = ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'];

/**
 * Normaliza fichas antigas ou importadas contra o esquema atual para evitar erros de runtime
 * caso algum campo opcional ou aninhado esteja ausente no JSON.
 */
export function normalizeCharacterSheet(
  raw: Record<string, unknown>,
  options?: { preserveId?: boolean }
): CharacterSheet {
  const base = createNewCharacterSheet('');

  const rawId = typeof raw.id === 'string' && raw.id.trim() ? raw.id : base.id;
  const rawProfile = (raw.profile && typeof raw.profile === 'object' ? raw.profile : {}) as Record<
    string,
    unknown
  >;
  const rawAbilities = (raw.abilities && typeof raw.abilities === 'object'
    ? raw.abilities
    : {}) as Record<string, Record<string, unknown>>;
  const rawSaves = (raw.savingThrows && typeof raw.savingThrows === 'object'
    ? raw.savingThrows
    : {}) as Record<string, Partial<SavingThrowEntry>>;
  const rawSlots = (raw.spellSlots && typeof raw.spellSlots === 'object'
    ? raw.spellSlots
    : {}) as Record<string, Partial<SpellSlotLevel>>;
  const rawCurrencies = (raw.currencies && typeof raw.currencies === 'object'
    ? raw.currencies
    : {}) as Record<string, unknown>;
  const rawHitDice = (raw.hitDice && typeof raw.hitDice === 'object'
    ? raw.hitDice
    : {}) as Record<string, unknown>;
  const rawDeathSaves = (raw.deathSaves && typeof raw.deathSaves === 'object'
    ? raw.deathSaves
    : {}) as Record<string, unknown>;

  const abilities = { ...base.abilities };
  for (const key of ABILITY_KEYS) {
    const src = rawAbilities[key] || {};
    abilities[key] = {
      ...base.abilities[key],
      value: typeof src.value === 'number' && !isNaN(src.value) ? src.value : 0,
      overrideModifier:
        typeof src.overrideModifier === 'number' && !isNaN(src.overrideModifier)
          ? src.overrideModifier
          : undefined,
    };
  }

  const savingThrows = { ...base.savingThrows! };
  for (const key of ABILITY_KEYS) {
    const src = rawSaves[key];
    savingThrows[key] = {
      proficient: Boolean(src?.proficient),
      override:
        typeof src?.override === 'number' && !isNaN(src.override) ? src.override : undefined,
    };
  }

  const spellSlots = { ...base.spellSlots };
  for (let c = 1; c <= 9; c++) {
    const src = rawSlots[String(c)] || rawSlots[c as unknown as string];
    const total = typeof src?.total === 'number' && !isNaN(src.total) ? Math.max(0, src.total) : 0;
    const used =
      typeof src?.used === 'number' && !isNaN(src.used) ? Math.max(0, Math.min(total, src.used)) : 0;
    spellSlots[c] = {
      circle: c,
      total,
      used,
      shortRest: Boolean(src?.shortRest),
    };
  }

  const rawSkills = Array.isArray(raw.skills) ? raw.skills : base.skills;
  const skills = rawSkills.map((sk, idx) => {
    const s = (sk && typeof sk === 'object' ? sk : {}) as Record<string, unknown>;
    const ability = ABILITY_KEYS.includes(s.ability as AbilityName)
      ? (s.ability as AbilityName)
      : base.skills[idx]?.ability || 'FOR';
    const prof =
      s.proficiency === 'proficient' || s.proficiency === 'expert' ? s.proficiency : 'none';
    return {
      id: typeof s.id === 'string' && s.id ? s.id : base.skills[idx]?.id || `skill_${idx}`,
      name: typeof s.name === 'string' && s.name ? s.name : base.skills[idx]?.name || `Perícia ${idx + 1}`,
      ability,
      proficiency: prof as 'none' | 'proficient' | 'expert',
      extraBonus: typeof s.extraBonus === 'number' && !isNaN(s.extraBonus) ? s.extraBonus : 0,
      overrideTotal:
        typeof s.overrideTotal === 'number' && !isNaN(s.overrideTotal)
          ? s.overrideTotal
          : undefined,
    };
  });

  const dieSize = rawHitDice.die;
  const validDie: 6 | 8 | 10 | 12 =
    dieSize === 6 || dieSize === 8 || dieSize === 10 || dieSize === 12 ? dieSize : 8;
  const hdTotal =
    typeof rawHitDice.total === 'number' && !isNaN(rawHitDice.total)
      ? Math.max(0, rawHitDice.total)
      : 0;
  const hdUsed =
    typeof rawHitDice.used === 'number' && !isNaN(rawHitDice.used)
      ? Math.max(0, Math.min(hdTotal, rawHitDice.used))
      : 0;

  return {
    ...base,
    id: options?.preserveId ? rawId : base.id,
    schemaVersion: 1,
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : base.createdAt,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    profile: {
      name: typeof rawProfile.name === 'string' ? rawProfile.name : '',
      characterClass: typeof rawProfile.characterClass === 'string' ? rawProfile.characterClass : '',
      subclass: typeof rawProfile.subclass === 'string' ? rawProfile.subclass : undefined,
      race: typeof rawProfile.race === 'string' ? rawProfile.race : '',
      level: typeof rawProfile.level === 'number' && !isNaN(rawProfile.level) ? rawProfile.level : 0,
      xp: typeof rawProfile.xp === 'number' && !isNaN(rawProfile.xp) ? Math.max(0, rawProfile.xp) : undefined,
      age: typeof rawProfile.age === 'string' ? rawProfile.age : '',
      height: typeof rawProfile.height === 'string' ? rawProfile.height : '',
      appearance: typeof rawProfile.appearance === 'string' ? rawProfile.appearance : '',
      background: typeof rawProfile.background === 'string' ? rawProfile.background : '',
      originFeat: typeof rawProfile.originFeat === 'string' ? rawProfile.originFeat : undefined,
      feats: Array.isArray(rawProfile.feats)
        ? rawProfile.feats.filter((f): f is string => typeof f === 'string')
        : undefined,
      weaponMasteries: Array.isArray(rawProfile.weaponMasteries)
        ? rawProfile.weaponMasteries.filter((m): m is string => typeof m === 'string')
        : undefined,
      backstory: typeof rawProfile.backstory === 'string' ? rawProfile.backstory : '',
      portrait: typeof rawProfile.portrait === 'string' ? rawProfile.portrait : null,
    },
    overrideProficiencyBonus:
      typeof raw.overrideProficiencyBonus === 'number' && !isNaN(raw.overrideProficiencyBonus)
        ? raw.overrideProficiencyBonus
        : undefined,
    abilities,
    savingThrows,
    skills,
    initiativeOverride:
      typeof raw.initiativeOverride === 'number' && !isNaN(raw.initiativeOverride)
        ? raw.initiativeOverride
        : undefined,
    speed: typeof raw.speed === 'string' ? raw.speed : '',
    passivePerceptionOverride:
      typeof raw.passivePerceptionOverride === 'number' && !isNaN(raw.passivePerceptionOverride)
        ? raw.passivePerceptionOverride
        : undefined,
    hpCurrent: typeof raw.hpCurrent === 'number' && !isNaN(raw.hpCurrent) ? Math.max(0, raw.hpCurrent) : 0,
    hpMax: typeof raw.hpMax === 'number' && !isNaN(raw.hpMax) ? Math.max(0, raw.hpMax) : 0,
    tempHpActive: Boolean(raw.tempHpActive),
    tempHpCurrent:
      typeof raw.tempHpCurrent === 'number' && !isNaN(raw.tempHpCurrent)
        ? Math.max(0, raw.tempHpCurrent)
        : 0,
    hitDice: { total: hdTotal, used: hdUsed, die: validDie },
    deathSaves: {
      successes:
        typeof rawDeathSaves.successes === 'number'
          ? Math.max(0, Math.min(3, rawDeathSaves.successes))
          : 0,
      failures:
        typeof rawDeathSaves.failures === 'number'
          ? Math.max(0, Math.min(3, rawDeathSaves.failures))
          : 0,
    },
    exhaustionLevel:
      typeof raw.exhaustionLevel === 'number' && !isNaN(raw.exhaustionLevel)
        ? Math.max(0, Math.min(6, Math.floor(raw.exhaustionLevel)))
        : 0,
    heroicInspiration: Boolean(raw.heroicInspiration),
    acBase: typeof raw.acBase === 'number' && !isNaN(raw.acBase) ? Math.max(0, raw.acBase) : 0,
    acFormula:
      raw.acFormula === 'custom' ||
      raw.acFormula === 'unarmored' ||
      raw.acFormula === 'light' ||
      raw.acFormula === 'medium' ||
      raw.acFormula === 'heavy' ||
      raw.acFormula === 'barbarian' ||
      raw.acFormula === 'monk' ||
      raw.acFormula === 'draconic'
        ? raw.acFormula
        : undefined,
    shieldEquipped: Boolean(raw.shieldEquipped),
    heavyArmorMinStr:
      typeof raw.heavyArmorMinStr === 'number' && !isNaN(raw.heavyArmorMinStr)
        ? raw.heavyArmorMinStr
        : undefined,
    acBonuses: Array.isArray(raw.acBonuses)
      ? raw.acBonuses.filter((b) => b && typeof b === 'object')
      : [],
    overrideAc:
      typeof raw.overrideAc === 'number' && !isNaN(raw.overrideAc) ? raw.overrideAc : undefined,
    spellcastingAbility:
      raw.spellcastingAbility === 'INT' ||
      raw.spellcastingAbility === 'SAB' ||
      raw.spellcastingAbility === 'CAR'
        ? raw.spellcastingAbility
        : 'INT',
    overrideSpellSaveDc:
      typeof raw.overrideSpellSaveDc === 'number' && !isNaN(raw.overrideSpellSaveDc)
        ? raw.overrideSpellSaveDc
        : undefined,
    overrideSpellAttackMod:
      typeof raw.overrideSpellAttackMod === 'number' && !isNaN(raw.overrideSpellAttackMod)
        ? raw.overrideSpellAttackMod
        : undefined,
    concentratingOn:
      typeof raw.concentratingOn === 'string' && raw.concentratingOn.trim()
        ? raw.concentratingOn
        : undefined,
    spellSlots,
    spells: Array.isArray(raw.spells)
      ? raw.spells.filter((sp) => sp && typeof sp === 'object')
      : [],
    inventory: Array.isArray(raw.inventory)
      ? raw.inventory.filter((it) => it && typeof it === 'object')
      : [],
    currencies: {
      po: typeof rawCurrencies.po === 'number' && !isNaN(rawCurrencies.po) ? Math.max(0, rawCurrencies.po) : 0,
      pp: typeof rawCurrencies.pp === 'number' && !isNaN(rawCurrencies.pp) ? Math.max(0, rawCurrencies.pp) : 0,
      pc: typeof rawCurrencies.pc === 'number' && !isNaN(rawCurrencies.pc) ? Math.max(0, rawCurrencies.pc) : 0,
    },
  };
}

export async function initStorage(): Promise<{
  sheets: CharacterSheet[];
  activeSheetId: string;
  theme: 'editorial-light' | 'gothic-dark';
  activeTab: ActiveTab;
}> {
  const db = await getDatabase();
  const rawSheets = await db.getAll('sheets');
  const meta = (await db.get('meta', 'global_meta')) as MetaStore | undefined;

  let activeSheetId = meta?.activeSheetId;
  const theme = meta?.theme || 'editorial-light';
  const savedTab = meta?.activeTab && VALID_TABS.includes(meta.activeTab) ? meta.activeTab : undefined;

  // Remove qualquer ficha remanescente do mock anterior de Valerius e normaliza fichas existentes
  let allSheets: CharacterSheet[] = [];
  for (const raw of rawSheets) {
    if (raw?.profile?.name === 'Valerius Ashthorne') {
      await db.delete('sheets', raw.id);
      continue;
    }
    const normalized = normalizeCharacterSheet(raw as unknown as Record<string, unknown>, {
      preserveId: true,
    });
    if (
      normalized.abilities.FOR.value === 0 &&
      normalized.hpMax === 0 &&
      !normalized.profile.name &&
      normalized.profile.level !== 0
    ) {
      normalized.profile.level = 0;
    }
    allSheets.push(normalized);
  }

  if (allSheets.length === 0) {
    const blankSheet = createNewCharacterSheet('');
    await db.put('sheets', blankSheet);
    activeSheetId = blankSheet.id;
    const initialTab: ActiveTab = savedTab || 'attributes-skills';
    await db.put('meta', { activeSheetId, theme, activeTab: initialTab }, 'global_meta');
    return {
      sheets: [blankSheet],
      activeSheetId,
      theme,
      activeTab: initialTab,
    };
  }

  if (!activeSheetId || !allSheets.some((s) => s.id === activeSheetId)) {
    activeSheetId = allSheets[0].id;
    await db.put(
      'meta',
      { activeSheetId, theme, activeTab: savedTab || 'attributes-skills' },
      'global_meta'
    );
  }

  allSheets.sort((a, b) => b.updatedAt - a.updatedAt);

  return {
    sheets: allSheets,
    activeSheetId,
    theme,
    activeTab: savedTab || 'attributes-skills',
  };
}

export async function saveSheetToDB(sheet: CharacterSheet): Promise<void> {
  const db = await getDatabase();
  const toSave: CharacterSheet = {
    ...sheet,
    updatedAt: Date.now(),
  };
  await db.put('sheets', toSave);
}

export async function deleteSheetFromDB(id: string): Promise<void> {
  const db = await getDatabase();
  await db.delete('sheets', id);
}

export async function saveMetaToDB(meta: MetaStore): Promise<void> {
  const db = await getDatabase();
  await db.put('meta', meta, 'global_meta');
}

export function validateImportedSheet(data: unknown): CharacterSheet {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Arquivo JSON inválido: não é um objeto de ficha.');
  }

  const s = data as Record<string, unknown>;

  if (!s.profile || typeof s.profile !== 'object') {
    throw new Error('Formato inválido: perfil do personagem ausente.');
  }

  if (!s.abilities || typeof s.abilities !== 'object') {
    throw new Error('Formato inválido: atributos do personagem ausentes.');
  }

  if (!Array.isArray(s.skills)) {
    throw new Error('Formato inválido: lista de perícias ausente.');
  }

  // Gera novo ID único ao importar caso já exista outra ficha igual no armazenamento
  return normalizeCharacterSheet(
    {
      ...s,
      updatedAt: Date.now(),
    },
    { preserveId: false }
  );
}
