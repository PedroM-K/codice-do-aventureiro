import type {
  AbilityName,
  BookThemeConfig,
  CharacterSheet,
  SavingThrowEntry,
  SkillDefinition,
} from '../types/dnd';

export const DEFAULT_BOOK_THEME: BookThemeConfig = {
  accentColor: '#7a1818',
  pageTone: 'classic',
  balloonTone: 'parchment',
};

export const DEFAULT_SKILLS_DEF: Array<{ id: string; name: string; ability: AbilityName }> = [
  { id: 'acrobacia', name: 'Acrobacia', ability: 'DES' },
  { id: 'adestrar-animais', name: 'Adestrar Animais', ability: 'SAB' },
  { id: 'arcanismo', name: 'Arcanismo', ability: 'INT' },
  { id: 'atletismo', name: 'Atletismo', ability: 'FOR' },
  { id: 'atuacao', name: 'Atuação', ability: 'CAR' },
  { id: 'enganacao', name: 'Enganação', ability: 'CAR' },
  { id: 'furtividade', name: 'Furtividade', ability: 'DES' },
  { id: 'historia', name: 'História', ability: 'INT' },
  { id: 'intimidacao', name: 'Intimidação', ability: 'CAR' },
  { id: 'intuicao', name: 'Intuição', ability: 'SAB' },
  { id: 'investigacao', name: 'Investigação', ability: 'INT' },
  { id: 'medicina', name: 'Medicina', ability: 'SAB' },
  { id: 'natureza', name: 'Natureza', ability: 'INT' },
  { id: 'percepcao', name: 'Percepção', ability: 'SAB' },
  { id: 'persuasao', name: 'Persuasão', ability: 'CAR' },
  { id: 'prestidigitacao', name: 'Prestidigitação', ability: 'DES' },
  { id: 'religiao', name: 'Religião', ability: 'INT' },
  { id: 'sobrevivencia', name: 'Sobrevivência', ability: 'SAB' },
];

export function createDefaultSkills(): SkillDefinition[] {
  return DEFAULT_SKILLS_DEF.map((s) => ({
    id: s.id,
    name: s.name,
    ability: s.ability,
    proficiency: 'none',
    extraBonus: 0,
  }));
}

export function createDefaultSavingThrows(): Record<AbilityName, SavingThrowEntry> {
  return {
    FOR: { proficient: false },
    DES: { proficient: false },
    CON: { proficient: false },
    INT: { proficient: false },
    SAB: { proficient: false },
    CAR: { proficient: false },
  };
}

export function createEmptySpellSlots(): Record<
  number,
  { circle: number; total: number; used: number; shortRest?: boolean }
> {
  const slots: Record<number, { circle: number; total: number; used: number; shortRest?: boolean }> = {};
  for (let c = 1; c <= 9; c++) {
    slots[c] = { circle: c, total: 0, used: 0, shortRest: false };
  }
  return slots;
}

/**
 * Cria uma ficha de personagem 100% zerada e em branco
 */
export function createNewCharacterSheet(name = ''): CharacterSheet {
  const now = Date.now();
  const id = `sheet_${now}_${Math.random().toString(36).substring(2, 9)}`;

  return {
    id,
    schemaVersion: 1,
    createdAt: now,
    updatedAt: now,
    profile: {
      name,
      characterClass: '',
      race: '',
      level: 0,
      age: '',
      height: '',
      appearance: '',
      background: '',
      backstory: '',
      notes: '',
      portrait: null,
    },
    abilities: {
      FOR: { name: 'FOR', label: 'Força', value: 0 },
      DES: { name: 'DES', label: 'Destreza', value: 0 },
      CON: { name: 'CON', label: 'Constituição', value: 0 },
      INT: { name: 'INT', label: 'Inteligência', value: 0 },
      SAB: { name: 'SAB', label: 'Sabedoria', value: 0 },
      CAR: { name: 'CAR', label: 'Carisma', value: 0 },
    },
    savingThrows: createDefaultSavingThrows(),
    skills: createDefaultSkills(),
    speed: '',
    hpCurrent: 0,
    hpMax: 0,
    tempHpActive: false,
    tempHpCurrent: 0,
    hitDice: undefined,
    deathSaves: { successes: 0, failures: 0 },
    acBase: 0,
    acBonuses: [],
    spellcastingAbility: '',
    spellSlots: createEmptySpellSlots(),
    spells: [],
    inventory: [],
    currencies: {
      po: 0,
      pp: 0,
      pc: 0,
    },
    features: [],
    bookTheme: { ...DEFAULT_BOOK_THEME },
  };
}
