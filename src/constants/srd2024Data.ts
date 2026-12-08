import type {
  AbilityName,
  AbilityScore,
  AcFormulaType,
  CharacterSheet,
  InventoryItem,
  StructuredFeature,
} from '../types/dnd';

export const INK_ACCENT_PRESETS: Array<{ id: string; name: string; color: string }> = [
  { id: 'crimson', name: 'Carmesim', color: '#7a1818' },
  { id: 'cobalt', name: 'Azul Prússia', color: '#1f4b6e' },
  { id: 'forest', name: 'Verde Musgo', color: '#1c5436' },
  { id: 'plum', name: 'Púrpura', color: '#4f246e' },
  { id: 'gold', name: 'Ouro Velho', color: '#8c5a14' },
  { id: 'sepia', name: 'Sépia Escura', color: '#26201a' },
];

export const COMBAT_CONDITIONS: Array<{
  id: string;
  name: string;
  effectHint: string;
  disadvantageD20?: boolean;
}> = [
  { id: 'caido', name: 'Caído', effectHint: 'Desvantagem em ataques; ataques de até 1,5 m têm Vantagem.', disadvantageD20: true },
  { id: 'envenenado', name: 'Envenenado', effectHint: 'Desvantagem em ataques e testes de atributo.', disadvantageD20: true },
  { id: 'amedrontado', name: 'Amedrontado', effectHint: 'Desvantagem em testes e ataques enquanto vir a fonte.', disadvantageD20: true },
  { id: 'invisivel', name: 'Invisível', effectHint: 'Vantagem em Iniciativa e ataques; ataques contra você têm Desvantagem.' },
  { id: 'paralisado', name: 'Paralisado', effectHint: 'Incapacitado; falha automática em FOR/DES.' },
  { id: 'atordoado', name: 'Atordoado', effectHint: 'Incapacitado; falha automática em FOR/DES.' },
];

export const SRD_52_SOURCE_URL = 'https://www.dndbeyond.com/srd';
export const CC_BY_40_URL = 'https://creativecommons.org/licenses/by/4.0/legalcode';
export const SRD_52_ATTRIBUTION_VERBATIM =
  'This work includes material from the System Reference Document 5.2 (“SRD 5.2”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.';
export const SRD_52_ATTRIBUTION =
  'Este trabalho inclui material adaptado do System Reference Document 5.2 (“SRD 5.2”) by Wizards of the Coast LLC, disponível em https://www.dndbeyond.com/srd, licenciado sob a Creative Commons Attribution 4.0 International License (https://creativecommons.org/licenses/by/4.0/legalcode). Projeto gratuito e sem fins lucrativos, sem afiliação ou endosso da Wizards of the Coast.';

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8] as const;

export const POINT_BUY_BUDGET = 27;

export const POINT_BUY_COSTS: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

/** Tabela de XP para Níveis 1..20 (regras 5e/2024) */
export const XP_BY_LEVEL: Record<number, number> = {
  1: 0,
  2: 300,
  3: 900,
  4: 2700,
  5: 6500,
  6: 14000,
  7: 23000,
  8: 34000,
  9: 48000,
  10: 64000,
  11: 85000,
  12: 100000,
  13: 120000,
  14: 140000,
  15: 165000,
  16: 195000,
  17: 225000,
  18: 265000,
  19: 305000,
  20: 355000,
};

export type CasterProgressionType = 'none' | 'full' | 'half' | 'pact';

export interface SrdClassDefinition {
  id: string;
  name: string;
  hitDie: 6 | 8 | 10 | 12;
  fixedHpGain: number; // + CON por nível após o 1º
  primaryAbilities: AbilityName[];
  standardArrayMap: Record<AbilityName, number>;
  savingThrows: [AbilityName, AbilityName];
  skillCount: number;
  skillChoices: string[] | 'any';
  defaultAcFormula: AcFormulaType;
  defaultArmorName?: string;
  defaultShield: boolean;
  casterType: CasterProgressionType;
  spellcastingAbility: AbilityName;
  srdSubclass: string;
  subclasses: string[];
  thirdCasterSubclasses?: string[];
  weaponMasteriesAtLv1: number;
  jackOfAllTradesFromLv?: number;
  armorTrainingLabel: string;
  startingGoldPo: number;
  startingWeapons: string[];
  preparedCountByLevel?: number[]; // índice 0 = nível 1
}

const FULL_CASTER_PREPARED_22 = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22];
const WIZARD_PREPARED_25 = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25];
const SORCERER_PREPARED_22 = [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22];
const HALF_CASTER_PREPARED_15 = [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15];
const WARLOCK_PREPARED_15 = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15];
const THIRD_CASTER_PREPARED_13 = [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13];

/** As 12 classes abertas e suas 12 subclasses oficiais do SRD 5.2 (2024) */
export const SRD_CLASSES: SrdClassDefinition[] = [
  {
    id: 'barbaro',
    name: 'Bárbaro',
    hitDie: 12,
    fixedHpGain: 7,
    primaryAbilities: ['FOR'],
    standardArrayMap: { FOR: 15, DES: 13, CON: 14, INT: 10, SAB: 12, CAR: 8 },
    savingThrows: ['FOR', 'CON'],
    skillCount: 2,
    skillChoices: ['atletismo', 'intimidacao', 'adestrar-animais', 'natureza', 'percepcao', 'sobrevivencia'],
    defaultAcFormula: 'barbarian',
    defaultShield: false,
    casterType: 'none',
    spellcastingAbility: 'CON',
    srdSubclass: 'Trilha do Berserker',
    subclasses: ['Trilha do Berserker'],
    weaponMasteriesAtLv1: 2,
    armorTrainingLabel: 'Leves, Médias e Escudos',
    startingGoldPo: 15,
    startingWeapons: ['Machado Grande', 'Machadinha'],
  },
  {
    id: 'bardo',
    name: 'Bardo',
    hitDie: 8,
    fixedHpGain: 5,
    primaryAbilities: ['CAR'],
    standardArrayMap: { FOR: 8, DES: 14, CON: 12, INT: 13, SAB: 10, CAR: 15 },
    savingThrows: ['DES', 'CAR'],
    skillCount: 3,
    skillChoices: 'any',
    defaultAcFormula: 'light',
    defaultArmorName: 'Armadura de Couro',
    defaultShield: false,
    casterType: 'full',
    spellcastingAbility: 'CAR',
    srdSubclass: 'Colégio do Conhecimento',
    subclasses: ['Colégio do Conhecimento'],
    weaponMasteriesAtLv1: 0,
    jackOfAllTradesFromLv: 2,
    armorTrainingLabel: 'Armaduras Leves',
    startingGoldPo: 19,
    startingWeapons: ['Adaga'],
    preparedCountByLevel: FULL_CASTER_PREPARED_22,
  },
  {
    id: 'bruxo',
    name: 'Bruxo',
    hitDie: 8,
    fixedHpGain: 5,
    primaryAbilities: ['CAR'],
    standardArrayMap: { FOR: 8, DES: 14, CON: 13, INT: 12, SAB: 10, CAR: 15 },
    savingThrows: ['SAB', 'CAR'],
    skillCount: 2,
    skillChoices: ['arcanismo', 'enganacao', 'historia', 'intimidacao', 'investigacao', 'natureza', 'religiao'],
    defaultAcFormula: 'light',
    defaultArmorName: 'Armadura de Couro',
    defaultShield: false,
    casterType: 'pact',
    spellcastingAbility: 'CAR',
    srdSubclass: 'Patrono Ínfero',
    subclasses: ['Patrono Ínfero'],
    weaponMasteriesAtLv1: 0,
    armorTrainingLabel: 'Armaduras Leves',
    startingGoldPo: 15,
    startingWeapons: ['Foice', 'Adaga'],
    preparedCountByLevel: WARLOCK_PREPARED_15,
  },
  {
    id: 'clerigo',
    name: 'Clérigo',
    hitDie: 8,
    fixedHpGain: 5,
    primaryAbilities: ['SAB'],
    standardArrayMap: { FOR: 14, DES: 8, CON: 13, INT: 10, SAB: 15, CAR: 12 },
    savingThrows: ['SAB', 'CAR'],
    skillCount: 2,
    skillChoices: ['historia', 'intuicao', 'medicina', 'persuasao', 'religiao'],
    defaultAcFormula: 'medium',
    defaultArmorName: 'Cota de Malha Parcial',
    defaultShield: true,
    casterType: 'full',
    spellcastingAbility: 'SAB',
    srdSubclass: 'Domínio da Vida',
    subclasses: ['Domínio da Vida'],
    weaponMasteriesAtLv1: 0,
    armorTrainingLabel: 'Leves, Médias e Escudos',
    startingGoldPo: 7,
    startingWeapons: ['Maça'],
    preparedCountByLevel: FULL_CASTER_PREPARED_22,
  },
  {
    id: 'druida',
    name: 'Druida',
    hitDie: 8,
    fixedHpGain: 5,
    primaryAbilities: ['SAB'],
    standardArrayMap: { FOR: 8, DES: 12, CON: 14, INT: 13, SAB: 15, CAR: 10 },
    savingThrows: ['INT', 'SAB'],
    skillCount: 2,
    skillChoices: ['arcanismo', 'adestrar-animais', 'intuicao', 'medicina', 'natureza', 'percepcao', 'religiao', 'sobrevivencia'],
    defaultAcFormula: 'light',
    defaultArmorName: 'Armadura de Couro',
    defaultShield: true,
    casterType: 'full',
    spellcastingAbility: 'SAB',
    srdSubclass: 'Círculo da Terra',
    subclasses: ['Círculo da Terra'],
    weaponMasteriesAtLv1: 0,
    armorTrainingLabel: 'Armaduras Leves e Escudos',
    startingGoldPo: 9,
    startingWeapons: ['Cajado'],
    preparedCountByLevel: FULL_CASTER_PREPARED_22,
  },
  {
    id: 'feiticeiro',
    name: 'Feiticeiro',
    hitDie: 6,
    fixedHpGain: 4,
    primaryAbilities: ['CAR'],
    standardArrayMap: { FOR: 10, DES: 13, CON: 14, INT: 8, SAB: 12, CAR: 15 },
    savingThrows: ['CON', 'CAR'],
    skillCount: 2,
    skillChoices: ['arcanismo', 'enganacao', 'intimidacao', 'intuicao', 'persuasao', 'religiao'],
    defaultAcFormula: 'unarmored',
    defaultShield: false,
    casterType: 'full',
    spellcastingAbility: 'CAR',
    srdSubclass: 'Feitiçaria Dracônica',
    subclasses: ['Feitiçaria Dracônica'],
    weaponMasteriesAtLv1: 0,
    armorTrainingLabel: 'Nenhuma',
    startingGoldPo: 28,
    startingWeapons: ['Lança', 'Adaga'],
    preparedCountByLevel: SORCERER_PREPARED_22,
  },
  {
    id: 'guardiao',
    name: 'Guardião',
    hitDie: 10,
    fixedHpGain: 6,
    primaryAbilities: ['DES', 'SAB'],
    standardArrayMap: { FOR: 12, DES: 15, CON: 13, INT: 8, SAB: 14, CAR: 10 },
    savingThrows: ['FOR', 'DES'],
    skillCount: 3,
    skillChoices: ['atletismo', 'furtividade', 'intuicao', 'investigacao', 'adestrar-animais', 'natureza', 'percepcao', 'sobrevivencia'],
    defaultAcFormula: 'light',
    defaultArmorName: 'Couro Batido',
    defaultShield: false,
    casterType: 'half',
    spellcastingAbility: 'SAB',
    srdSubclass: 'Caçador',
    subclasses: ['Caçador'],
    weaponMasteriesAtLv1: 2,
    armorTrainingLabel: 'Leves, Médias e Escudos',
    startingGoldPo: 7,
    startingWeapons: ['Arco Longo', 'Espada Curta', 'Cimitarra'],
    preparedCountByLevel: HALF_CASTER_PREPARED_15,
  },
  {
    id: 'guerreiro',
    name: 'Guerreiro',
    hitDie: 10,
    fixedHpGain: 6,
    primaryAbilities: ['FOR', 'DES'],
    standardArrayMap: { FOR: 15, DES: 14, CON: 13, INT: 8, SAB: 10, CAR: 12 },
    savingThrows: ['FOR', 'CON'],
    skillCount: 2,
    skillChoices: ['acrobacia', 'atletismo', 'historia', 'intimidacao', 'intuicao', 'adestrar-animais', 'percepcao', 'persuasao', 'sobrevivencia'],
    defaultAcFormula: 'heavy',
    defaultArmorName: 'Cota de Malha',
    defaultShield: true,
    casterType: 'none',
    spellcastingAbility: 'INT',
    srdSubclass: 'Campeão',
    subclasses: ['Campeão'],
    weaponMasteriesAtLv1: 3,
    armorTrainingLabel: 'Leves, Médias, Pesadas e Escudos',
    startingGoldPo: 4,
    startingWeapons: ['Espada Longa', 'Espada Grande', 'Azagaia'],
    preparedCountByLevel: THIRD_CASTER_PREPARED_13,
  },
  {
    id: 'ladino',
    name: 'Ladino',
    hitDie: 8,
    fixedHpGain: 5,
    primaryAbilities: ['DES'],
    standardArrayMap: { FOR: 12, DES: 15, CON: 13, INT: 14, SAB: 10, CAR: 8 },
    savingThrows: ['DES', 'INT'],
    skillCount: 4,
    skillChoices: ['acrobacia', 'atletismo', 'enganacao', 'furtividade', 'intimidacao', 'intuicao', 'investigacao', 'percepcao', 'persuasao', 'prestidigitacao'],
    defaultAcFormula: 'light',
    defaultArmorName: 'Armadura de Couro',
    defaultShield: false,
    casterType: 'none',
    spellcastingAbility: 'INT',
    srdSubclass: 'Ladrão',
    subclasses: ['Ladrão'],
    weaponMasteriesAtLv1: 2,
    armorTrainingLabel: 'Armaduras Leves',
    startingGoldPo: 8,
    startingWeapons: ['Espada Curta', 'Adaga', 'Arco Curto'],
    preparedCountByLevel: THIRD_CASTER_PREPARED_13,
  },
  {
    id: 'mago',
    name: 'Mago',
    hitDie: 6,
    fixedHpGain: 4,
    primaryAbilities: ['INT'],
    standardArrayMap: { FOR: 8, DES: 12, CON: 13, INT: 15, SAB: 14, CAR: 10 },
    savingThrows: ['INT', 'SAB'],
    skillCount: 2,
    skillChoices: ['arcanismo', 'historia', 'intuicao', 'investigacao', 'medicina', 'natureza', 'religiao'],
    defaultAcFormula: 'unarmored',
    defaultShield: false,
    casterType: 'full',
    spellcastingAbility: 'INT',
    srdSubclass: 'Evocador',
    subclasses: ['Evocador'],
    weaponMasteriesAtLv1: 0,
    armorTrainingLabel: 'Nenhuma',
    startingGoldPo: 5,
    startingWeapons: ['Cajado', 'Adaga'],
    preparedCountByLevel: WIZARD_PREPARED_25,
  },
  {
    id: 'monge',
    name: 'Monge',
    hitDie: 8,
    fixedHpGain: 5,
    primaryAbilities: ['DES', 'SAB'],
    standardArrayMap: { FOR: 12, DES: 15, CON: 13, INT: 10, SAB: 14, CAR: 8 },
    savingThrows: ['FOR', 'DES'],
    skillCount: 2,
    skillChoices: ['acrobacia', 'atletismo', 'furtividade', 'historia', 'intuicao', 'religiao'],
    defaultAcFormula: 'monk',
    defaultShield: false,
    casterType: 'none',
    spellcastingAbility: 'SAB',
    srdSubclass: 'Guerreiro da Mão Aberta',
    subclasses: ['Guerreiro da Mão Aberta'],
    weaponMasteriesAtLv1: 0,
    armorTrainingLabel: 'Nenhuma (Defesa sem Armadura)',
    startingGoldPo: 11,
    startingWeapons: ['Lança', 'Adaga'],
  },
  {
    id: 'paladino',
    name: 'Paladino',
    hitDie: 10,
    fixedHpGain: 6,
    primaryAbilities: ['FOR', 'CAR'],
    standardArrayMap: { FOR: 15, DES: 10, CON: 13, INT: 8, SAB: 12, CAR: 14 },
    savingThrows: ['SAB', 'CAR'],
    skillCount: 2,
    skillChoices: ['atletismo', 'intimidacao', 'intuicao', 'medicina', 'persuasao', 'religiao'],
    defaultAcFormula: 'heavy',
    defaultArmorName: 'Cota de Malha',
    defaultShield: true,
    casterType: 'half',
    spellcastingAbility: 'CAR',
    srdSubclass: 'Juramento da Devoção',
    subclasses: ['Juramento da Devoção'],
    weaponMasteriesAtLv1: 2,
    armorTrainingLabel: 'Leves, Médias, Pesadas e Escudos',
    startingGoldPo: 9,
    startingWeapons: ['Espada Longa', 'Azagaia'],
    preparedCountByLevel: HALF_CASTER_PREPARED_15,
  },
];

export interface SrdSpeciesDefinition {
  id: string;
  name: string;
  size: 'Pequeno' | 'Médio';
  speedMeters: number;
  speedLabel: string;
  mechanicalSummary: string;
  bonusHpPerLevel?: number;
  grantsExtraOriginFeat?: boolean;
}

/** As 9 espécies oficiais do SRD 5.2 (incluindo linhagens élficas de velocidade) */
export const SRD_SPECIES: SrdSpeciesDefinition[] = [
  { id: 'anao', name: 'Anão', size: 'Médio', speedMeters: 9, speedLabel: '9 m', mechanicalSummary: 'Visão no Escuro 36 m, +1 PV máx/nível (Tenacidade Anã), resistência a veneno.', bonusHpPerLevel: 1 },
  { id: 'draconato', name: 'Draconato', size: 'Médio', speedMeters: 9, speedLabel: '9 m', mechanicalSummary: 'Sopro elemental, resistência ancestral e Visão no Escuro 18 m.' },
  { id: 'elfo', name: 'Elfo (Alto Elfo)', size: 'Médio', speedMeters: 9, speedLabel: '9 m', mechanicalSummary: 'Linhagem Alto Elfo, Percepção, Transe 4 h, vantagem contra enfeitiçamento.' },
  { id: 'elfo_silvestre', name: 'Elfo (Silvestre)', size: 'Médio', speedMeters: 10.5, speedLabel: '10,5 m', mechanicalSummary: 'Deslocamento base 10,5 m, magias druídicas e linhagem élfica.' },
  { id: 'elfo_drow', name: 'Elfo (Drow)', size: 'Médio', speedMeters: 9, speedLabel: '9 m', mechanicalSummary: 'Visão no Escuro 36 m, magias de linhagem Drow e Transe 4 h.' },
  { id: 'gnomo', name: 'Gnomo', size: 'Pequeno', speedMeters: 9, speedLabel: '9 m', mechanicalSummary: 'Tamanho Pequeno, Visão no Escuro 18 m e vantagem em salvaguardas mentais.' },
  { id: 'golias', name: 'Golias', size: 'Médio', speedMeters: 10.5, speedLabel: '10,5 m', mechanicalSummary: 'Deslocamento 10,5 m, porte poderoso e ancestralidade gigante.' },
  { id: 'humano', name: 'Humano', size: 'Médio', speedMeters: 9, speedLabel: '9 m', mechanicalSummary: 'Inspiração Heroica após Descanso Longo, +1 perícia e +1 Talento de Origem extra.', grantsExtraOriginFeat: true },
  { id: 'orc', name: 'Orc', size: 'Médio', speedMeters: 9, speedLabel: '9 m', mechanicalSummary: 'Surto de Adrenalina, Visão no Escuro 36 m e Tolerância Implacável.' },
  { id: 'pequenino', name: 'Pequenino', size: 'Pequeno', speedMeters: 9, speedLabel: '9 m', mechanicalSummary: 'Sorte (rerrola 1 natural no d20), agilidade e bravura.' },
  { id: 'tiferino', name: 'Tiferino', size: 'Médio', speedMeters: 9, speedLabel: '9 m', mechanicalSummary: 'Legado planar com resistência a dano ígneo e magia inata.' },
];

export interface SrdBackgroundDefinition {
  id: string;
  name: string;
  allowedAbilities: [AbilityName, AbilityName, AbilityName];
  skills: [string, string];
  originFeat: string;
  startingGoldPo: number;
  summary: string;
}

/** Os 4 Antecedentes de Origem oficiais do SRD 5.2 (+2/+1 ou +1/+1/+1 + 2 Perícias + Talento de Origem) */
export const SRD_BACKGROUNDS: SrdBackgroundDefinition[] = [
  { id: 'acolito', name: 'Acólito', allowedAbilities: ['INT', 'SAB', 'CAR'], skills: ['intuicao', 'religiao'], originFeat: 'Iniciado em Magia (Clérigo)', startingGoldPo: 8, summary: 'INT/SAB/CAR · Intuição & Religião · Iniciado em Magia (Clérigo).' },
  { id: 'criminoso', name: 'Criminoso', allowedAbilities: ['DES', 'CON', 'INT'], skills: ['furtividade', 'prestidigitacao'], originFeat: 'Alerta', startingGoldPo: 16, summary: 'DES/CON/INT · Furtividade & Prestidigitação · Alerta.' },
  { id: 'sabio', name: 'Sábio', allowedAbilities: ['CON', 'INT', 'SAB'], skills: ['arcanismo', 'historia'], originFeat: 'Iniciado em Magia (Mago)', startingGoldPo: 8, summary: 'CON/INT/SAB · Arcanismo & História · Iniciado em Magia (Mago).' },
  { id: 'soldado', name: 'Soldado', allowedAbilities: ['FOR', 'DES', 'CON'], skills: ['atletismo', 'intimidacao'], originFeat: 'Atacante Selvagem', startingGoldPo: 14, summary: 'FOR/DES/CON · Atletismo & Intimidação · Atacante Selvagem.' },
];

export const SRD_ORIGIN_FEATS: { name: string; mechanicNote: string }[] = [
  { name: 'Alerta', mechanicNote: 'Soma Bônus de Proficiência à Iniciativa; pode trocar Iniciativa com aliado.' },
  { name: 'Atacante Selvagem', mechanicNote: '1×/turno joga dano de arma duas vezes e escolhe o maior.' },
  { name: 'Habilidoso', mechanicNote: 'Proficiência em qualquer combinação de 3 perícias ou ferramentas.' },
  { name: 'Iniciado em Magia (Clérigo)', mechanicNote: '2 truques e 1 magia de 1º círculo (sem espaço 1×/Descanso Longo).' },
  { name: 'Iniciado em Magia (Druida)', mechanicNote: '2 truques e 1 magia de 1º círculo (sem espaço 1×/Descanso Longo).' },
  { name: 'Iniciado em Magia (Mago)', mechanicNote: '2 truques e 1 magia de 1º círculo (sem espaço 1×/Descanso Longo).' },
];

export interface SrdArmorItem {
  name: string;
  category: 'light' | 'medium' | 'heavy' | 'shield';
  baseAc: number;
  minStr?: number;
  stealthDisadvantage?: boolean;
  weight: number;
}

export const SRD_ARMORS: SrdArmorItem[] = [
  { name: 'Armadura Acolchoada', category: 'light', baseAc: 11, stealthDisadvantage: true, weight: 4 },
  { name: 'Armadura de Couro', category: 'light', baseAc: 11, weight: 5 },
  { name: 'Couro Batido', category: 'light', baseAc: 12, weight: 6.5 },
  { name: 'Gibão de Peles', category: 'medium', baseAc: 12, weight: 6 },
  { name: 'Cota de Malha Parcial', category: 'medium', baseAc: 13, weight: 10 },
  { name: 'Loriga de Escamas', category: 'medium', baseAc: 14, stealthDisadvantage: true, weight: 22 },
  { name: 'Couraça Peitoral', category: 'medium', baseAc: 14, weight: 10 },
  { name: 'Placas Parcial', category: 'medium', baseAc: 15, stealthDisadvantage: true, weight: 20 },
  { name: 'Cota de Anéis', category: 'heavy', baseAc: 14, stealthDisadvantage: true, weight: 20 },
  { name: 'Cota de Malha', category: 'heavy', baseAc: 16, minStr: 13, stealthDisadvantage: true, weight: 27 },
  { name: 'Armadura de Talas', category: 'heavy', baseAc: 17, minStr: 15, stealthDisadvantage: true, weight: 30 },
  { name: 'Placas', category: 'heavy', baseAc: 18, minStr: 15, stealthDisadvantage: true, weight: 32 },
  { name: 'Escudo', category: 'shield', baseAc: 2, weight: 3 },
];

export interface SrdWeaponItem {
  name: string;
  damage: string;
  properties: string;
  mastery: 'Afligir' | 'Ágil' | 'Derrubar' | 'Drenar' | 'Empurrar' | 'Garantido' | 'Lentidão' | 'Trespassar';
  weight: number;
  martial?: boolean;
}

export const SRD_WEAPONS: SrdWeaponItem[] = [
  { name: 'Adaga', damage: '1d4 Perfurante', properties: 'Acuidade, Arremesso (6/18 m), Leve', mastery: 'Ágil', weight: 0.5 },
  { name: 'Azagaia', damage: '1d6 Perfurante', properties: 'Arremesso (9/36 m)', mastery: 'Lentidão', weight: 1 },
  { name: 'Cajado', damage: '1d6 Contundente', properties: 'Versátil (1d8)', mastery: 'Derrubar', weight: 2 },
  { name: 'Clava', damage: '1d4 Contundente', properties: 'Leve', mastery: 'Lentidão', weight: 1 },
  { name: 'Foice', damage: '1d4 Cortante', properties: 'Leve', mastery: 'Ágil', weight: 1 },
  { name: 'Lança', damage: '1d6 Perfurante', properties: 'Arremesso (6/18 m), Versátil (1d8)', mastery: 'Drenar', weight: 1.5 },
  { name: 'Maça', damage: '1d6 Contundente', properties: '—', mastery: 'Drenar', weight: 2 },
  { name: 'Machadinha', damage: '1d6 Cortante', properties: 'Arremesso (6/18 m), Leve', mastery: 'Afligir', weight: 1 },
  { name: 'Arco Curto', damage: '1d6 Perfurante', properties: 'Duas Mãos, Munição (24/96 m)', mastery: 'Afligir', weight: 1 },
  { name: 'Besta Leve', damage: '1d8 Perfurante', properties: 'Duas Mãos, Munição (24/96 m), Recarga', mastery: 'Lentidão', weight: 2.5 },
  { name: 'Alabarda', damage: '1d10 Cortante', properties: 'Duas Mãos, Extensão, Pesada', mastery: 'Trespassar', weight: 3, martial: true },
  { name: 'Cimitarra', damage: '1d6 Cortante', properties: 'Acuidade, Leve', mastery: 'Ágil', weight: 1.5, martial: true },
  { name: 'Espada Curta', damage: '1d6 Perfurante', properties: 'Acuidade, Leve', mastery: 'Afligir', weight: 1, martial: true },
  { name: 'Espada Grande', damage: '2d6 Cortante', properties: 'Duas Mãos, Pesada', mastery: 'Garantido', weight: 3, martial: true },
  { name: 'Espada Longa', damage: '1d8 Cortante', properties: 'Versátil (1d10)', mastery: 'Drenar', weight: 1.5, martial: true },
  { name: 'Machado de Batalha', damage: '1d8 Cortante', properties: 'Versátil (1d10)', mastery: 'Derrubar', weight: 2.5, martial: true },
  { name: 'Machado Grande', damage: '1d12 Cortante', properties: 'Duas Mãos, Pesada', mastery: 'Trespassar', weight: 3.5, martial: true },
  { name: 'Malho', damage: '2d6 Contundente', properties: 'Duas Mãos, Pesada', mastery: 'Derrubar', weight: 5, martial: true },
  { name: 'Martelo de Guerra', damage: '1d8 Contundente', properties: 'Versátil (1d10)', mastery: 'Empurrar', weight: 1, martial: true },
  { name: 'Rapieira', damage: '1d8 Perfurante', properties: 'Acuidade', mastery: 'Afligir', weight: 1, martial: true },
  { name: 'Arco Longo', damage: '1d8 Perfurante', properties: 'Duas Mãos, Munição (45/180 m), Pesada', mastery: 'Lentidão', weight: 1, martial: true },
];

export const WEAPON_MASTERY_SUMMARIES: Record<string, string> = {
  Afligir: 'Dano garante Vantagem no próximo ataque contra o alvo.',
  Ágil: 'Ataque adicional da arma Leve ocorre na própria ação Atacar (1×/turno).',
  Derrubar: 'Alvo faz Salvaguarda de CON ou fica Caído.',
  Drenar: 'Alvo tem Desvantagem no próximo ataque dele até o seu próximo turno.',
  Empurrar: 'Empurra alvo Grande ou menor até 3 m para longe.',
  Garantido: 'Mesmo se errar o ataque, causa dano igual ao mod. do atributo.',
  Lentidão: 'Reduz o deslocamento do alvo atingido em 3 m por 1 turno.',
  Trespassar: 'Permite 1 ataque corpo a corpo em segunda criatura adjacente a até 1,5 m.',
};

/** Espaços de Magia por Círculo (índices 0..8 correspondem aos círculos 1..9) */
export const FULL_CASTER_SLOTS: number[][] = [
  [2, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 1
  [3, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 2
  [4, 2, 0, 0, 0, 0, 0, 0, 0], // Nv 3
  [4, 3, 0, 0, 0, 0, 0, 0, 0], // Nv 4
  [4, 3, 2, 0, 0, 0, 0, 0, 0], // Nv 5
  [4, 3, 3, 0, 0, 0, 0, 0, 0], // Nv 6
  [4, 3, 3, 1, 0, 0, 0, 0, 0], // Nv 7
  [4, 3, 3, 2, 0, 0, 0, 0, 0], // Nv 8
  [4, 3, 3, 3, 1, 0, 0, 0, 0], // Nv 9
  [4, 3, 3, 3, 2, 0, 0, 0, 0], // Nv 10
  [4, 3, 3, 3, 2, 1, 0, 0, 0], // Nv 11
  [4, 3, 3, 3, 2, 1, 0, 0, 0], // Nv 12
  [4, 3, 3, 3, 2, 1, 1, 0, 0], // Nv 13
  [4, 3, 3, 3, 2, 1, 1, 0, 0], // Nv 14
  [4, 3, 3, 3, 2, 1, 1, 1, 0], // Nv 15
  [4, 3, 3, 3, 2, 1, 1, 1, 0], // Nv 16
  [4, 3, 3, 3, 2, 1, 1, 1, 1], // Nv 17
  [4, 3, 3, 3, 3, 1, 1, 1, 1], // Nv 18
  [4, 3, 3, 3, 3, 2, 1, 1, 1], // Nv 19
  [4, 3, 3, 3, 3, 2, 2, 1, 1], // Nv 20
];

/** Meio-Conjuradores 2024 (Paladino & Guardião: ganham espaços já no Nível 1) */
export const HALF_CASTER_SLOTS_2024: number[][] = [
  [2, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 1
  [2, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 2
  [3, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 3
  [3, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 4
  [4, 2, 0, 0, 0, 0, 0, 0, 0], // Nv 5
  [4, 2, 0, 0, 0, 0, 0, 0, 0], // Nv 6
  [4, 3, 0, 0, 0, 0, 0, 0, 0], // Nv 7
  [4, 3, 0, 0, 0, 0, 0, 0, 0], // Nv 8
  [4, 3, 2, 0, 0, 0, 0, 0, 0], // Nv 9
  [4, 3, 2, 0, 0, 0, 0, 0, 0], // Nv 10
  [4, 3, 3, 0, 0, 0, 0, 0, 0], // Nv 11
  [4, 3, 3, 0, 0, 0, 0, 0, 0], // Nv 12
  [4, 3, 3, 1, 0, 0, 0, 0, 0], // Nv 13
  [4, 3, 3, 1, 0, 0, 0, 0, 0], // Nv 14
  [4, 3, 3, 2, 0, 0, 0, 0, 0], // Nv 15
  [4, 3, 3, 2, 0, 0, 0, 0, 0], // Nv 16
  [4, 3, 3, 3, 1, 0, 0, 0, 0], // Nv 17
  [4, 3, 3, 3, 1, 0, 0, 0, 0], // Nv 18
  [4, 3, 3, 3, 2, 0, 0, 0, 0], // Nv 19
  [4, 3, 3, 3, 2, 0, 0, 0, 0], // Nv 20
];

/** Terço-Conjuradores 2024 (Cavaleiro Místico & Trapaceiro Arcano: espaços a partir do Nível 3) */
export const THIRD_CASTER_SLOTS_2024: number[][] = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 1
  [0, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 2
  [2, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 3
  [3, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 4
  [3, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 5
  [3, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 6
  [4, 2, 0, 0, 0, 0, 0, 0, 0], // Nv 7
  [4, 2, 0, 0, 0, 0, 0, 0, 0], // Nv 8
  [4, 2, 0, 0, 0, 0, 0, 0, 0], // Nv 9
  [4, 3, 0, 0, 0, 0, 0, 0, 0], // Nv 10
  [4, 3, 0, 0, 0, 0, 0, 0, 0], // Nv 11
  [4, 3, 0, 0, 0, 0, 0, 0, 0], // Nv 12
  [4, 3, 2, 0, 0, 0, 0, 0, 0], // Nv 13
  [4, 3, 2, 0, 0, 0, 0, 0, 0], // Nv 14
  [4, 3, 2, 0, 0, 0, 0, 0, 0], // Nv 15
  [4, 3, 3, 0, 0, 0, 0, 0, 0], // Nv 16
  [4, 3, 3, 0, 0, 0, 0, 0, 0], // Nv 17
  [4, 3, 3, 0, 0, 0, 0, 0, 0], // Nv 18
  [4, 3, 3, 1, 0, 0, 0, 0, 0], // Nv 19
  [4, 3, 3, 1, 0, 0, 0, 0, 0], // Nv 20
];

/** Magia de Pacto (Bruxo 2024): quantidade de espaços e círculo único (recupera em Descanso Curto) */
export const PACT_MAGIC_SLOTS_2024: { slots: number; circle: number }[] = [
  { slots: 1, circle: 1 }, // 1
  { slots: 2, circle: 1 }, // 2
  { slots: 2, circle: 2 }, // 3
  { slots: 2, circle: 2 }, // 4
  { slots: 2, circle: 3 }, // 5
  { slots: 2, circle: 3 }, // 6
  { slots: 2, circle: 4 }, // 7
  { slots: 2, circle: 4 }, // 8
  { slots: 2, circle: 5 }, // 9
  { slots: 2, circle: 5 }, // 10
  { slots: 3, circle: 5 }, // 11
  { slots: 3, circle: 5 }, // 12
  { slots: 3, circle: 5 }, // 13
  { slots: 3, circle: 5 }, // 14
  { slots: 3, circle: 5 }, // 15
  { slots: 3, circle: 5 }, // 16
  { slots: 4, circle: 5 }, // 17
  { slots: 4, circle: 5 }, // 18
  { slots: 4, circle: 5 }, // 19
  { slots: 4, circle: 5 }, // 20
];

export interface SrdQuickSpell {
  name: string;
  level: number;
  school: string;
  castingTime: string;
  range: string;
  duration: string;
  components: string;
  concentration?: boolean;
  summary: string;
}

/** Magias essenciais do SRD 5.2 para adição rápida em 1 clique */
export const SRD_QUICK_SPELLS: SrdQuickSpell[] = [
  { name: 'Chama Sagrada', level: 0, school: 'Evocação', castingTime: '1 Ação', range: '18 m', duration: 'Instantânea', components: 'V, S', summary: 'Salvaguarda DES ou 1d8 radiante (ignora cobertura).' },
  { name: 'Orientação', level: 0, school: 'Adivinhação', castingTime: '1 Ação', range: 'Toque', duration: 'Conc. 1 min', components: 'V, S', concentration: true, summary: 'Aliado soma 1d4 em teste de perícia escolhida.' },
  { name: 'Raio de Fogo', level: 0, school: 'Evocação', castingTime: '1 Ação', range: '36 m', duration: 'Instantânea', components: 'V, S', summary: 'Ataque mágico à distância; 1d10 de dano ígneo.' },
  { name: 'Rajada Mística', level: 0, school: 'Evocação', castingTime: '1 Ação', range: '36 m', duration: 'Instantânea', components: 'V, S', summary: 'Feixe mágico (1d10 de energia); novos feixes nos níveis 5, 11 e 17.' },
  { name: 'Armadura Arcana', level: 1, school: 'Abjuração', castingTime: '1 Ação', range: 'Toque', duration: '8 horas', components: 'V, S, M', summary: 'CA base do alvo sem armadura vira 13 + mod. DES.' },
  { name: 'Bênção', level: 1, school: 'Encantamento', castingTime: '1 Ação', range: '9 m', duration: 'Conc. 1 min', components: 'V, S, M', concentration: true, summary: 'Até 3 criaturas somam 1d4 em ataques e salvaguardas.' },
  { name: 'Curar Ferimentos', level: 1, school: 'Abjuração', castingTime: '1 Ação', range: 'Toque', duration: 'Instantânea', components: 'V, S', summary: 'Restaura 2d8 + mod. de conjuração PV ao toque (2024).' },
  { name: 'Destruição Divina', level: 1, school: 'Evocação', castingTime: '1 Ação Bônus', range: 'Pessoal', duration: 'Instantânea', components: 'V', summary: 'Após acertar ataque corpo a corpo: +2d8 radiante (+1d8 vs corruptores/mortos-vivos).' },
  { name: 'Escudo Arcano', level: 1, school: 'Abjuração', castingTime: '1 Reação', range: 'Pessoal', duration: '1 rodada', components: 'V, S', summary: '+5 na CA até seu próximo turno e bloqueia Mísseis Mágicos.' },
  { name: 'Marca do Caçador', level: 1, school: 'Adivinhação', castingTime: '1 Ação Bônus', range: '27 m', duration: 'Conc. 1 h', components: 'V', concentration: true, summary: '+1d6 de energia em seus ataques contra o alvo marcado.' },
  { name: 'Mísseis Mágicos', level: 1, school: 'Evocação', castingTime: '1 Ação', range: '36 m', duration: 'Instantânea', components: 'V, S', summary: '3 dardos que acertam automaticamente (1d4+1 energia cada).' },
  { name: 'Palavra Curativa', level: 1, school: 'Abjuração', castingTime: '1 Ação Bônus', range: '18 m', duration: 'Instantânea', components: 'V', summary: 'Cura 2d4 + mod. de conjuração à distância (2024).' },
  { name: 'Passo Nebuloso', level: 2, school: 'Conjuração', castingTime: '1 Ação Bônus', range: 'Pessoal', duration: 'Instantânea', components: 'V', summary: 'Teletransporta até 9 m para espaço desocupado visível.' },
  { name: 'Bola de Fogo', level: 3, school: 'Evocação', castingTime: '1 Ação', range: '45 m', duration: 'Instantânea', components: 'V, S, M', summary: 'Esfera de 6 m; Salvaguarda DES ou 8d6 ígneo (metade se passar).' },
];

function normalizeLookupText(value?: string): string {
  return (value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function findSrdClassByName(name?: string): SrdClassDefinition | undefined {
  const norm = normalizeLookupText(name);
  if (!norm) return undefined;
  return SRD_CLASSES.find(
    (c) => normalizeLookupText(c.name) === norm || normalizeLookupText(c.id) === norm
  );
}

export function findSrdSpeciesByName(name?: string): SrdSpeciesDefinition | undefined {
  const norm = normalizeLookupText(name);
  if (!norm) return undefined;
  return (
    SRD_SPECIES.find(
      (s) =>
        normalizeLookupText(s.name) === norm ||
        normalizeLookupText(s.id) === norm
    ) ||
    (norm.startsWith('elfo')
      ? SRD_SPECIES.find((s) => norm.includes(normalizeLookupText(s.name.replace('Elfo ', '')))) ||
        SRD_SPECIES.find((s) => s.id === 'elfo')
      : undefined)
  );
}

export function isThirdCasterSubclass(_className?: string, subclass?: string): boolean {
  const subNorm = normalizeLookupText(subclass);
  if (!subNorm) return false;
  return subNorm.includes('conjuracao parcial') || subNorm.includes('1/3');
}

export interface AutoFeatureContext {
  className: string;
  subclass?: string;
  level: number;
  abilities: Record<AbilityName, AbilityScore>;
  speciesName?: string;
  originFeat?: string;
  feats?: string[];
  inventory?: InventoryItem[];
  overrideProficiencyBonus?: number;
}

const VALID_DICE_SIDES = new Set([4, 6, 8, 10, 12]);

function parseWeaponToAutoFeature(
  item: InventoryItem,
  abilities: Record<AbilityName, AbilityScore>
): StructuredFeature | null {
  if (!item.equipped || !item.weaponDamage) return null;
  const match = item.weaponDamage.match(/(\d+)\s*d\s*(\d+)/i);
  if (!match) return null;

  const diceCount = Math.max(1, Math.min(20, Number(match[1]) || 1));
  const rawSides = Number(match[2]);
  const diceSides = (VALID_DICE_SIDES.has(rawSides) ? rawSides : 6) as 4 | 6 | 8 | 10 | 12;

  const bonusMatch = item.weaponDamage.match(/([+-])\s*(\d+)/);
  const flatBonus = bonusMatch
    ? (bonusMatch[1] === '-' ? -1 : 1) * (Number(bonusMatch[2]) || 0)
    : 0;

  const descNorm = normalizeLookupText(`${item.name} ${item.description || ''}`);
  const srdWpn = SRD_WEAPONS.find((w) => normalizeLookupText(w.name) === normalizeLookupText(item.name));
  const propsNorm = normalizeLookupText(srdWpn?.properties || item.description || '');

  const modOf = (ab: AbilityName) => {
    const entry = abilities[ab];
    if (entry?.overrideModifier !== undefined && !isNaN(entry.overrideModifier)) {
      return entry.overrideModifier;
    }
    const val = entry?.value ?? 10;
    return val <= 0 ? 0 : Math.floor((val - 10) / 2);
  };

  const isRanged =
    descNorm.includes('arco') ||
    descNorm.includes('besta') ||
    descNorm.includes('funda') ||
    propsNorm.includes('municao');
  const isFinesse = propsNorm.includes('acuidade');

  const abilityMod: AbilityName = isRanged
    ? 'DES'
    : isFinesse && modOf('DES') >= modOf('FOR')
      ? 'DES'
      : 'FOR';

  const mastery = item.weaponMastery || srdWpn?.mastery;
  const masteryNote = mastery && WEAPON_MASTERY_SUMMARIES[mastery]
    ? ` Maestria (${mastery}): ${WEAPON_MASTERY_SUMMARIES[mastery]}`
    : mastery
      ? ` Maestria: ${mastery}.`
      : '';
  const safeId = `auto_wpn_${item.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const dmgTypeMatch = item.weaponDamage.match(/\d+\s*d\s*\d+(?:\s*[+-]\s*\d+)?\s+(.+)/i);
  const damageType = dmgTypeMatch ? dmgTypeMatch[1].trim() : undefined;

  return {
    id: safeId,
    autoKey: safeId,
    category: 'combat',
    name: item.name,
    source: mastery ? `Arma · ${mastery}` : 'Arma Equipada',
    actionType: 'action',
    effectType: 'attack',
    diceCount,
    diceSides,
    abilityMod,
    flatBonus,
    addProficiency: true,
    damageType,
    maxUses: 0,
    currentUses: 0,
    recharge: 'none',
    description: `${item.weaponDamage}.${masteryNote}`.trim(),
  };
}

/**
 * Gera habilidades e recursos estruturados automáticos conforme classe, subclasse, espécie, talentos e armas equipadas (SRD 5.2).
 */
export function buildDefaultFeaturesForCharacter(
  input: AutoFeatureContext | string,
  legacyLevel?: number,
  legacyAbilities?: Record<AbilityName, AbilityScore>,
  legacySpeciesName?: string
): StructuredFeature[] {
  const ctx: AutoFeatureContext =
    typeof input === 'string'
      ? {
          className: input,
          level: legacyLevel ?? 1,
          abilities: legacyAbilities as Record<AbilityName, AbilityScore>,
          speciesName: legacySpeciesName,
        }
      : input;

  const hasIdentity = Boolean(
    ctx.className?.trim() ||
      ctx.speciesName?.trim() ||
      ctx.originFeat?.trim() ||
      (ctx.feats && ctx.feats.length > 0) ||
      (ctx.inventory && ctx.inventory.some((it) => it.equipped && it.weaponDamage))
  );
  if (!hasIdentity && (ctx.level || 0) <= 0) {
    return [];
  }

  const lvl = Math.max(1, Math.min(20, Math.floor(ctx.level || 1)));
  const profBonus =
    ctx.overrideProficiencyBonus !== undefined && !isNaN(ctx.overrideProficiencyBonus)
      ? ctx.overrideProficiencyBonus
      : Math.ceil(lvl / 4) + 1;
  const srdClass = findSrdClassByName(ctx.className);
  const subNorm = normalizeLookupText(ctx.subclass);
  const modOf = (ab: AbilityName) => {
    const entry = ctx.abilities[ab];
    if (entry?.overrideModifier !== undefined && !isNaN(entry.overrideModifier)) {
      return entry.overrideModifier;
    }
    const val = entry?.value ?? 10;
    return val <= 0 ? 0 : Math.floor((val - 10) / 2);
  };

  const list: StructuredFeature[] = [];
  const pushClass = (
    slug: string,
    item: Omit<StructuredFeature, 'id' | 'autoKey' | 'category'>
  ) => {
    const id = `auto_class_${slug}`;
    list.push({ ...item, id, autoKey: id, category: 'class' });
  };
  const pushSub = (
    slug: string,
    item: Omit<StructuredFeature, 'id' | 'autoKey' | 'category'>
  ) => {
    const id = `auto_sub_${slug}`;
    list.push({ ...item, id, autoKey: id, category: 'subclass' });
  };
  const pushSpecies = (
    slug: string,
    item: Omit<StructuredFeature, 'id' | 'autoKey' | 'category'>
  ) => {
    const id = `auto_species_${slug}`;
    list.push({ ...item, id, autoKey: id, category: 'species' });
  };
  const pushFeat = (
    slug: string,
    item: Omit<StructuredFeature, 'id' | 'autoKey' | 'category'>
  ) => {
    const id = `auto_feat_${slug}`;
    list.push({ ...item, id, autoKey: id, category: 'feat' });
  };

  if (srdClass) {
    switch (srdClass.id) {
      case 'barbaro': {
        const rages = lvl >= 17 ? 6 : lvl >= 12 ? 5 : lvl >= 6 ? 4 : lvl >= 3 ? 3 : 2;
        const rageDmg = lvl >= 16 ? 4 : lvl >= 9 ? 3 : 2;
        const masteries = lvl >= 10 ? 4 : lvl >= 4 ? 3 : 2;
        pushClass('furia', {
          name: 'Fúria',
          source: 'Bárbaro',
          actionType: 'bonus',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: rageDmg,
          maxUses: rages,
          currentUses: rages,
          recharge: 'short-one-long-all',
          description: `Resistência a dano contundente, cortante e perfurante, Vantagem em FOR e +${rageDmg} de dano corpo a corpo com FOR.`,
        });
        pushClass('defesa_sem_armadura', {
          name: 'Defesa sem Armadura',
          source: 'Bárbaro',
          actionType: 'passive',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: 0,
          currentUses: 0,
          recharge: 'none',
          description: 'Sem armadura, sua C.A. base é 10 + DES + CON (compatível com Escudo).',
        });
        pushClass('maestria_arma', {
          name: `Maestria em Arma (${masteries})`,
          source: 'Bárbaro',
          actionType: 'passive',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: 0,
          currentUses: 0,
          recharge: 'none',
          description: `Aplica propriedades de Maestria em até ${masteries} armas corpo a corpo escolhidas.`,
        });
        if (lvl >= 2) {
          pushClass('ataque_descuidado', {
            name: 'Ataque Descuidado',
            source: 'Bárbaro · Nv 2',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: 'No 1º ataque do turno, ganha Vantagem com FOR; ataques contra você têm Vantagem até o próximo turno.',
          });
          pushClass('sentido_perigo', {
            name: 'Sentido de Perigo',
            source: 'Bárbaro · Nv 2',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: 'Vantagem em salvaguardas de DES enquanto não estiver Incapacitado.',
          });
        }
        if (lvl >= 5) {
          pushClass('ataque_extra', {
            name: 'Ataque Extra (2×)',
            source: 'Bárbaro · Nv 5',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: 'Realiza 2 ataques ao usar a ação Atacar; +3 m de deslocamento sem armadura pesada.',
          });
        }
        if (lvl >= 7) {
          pushClass('instinto_selvagem', {
            name: 'Instinto Selvagem',
            source: 'Bárbaro · Nv 7',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: 'Vantagem em jogadas de Iniciativa.',
          });
        }
        if (lvl >= 9) {
          const brutalDice = lvl >= 17 ? 2 : 1;
          pushClass('golpe_brutal', {
            name: 'Golpe Brutal',
            source: 'Bárbaro · Nv 9',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: brutalDice,
            diceSides: 10,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: `Abdica de Vantagem do Ataque Descuidado para causar +${brutalDice}d10 extras e efeito tático.`,
          });
        }
        if (lvl >= 3 && subNorm.includes('berserker')) {
          pushSub('frenesi', {
            name: 'Frenesi',
            source: 'Berserker · Nv 3',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: rageDmg,
            diceSides: 6,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: `Em Fúria, soma ${rageDmg}d6 de dano extra no 1º acerto por turno com Ataque Descuidado.`,
          });
          if (lvl >= 6) {
            pushSub('furia_inabalavel', {
              name: 'Fúria Inabalável',
              source: 'Berserker · Nv 6',
              actionType: 'passive',
              effectType: 'resource',
              diceCount: 0,
              diceSides: 0,
              abilityMod: 'none',
              flatBonus: 0,
              maxUses: 0,
              currentUses: 0,
              recharge: 'none',
              description: 'Imune a Amedrontado e Enfeitiçado enquanto estiver em Fúria.',
            });
          }
          if (lvl >= 10) {
            pushSub('retaliacao', {
              name: 'Retaliação',
              source: 'Berserker · Nv 10',
              actionType: 'reaction',
              effectType: 'resource',
              diceCount: 0,
              diceSides: 0,
              abilityMod: 'none',
              flatBonus: 0,
              maxUses: 0,
              currentUses: 0,
              recharge: 'none',
              description: 'Reação: realiza 1 ataque corpo a corpo quando inimigo a 1,5 m causar dano.',
            });
          }
        }
        break;
      }

      case 'bardo': {
        const carMod = Math.max(1, modOf('CAR'));
        const die: 6 | 8 | 10 | 12 = lvl >= 15 ? 12 : lvl >= 10 ? 10 : lvl >= 5 ? 8 : 6;
        pushClass('inspiracao_bardo', {
          name: 'Inspiração de Bardo',
          source: 'Bardo',
          actionType: 'bonus',
          effectType: 'resource',
          diceCount: 1,
          diceSides: die,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: carMod,
          currentUses: carMod,
          recharge: lvl >= 5 ? 'short' : 'long',
          description: `Concede 1d${die} para somar em Testes de D20 de um aliado a até 18 m.`,
        });
        if (lvl >= 2) {
          pushClass('versatilidade', {
            name: 'Versatilidade',
            source: 'Bardo · Nv 2',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: Math.floor(profBonus / 2),
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: `Soma metade da Proficiência (+${Math.floor(profBonus / 2)}) em testes de perícia sem proficiência.`,
          });
        }
        if (lvl >= 7) {
          pushClass('contra_encanto', {
            name: 'Contra-Encanto',
            source: 'Bardo · Nv 7',
            actionType: 'reaction',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: 'Reação para permitir rerrolagem com Vantagem contra Amedrontado ou Enfeitiçado a 9 m.',
          });
        }
        if (lvl >= 3 && subNorm.includes('conhecimento')) {
          pushSub('palavras_cortantes', {
            name: 'Palavras Cortantes',
            source: 'Conhecimento · Nv 3',
            actionType: 'reaction',
            effectType: 'resource',
            diceCount: 1,
            diceSides: die,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: `Gasta 1 Inspiração de Bardo (Reação) para subtrair 1d${die} de ataque, dano ou teste inimigo a 18 m.`,
          });
          if (lvl >= 6) {
            pushSub('segredos_magicos', {
              name: 'Descobertas Mágicas',
              source: 'Conhecimento · Nv 6',
              actionType: 'passive',
              effectType: 'resource',
              diceCount: 0,
              diceSides: 0,
              abilityMod: 'none',
              flatBonus: 0,
              maxUses: 0,
              currentUses: 0,
              recharge: 'none',
              description: 'Prepara 2 magias da lista de Clérigo, Druida ou Mago.',
            });
          }
        }
        break;
      }

      case 'bruxo': {
        const invCount =
          lvl >= 18 ? 10 : lvl >= 15 ? 9 : lvl >= 12 ? 8 : lvl >= 9 ? 7 : lvl >= 7 ? 6 : lvl >= 5 ? 5 : lvl >= 2 ? 3 : 1;
        pushClass('invocacoes_misticas', {
          name: `Invocações Místicas (${invCount})`,
          source: 'Bruxo',
          actionType: 'passive',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: 0,
          currentUses: 0,
          recharge: 'none',
          description: `${invCount} invocação(ões) mística(s) ativas e Magia de Pacto (espaços recuperam em Descanso Curto).`,
        });
        if (lvl >= 2) {
          pushClass('astucia_magica', {
            name: 'Astúcia Mágica',
            source: 'Bruxo · Nv 2',
            actionType: 'action',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 1,
            currentUses: 1,
            recharge: 'long',
            description: 'Rito de 1 min que recupera metade dos espaços de Magia de Pacto (arredondado p/ cima).',
          });
        }
        if (lvl >= 11) {
          const arcMax = lvl >= 17 ? '9º' : lvl >= 15 ? '8º' : lvl >= 13 ? '7º' : '6º';
          pushClass('arcana_mistica', {
            name: `Arcana Mística (até ${arcMax})`,
            source: 'Bruxo · Nv 11+',
            actionType: 'action',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 1,
            currentUses: 1,
            recharge: 'long',
            description: `Conjura 1 magia de cada círculo superior desbloqueado (até ${arcMax}) sem gastar espaço.`,
          });
        }
        if (lvl >= 3 && subNorm.includes('infero')) {
          pushSub('bencao_obscuro', {
            name: 'Bênção do Obscuro',
            source: 'Ínfero · Nv 3',
            actionType: 'passive',
            effectType: 'temp-hp',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'CAR',
            flatBonus: 0,
            addLevel: true,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: 'Ao reduzir um inimigo a 0 PV, ganha PV Temporários iguais a CAR + Nível de Bruxo.',
          });
          if (lvl >= 6) {
            pushSub('sorte_obscuro', {
              name: 'Sorte do Próprio Obscuro',
              source: 'Ínfero · Nv 6',
              actionType: 'passive',
              effectType: 'resource',
              diceCount: 1,
              diceSides: 10,
              abilityMod: 'none',
              flatBonus: 0,
              maxUses: 1,
              currentUses: 1,
              recharge: 'long',
              description: 'Soma 1d10 em um teste de atributo ou salvaguarda após rolar.',
            });
          }
          if (lvl >= 10) {
            pushSub('resiliencia_infera', {
              name: 'Resiliência Ínfera',
              source: 'Ínfero · Nv 10',
              actionType: 'passive',
              effectType: 'resource',
              diceCount: 0,
              diceSides: 0,
              abilityMod: 'none',
              flatBonus: 0,
              maxUses: 0,
              currentUses: 0,
              recharge: 'none',
              description: 'Escolhe 1 tipo de dano ao fim de cada descanso para ter Resistência.',
            });
          }
        }
        break;
      }

      case 'clerigo': {
        pushClass('ordem_divina', {
          name: 'Ordem Divina',
          source: 'Clérigo',
          actionType: 'passive',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: 0,
          currentUses: 0,
          recharge: 'none',
          description: 'Protetor (armas marciais + armadura pesada) ou Taumaturgo (+1 truque e +SAB em Arcanismo/Religião).',
        });
        if (lvl >= 2) {
          const uses = lvl >= 18 ? 4 : lvl >= 6 ? 3 : 2;
          const sparkDice = lvl >= 18 ? 4 : lvl >= 13 ? 3 : lvl >= 7 ? 2 : 1;
          pushClass('canalizar_clerigo', {
            name: 'Centelha Divina (Canalizar)',
            source: 'Clérigo · Nv 2',
            actionType: 'action',
            effectType: 'heal',
            diceCount: sparkDice,
            diceSides: 8,
            abilityMod: 'SAB',
            flatBonus: 0,
            maxUses: uses,
            currentUses: uses,
            recharge: 'short-one-long-all',
            description: `Gasta Canalizar Divindade para curar ${sparkDice}d8 + SAB a 9 m (ou causar dano radiante/necrótico). Também alimenta Expulsar Mortos-Vivos.`,
          });
        }
        if (lvl >= 7) {
          const strikeDice = lvl >= 14 ? 2 : 1;
          pushClass('golpes_abencoados', {
            name: 'Golpes Abençoados',
            source: 'Clérigo · Nv 7',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: strikeDice,
            diceSides: 8,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: `1×/turno causa +${strikeDice}d8 radiante com arma (ou soma SAB no dano de truque).`,
          });
        }
        if (lvl >= 10) {
          pushClass('intervencao_divina', {
            name: 'Intervenção Divina',
            source: 'Clérigo · Nv 10',
            actionType: 'action',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 1,
            currentUses: 1,
            recharge: 'long',
            description: 'Conjura qualquer magia de Clérigo até 5º círculo sem gastar espaço nem material.',
          });
        }
        if (lvl >= 3 && subNorm.includes('vida')) {
          pushSub('discipulo_vida', {
            name: 'Discípulo da Vida',
            source: 'Vida · Nv 3',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 2,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: 'Magias de cura com espaço restauram +(2 + círculo da magia) PV adicionais.',
          });
          pushSub('preservar_vida', {
            name: 'Preservar a Vida',
            source: 'Vida · Nv 3',
            actionType: 'action',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: lvl * 5,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: `Gasta Canalizar Divindade para distribuir até ${lvl * 5} PV de cura entre criaturas a 9 m (até metade do máx.).`,
          });
        }
        break;
      }

      case 'druida': {
        pushClass('ordem_primal', {
          name: 'Ordem Primal',
          source: 'Druida',
          actionType: 'passive',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: 0,
          currentUses: 0,
          recharge: 'none',
          description: 'Guardião (armas marciais + médias) ou Mago (+1 truque e +SAB em Arcanismo/Natureza). Falar com Animais sempre preparada.',
        });
        if (lvl >= 2) {
          const uses = lvl >= 17 ? 4 : lvl >= 6 ? 3 : 2;
          pushClass('forma_selvagem', {
            name: 'Forma Selvagem',
            source: 'Druida · Nv 2',
            actionType: 'bonus',
            effectType: 'temp-hp',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            addLevel: true,
            maxUses: uses,
            currentUses: uses,
            recharge: 'short-one-long-all',
            description: `Assume forma animal por até ${Math.max(1, Math.floor(lvl / 2))} h e ganha PV Temp. igual ao nível.`,
          });
        }
        if (lvl >= 5) {
          pushClass('ressurgencia_selvagem', {
            name: 'Ressurgência Selvagem',
            source: 'Druida · Nv 5',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: 'Pode gastar espaço de magia (sem ação) para ganhar 1 uso de Forma Selvagem.',
          });
        }
        if (lvl >= 3 && subNorm.includes('terra')) {
          const aidDice = lvl >= 14 ? 4 : lvl >= 10 ? 3 : 2;
          pushSub('auxilio_terra', {
            name: 'Auxílio da Terra',
            source: 'Terra · Nv 3',
            actionType: 'action',
            effectType: 'heal',
            diceCount: aidDice,
            diceSides: 6,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: `Gasta Forma Selvagem: cura ${aidDice}d6 PV a um aliado (ou causa ${aidDice}d6 necrótico em esfera de 3 m).`,
          });
          if (lvl >= 6) {
            pushSub('recuperacao_natural', {
              name: 'Recuperação Natural',
              source: 'Terra · Nv 6',
              actionType: 'passive',
              effectType: 'resource',
              diceCount: 0,
              diceSides: 0,
              abilityMod: 'none',
              flatBonus: Math.ceil(lvl / 2),
              maxUses: 1,
              currentUses: 1,
              recharge: 'long',
              description: `No Descanso Curto, recupera soma de círculos até ${Math.ceil(lvl / 2)} (máx. 5º).`,
            });
          }
        }
        break;
      }

      case 'feiticeiro': {
        pushClass('feiticaria_inata', {
          name: 'Feitiçaria Inata',
          source: 'Feiticeiro',
          actionType: 'bonus',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: 1,
          maxUses: 2,
          currentUses: 2,
          recharge: 'long',
          description: '+1 na CD de magias de Feiticeiro e Vantagem nos ataques mágicos por 1 min.',
        });
        if (lvl >= 2) {
          pushClass('pontos_feiticaria', {
            name: 'Pontos de Feitiçaria',
            source: 'Feiticeiro · Nv 2',
            actionType: 'bonus',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: lvl,
            currentUses: lvl,
            recharge: 'long',
            description: 'Alimenta Metamagia e conversão de espaços de magia (Fonte de Magia).',
          });
        }
        if (lvl >= 5) {
          pushClass('restauracao_feiticeira', {
            name: 'Restauração Feiticeira',
            source: 'Feiticeiro · Nv 5',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: Math.floor(lvl / 2),
            maxUses: 1,
            currentUses: 1,
            recharge: 'long',
            description: `Em Descanso Curto, recupera até ${Math.floor(lvl / 2)} Pontos de Feitiçaria.`,
          });
        }
        if (lvl >= 3 && subNorm.includes('dracon')) {
          pushSub('resiliencia_draconica', {
            name: 'Resiliência Dracônica',
            source: 'Dracônica · Nv 3',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: lvl,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: '+1 PV máx/nível e C.A. base 10 + DES + CAR sem armadura.',
          });
          if (lvl >= 6) {
            pushSub('afinidade_elemental', {
              name: 'Afinidade Elemental',
              source: 'Dracônica · Nv 6',
              actionType: 'passive',
              effectType: 'resource',
              diceCount: 0,
              diceSides: 0,
              abilityMod: 'CAR',
              flatBonus: 0,
              maxUses: 0,
              currentUses: 0,
              recharge: 'none',
              description: 'Resistência ao elemento dracônico e soma CAR ao dano de magias desse elemento.',
            });
          }
          if (lvl >= 14) {
            pushSub('asas_dragao', {
              name: 'Asas de Dragão',
              source: 'Dracônica · Nv 14',
              actionType: 'bonus',
              effectType: 'resource',
              diceCount: 0,
              diceSides: 0,
              abilityMod: 'none',
              flatBonus: 0,
              maxUses: 1,
              currentUses: 1,
              recharge: 'long',
              description: 'Manifesta asas com deslocamento de voo de 18 m por 1 hora.',
            });
          }
        }
        break;
      }

      case 'guardiao': {
        const fav = lvl >= 17 ? 6 : lvl >= 13 ? 5 : lvl >= 9 ? 4 : lvl >= 5 ? 3 : 2;
        pushClass('inimigo_favorito', {
          name: 'Inimigo Favorito (Marca)',
          source: 'Guardião',
          actionType: 'bonus',
          effectType: 'resource',
          diceCount: 1,
          diceSides: 6,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: fav,
          currentUses: fav,
          recharge: 'long',
          description: 'Conjura Marca do Caçador sem gastar espaço de magia (+1d6 energia por acerto).',
        });
        pushClass('maestria_arma_guardiao', {
          name: 'Maestria em Arma (2)',
          source: 'Guardião',
          actionType: 'passive',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: 0,
          currentUses: 0,
          recharge: 'none',
          description: 'Aplica propriedades de Maestria em 2 armas escolhidas; Estilo de Luta no Nv 2.',
        });
        if (lvl >= 5) {
          pushClass('ataque_extra_guardiao', {
            name: 'Ataque Extra (2×)',
            source: 'Guardião · Nv 5',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: `Realiza 2 ataques por ação Atacar.${lvl >= 6 ? ' (+3 m desloc., natação e escalada em Andarilho).' : ''}`,
          });
        }
        if (lvl >= 10) {
          const sabUses = Math.max(1, modOf('SAB'));
          pushClass('incansavel', {
            name: 'Incansável',
            source: 'Guardião · Nv 10',
            actionType: 'action',
            effectType: 'temp-hp',
            diceCount: 1,
            diceSides: 8,
            abilityMod: 'SAB',
            flatBonus: 0,
            maxUses: sabUses,
            currentUses: sabUses,
            recharge: 'long',
            description: 'Ganha 1d8 + SAB PV Temporários e reduz Exaustão em 1 nível no Descanso Curto.',
          });
        }
        if (lvl >= 3 && subNorm.includes('cacador')) {
          pushSub('presa_cacador', {
            name: 'Presa do Caçador',
            source: 'Caçador · Nv 3',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 1,
            diceSides: 8,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: 'Matador de Colossos (+1d8 1×/turno em alvo ferido) ou Destruidor de Hordas (ataque extra adjacente).',
          });
        }
        break;
      }

      case 'guerreiro': {
        const swUses = lvl >= 10 ? 4 : lvl >= 4 ? 3 : 2;
        const masteries = lvl >= 16 ? 6 : lvl >= 10 ? 5 : lvl >= 4 ? 4 : 3;
        pushClass('retomar_folego', {
          name: 'Retomar o Fôlego',
          source: 'Guerreiro',
          actionType: 'bonus',
          effectType: 'heal',
          diceCount: 1,
          diceSides: 10,
          abilityMod: 'none',
          flatBonus: 0,
          addLevel: true,
          maxUses: swUses,
          currentUses: swUses,
          recharge: 'short-one-long-all',
          description: 'Recupera 1d10 + nível de Guerreiro em Pontos de Vida.',
        });
        pushClass('maestria_guerreiro', {
          name: `Maestria em Arma (${masteries})`,
          source: 'Guerreiro',
          actionType: 'passive',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: 0,
          currentUses: 0,
          recharge: 'none',
          description: `Estilo de Luta ativo e domínio de Maestria em ${masteries} armas.`,
        });
        if (lvl >= 2) {
          const surgeUses = lvl >= 17 ? 2 : 1;
          pushClass('surto_acao', {
            name: 'Surto de Ação',
            source: 'Guerreiro · Nv 2',
            actionType: 'bonus',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: surgeUses,
            currentUses: surgeUses,
            recharge: 'short',
            description: 'Concede 1 ação adicional no turno (exceto Usar Magia).',
          });
        }
        if (lvl >= 5) {
          const numAttacks = lvl >= 20 ? 4 : lvl >= 11 ? 3 : 2;
          pushClass('ataque_extra_guerreiro', {
            name: `Ataque Extra (${numAttacks}×)`,
            source: 'Guerreiro · Nv 5+',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: `Realiza ${numAttacks} ataques sempre que usar a ação Atacar.`,
          });
        }
        if (lvl >= 9) {
          const indomUses = lvl >= 17 ? 3 : lvl >= 13 ? 2 : 1;
          pushClass('indomavel', {
            name: 'Indomável',
            source: 'Guerreiro · Nv 9+',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: lvl,
            maxUses: indomUses,
            currentUses: indomUses,
            recharge: 'long',
            description: `Refaz uma salvaguarda que falhou somando +${lvl} (nível de Guerreiro) à nova rolagem.`,
          });
        }
        if (lvl >= 3 && subNorm.includes('campeao')) {
          const critRange = lvl >= 15 ? '18–20' : '19–20';
          pushSub('critico_aprimorado', {
            name: `Crítico Aprimorado (${critRange})`,
            source: 'Campeão · Nv 3',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: `Ataques com armas obtêm Acerto Crítico com ${critRange} no d20; Vantagem em Iniciativa e Atletismo.${lvl >= 10 ? ' Guerreiro Heroico: ganha Inspiração no início do turno se estiver sem.' : ''}`,
          });
        }
        break;
      }

      case 'ladino': {
        pushClass('ataque_furtivo', {
          name: 'Ataque Furtivo',
          source: 'Ladino',
          actionType: 'passive',
          effectType: 'attack',
          diceCount: Math.ceil(lvl / 2),
          diceSides: 6,
          abilityMod: 'DES',
          flatBonus: 0,
          addProficiency: true,
          maxUses: 0,
          currentUses: 0,
          recharge: 'none',
          description: '1×/turno adiciona dados extras de d6 com Vantagem ou aliado a 1,5 m (arma de Acuidade ou distância).',
        });
        if (lvl >= 2) {
          pushClass('acao_ardilosa', {
            name: 'Ação Ardilosa',
            source: 'Ladino · Nv 2',
            actionType: 'bonus',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: 'Usa Disparada, Desengajar ou Esconder como Ação Bônus.',
          });
        }
        if (lvl >= 5) {
          pushClass('esquiva_sobrenatural', {
            name: 'Esquiva Sobrenatural',
            source: 'Ladino · Nv 5',
            actionType: 'reaction',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: 'Reação: reduz à metade o dano de um ataque que acertou você. Golpe Ardiloso disponível.',
          });
        }
        if (lvl >= 7) {
          pushClass('evasao_ladino', {
            name: 'Evasão',
            source: 'Ladino · Nv 7',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: 'Salvaguarda de DES: 0 dano se passar, metade se falhar.',
          });
        }
        if (lvl >= 3 && subNorm.includes('ladrao')) {
          pushSub('maos_rapidas', {
            name: 'Mãos Rápidas',
            source: 'Ladrão · Nv 3',
            actionType: 'bonus',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: 'Usa Ação Ardilosa para Prestidigitação, Usar Objeto ou Usar Item Mágico; escalada sem penalidade.',
          });
        }
        break;
      }

      case 'mago': {
        pushClass('recuperacao_arcana', {
          name: 'Recuperação Arcana',
          source: 'Mago',
          actionType: 'action',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: Math.ceil(lvl / 2),
          maxUses: 1,
          currentUses: 1,
          recharge: 'long',
          description: `No Descanso Curto, recupera soma de círculos até ${Math.ceil(lvl / 2)} (máx. 5º círculo).`,
        });
        pushClass('adepto_rituais', {
          name: 'Adepto de Rituais',
          source: 'Mago',
          actionType: 'passive',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: 0,
          currentUses: 0,
          recharge: 'none',
          description: `Conjura magias com o rótulo Ritual direto do grimório (+10 min).${lvl >= 2 ? ' Estudioso: Especialização em perícia acadêmica.' : ''}`,
        });
        if (lvl >= 3 && subNorm.includes('evocador')) {
          pushSub('esculpir_magias', {
            name: 'Esculpir Magias',
            source: 'Evocador · Nv 3',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: `Protege (1 + círculo) aliados de evocações em área (passam automaticamente e sofrem 0 dano).${lvl >= 6 ? ' Truque Potente ativo.' : ''}${lvl >= 10 ? ' +INT no dano de Evocação.' : ''}`,
          });
        }
        break;
      }

      case 'monge': {
        const maDie: 6 | 8 | 10 | 12 = lvl >= 17 ? 12 : lvl >= 11 ? 10 : lvl >= 5 ? 8 : 6;
        pushClass('artes_marciais', {
          name: 'Ataque Desarmado (Artes Marciais)',
          source: 'Monge',
          actionType: 'action',
          effectType: 'attack',
          diceCount: 1,
          diceSides: maDie,
          abilityMod: 'DES',
          flatBonus: 0,
          addProficiency: true,
          maxUses: 0,
          currentUses: 0,
          recharge: 'none',
          description: `Usa 1d${maDie} + DES no dano e no ataque; permite ataque desarmado como Ação Bônus e Defesa sem Armadura (10 + DES + SAB).`,
        });
        if (lvl >= 2) {
          pushClass('pontos_foco', {
            name: 'Pontos de Foco',
            source: 'Monge · Nv 2',
            actionType: 'bonus',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: lvl,
            currentUses: lvl,
            recharge: 'short',
            description: 'Alimenta Torrente de Golpes, Defesa Paciente, Passo do Vento e Golpe Atordoante (Nv 5+).',
          });
        }
        if (lvl >= 3) {
          pushClass('desviar_ataques', {
            name: 'Desviar Ataques',
            source: 'Monge · Nv 3',
            actionType: 'reaction',
            effectType: 'resource',
            diceCount: 1,
            diceSides: 10,
            abilityMod: 'DES',
            flatBonus: 0,
            addLevel: true,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: 'Reação: reduz dano físico recebido em 1d10 + DES + Nível de Monge.',
          });
        }
        if (lvl >= 5) {
          pushClass('ataque_extra_monge', {
            name: 'Ataque Extra & Golpe Atordoante',
            source: 'Monge · Nv 5',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: `2 ataques por ação Atacar; 1×/turno gasta 1 pt de Foco para tentar Atordoar (salvaguarda CON).${lvl >= 7 ? ' Evasão ativa.' : ''}`,
          });
        }
        if (lvl >= 3 && subNorm.includes('mao aberta')) {
          pushSub('tecnica_mao_aberta', {
            name: 'Técnica da Mão Aberta',
            source: 'Mão Aberta · Nv 3',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: 'Ao acertar com Torrente de Golpes: empurra 4,5 m (FOR), derruba (DES) ou impede reações.',
          });
          if (lvl >= 6) {
            const sabUses = Math.max(1, modOf('SAB'));
            pushSub('integridade_corporal', {
              name: 'Integridade Corporal',
              source: 'Mão Aberta · Nv 6',
              actionType: 'bonus',
              effectType: 'heal',
              diceCount: 1,
              diceSides: maDie,
              abilityMod: 'SAB',
              flatBonus: 0,
              maxUses: sabUses,
              currentUses: sabUses,
              recharge: 'long',
              description: `Recupera 1d${maDie} + SAB em PV como Ação Bônus.`,
            });
          }
        }
        break;
      }

      case 'paladino': {
        pushClass('maos_consagradas', {
          name: 'Mãos Consagradas (Reserva de Cura)',
          source: 'Paladino',
          actionType: 'bonus',
          effectType: 'pool-heal',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: lvl * 5,
          currentUses: lvl * 5,
          recharge: 'long',
          description: `Reserva de ${lvl * 5} PV para curar ao toque como Ação Bônus (ou 5 pts para curar Envenenado).`,
        });
        if (lvl >= 2) {
          pushClass('destruicao_divina', {
            name: 'Destruição Divina',
            source: 'Paladino · Nv 2',
            actionType: 'bonus',
            effectType: 'resource',
            diceCount: 2,
            diceSides: 8,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: 1,
            currentUses: 1,
            recharge: 'long',
            description: '1×/Descanso Longo conjura sem espaço (+2d8 radiante ao acertar; +1d8 por círculo acima do 1º ou vs mortos-vivos/corruptores).',
          });
        }
        if (lvl >= 3) {
          const uses = lvl >= 11 ? 3 : 2;
          pushClass('canalizar_paladino', {
            name: 'Canalizar Divindade',
            source: 'Paladino · Nv 3',
            actionType: 'bonus',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: 0,
            maxUses: uses,
            currentUses: uses,
            recharge: 'short-one-long-all',
            description: 'Sentido Divino e poderes do Juramento Sagrado.',
          });
        }
        if (lvl >= 5) {
          const auraBonus = Math.max(1, modOf('CAR'));
          pushClass('ataque_extra_paladino', {
            name: lvl >= 6 ? 'Ataque Extra & Aura de Proteção' : 'Ataque Extra (2×)',
            source: lvl >= 6 ? 'Paladino · Nv 5–6' : 'Paladino · Nv 5',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: lvl >= 6 ? auraBonus : 0,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description:
              lvl >= 6
                ? `2 ataques por ação Atacar. Aura de Proteção soma +${auraBonus} (CAR) às salvaguardas suas e de aliados a ${lvl >= 18 ? '9 m' : '3 m'}.`
                : 'Realiza 2 ataques ao usar a ação Atacar.',
          });
        }
        if (lvl >= 3 && subNorm.includes('devocao')) {
          const carBonus = Math.max(1, modOf('CAR'));
          pushSub('arma_sagrada', {
            name: 'Arma Sagrada',
            source: 'Devoção · Nv 3',
            actionType: 'passive',
            effectType: 'resource',
            diceCount: 0,
            diceSides: 0,
            abilityMod: 'none',
            flatBonus: carBonus,
            maxUses: 0,
            currentUses: 0,
            recharge: 'none',
            description: `Gasta Canalizar Divindade ao usar Atacar: soma +${carBonus} (CAR) nas jogadas de ataque com a arma por 10 min.`,
          });
        }
        break;
      }
    }
  }

  // Espécies (SRD 5.2)
  const sp = findSrdSpeciesByName(ctx.speciesName);
  if (sp) {
    switch (sp.id) {
      case 'anao':
        pushSpecies('anao_tenacidade', {
          name: 'Tenacidade Anã & Linhagem',
          source: 'Anão',
          actionType: 'passive',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: lvl,
          maxUses: 0,
          currentUses: 0,
          recharge: 'none',
          description: `+${lvl} PV máximos (+1/nível), Visão no Escuro 36 m, Resistência a Veneno e Vantagem contra Envenenado.`,
        });
        break;
      case 'draconato': {
        const breathDice = lvl >= 17 ? 4 : lvl >= 11 ? 3 : lvl >= 5 ? 2 : 1;
        pushSpecies('draconato_sopro', {
          name: 'Arma de Sopro',
          source: 'Draconato',
          actionType: 'action',
          effectType: 'save-cd',
          diceCount: breathDice,
          diceSides: 10,
          abilityMod: 'CON',
          flatBonus: 0,
          addProficiency: true,
          saveTargetAbility: 'DES',
          damageType: 'Elemental',
          maxUses: profBonus,
          currentUses: profBonus,
          recharge: 'long',
          description: `Cone de 4,5 m ou linha de 9 m causando ${breathDice}d10 elemental (metade se passar). Resistência elemental e Visão no Escuro 18 m.`,
        });
        break;
      }
      case 'elfo':
      case 'elfo_silvestre':
      case 'elfo_drow':
        pushSpecies('elfo_transe', {
          name: 'Ancestralidade Feérica & Transe',
          source: sp.name,
          actionType: 'passive',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: 0,
          currentUses: 0,
          recharge: 'none',
          description: `${sp.mechanicalSummary} Sentidos Aguçados e descanso longo em 4 horas.`,
        });
        break;
      case 'gnomo':
        pushSpecies('gnomo_astucia', {
          name: 'Astúcia Gnômica',
          source: 'Gnomo',
          actionType: 'passive',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: 0,
          currentUses: 0,
          recharge: 'none',
          description: 'Vantagem em salvaguardas de INT, SAB e CAR; Visão no Escuro 18 m e truques de linhagem.',
        });
        break;
      case 'golias':
        pushSpecies('golias_ancestralidade', {
          name: 'Ancestralidade Gigante',
          source: 'Golias',
          actionType: 'bonus',
          effectType: 'resource',
          diceCount: 1,
          diceSides: 10,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: profBonus,
          currentUses: profBonus,
          recharge: 'long',
          description: `Efeito sobrenatural da linhagem gigante ao acertar ou sofrer dano.${lvl >= 5 ? ' Forma Grande (1×/Longo, Ação Bônus, +3 m por 10 min).' : ' Porte Poderoso.'}`,
        });
        break;
      case 'humano':
        pushSpecies('humano_versatil', {
          name: 'Engenhoso & Versátil',
          source: 'Humano',
          actionType: 'passive',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: 0,
          currentUses: 0,
          recharge: 'none',
          description: 'Recebe Inspiração Heroica ao terminar Descanso Longo, +1 perícia e +1 Talento de Origem extra.',
        });
        break;
      case 'orc':
        pushSpecies('orc_adrenalina', {
          name: 'Surto de Adrenalina',
          source: 'Orc',
          actionType: 'bonus',
          effectType: 'temp-hp',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: 0,
          addProficiency: true,
          maxUses: profBonus,
          currentUses: profBonus,
          recharge: 'short',
          description: `Disparada como Ação Bônus ganhando +${profBonus} PV Temporários; Tolerância Implacável (1×/Longo cai a 1 PV) e Visão no Escuro 36 m.`,
        });
        break;
      case 'pequenino':
        pushSpecies('pequenino_sorte', {
          name: 'Sorte & Bravura',
          source: 'Pequenino',
          actionType: 'passive',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: 0,
          currentUses: 0,
          recharge: 'none',
          description: 'Rerrola 1 natural em Testes de D20; Vantagem contra Amedrontado.',
        });
        break;
      case 'tiferino':
        pushSpecies('tiferino_legado', {
          name: 'Legado Planar',
          source: 'Tiferino',
          actionType: 'passive',
          effectType: 'resource',
          diceCount: 0,
          diceSides: 0,
          abilityMod: 'none',
          flatBonus: 0,
          maxUses: 0,
          currentUses: 0,
          recharge: 'none',
          description: 'Resistência planar, truque Taumaturgia, Visão no Escuro 18 m e magias inatas nos níveis 3 e 5.',
        });
        break;
    }
  }

  // Talentos de Origem & Talentos
  const allFeatNames = [ctx.originFeat, ...(ctx.feats || [])]
    .filter((f): f is string => Boolean(f && f.trim()));
  const seenFeatSlugs = new Set<string>();
  for (const rawFeatName of allFeatNames) {
    const fNorm = normalizeLookupText(rawFeatName);
    if (fNorm.includes('vigoroso') && !seenFeatSlugs.has('vigoroso')) {
      seenFeatSlugs.add('vigoroso');
      pushFeat('vigoroso', {
        name: 'Vigoroso',
        source: 'Talento',
        actionType: 'passive',
        effectType: 'resource',
        diceCount: 0,
        diceSides: 0,
        abilityMod: 'none',
        flatBonus: lvl * 2,
        maxUses: 0,
        currentUses: 0,
        recharge: 'none',
        description: `Concede +${lvl * 2} PV máximos (+2 por nível do personagem).`,
      });
    } else if (fNorm === 'alerta' && !seenFeatSlugs.has('alerta')) {
      seenFeatSlugs.add('alerta');
      pushFeat('alerta', {
        name: 'Alerta',
        source: 'Talento',
        actionType: 'passive',
        effectType: 'resource',
        diceCount: 0,
        diceSides: 0,
        abilityMod: 'none',
        flatBonus: profBonus,
        maxUses: 0,
        currentUses: 0,
        recharge: 'none',
        description: `Soma Proficiência (+${profBonus}) à Iniciativa; pode trocar iniciativa com um aliado voluntário.`,
      });
    } else if (fNorm.includes('atacante selvagem') && !seenFeatSlugs.has('atacante_selvagem')) {
      seenFeatSlugs.add('atacante_selvagem');
      pushFeat('atacante_selvagem', {
        name: 'Atacante Selvagem',
        source: 'Talento',
        actionType: 'passive',
        effectType: 'resource',
        diceCount: 0,
        diceSides: 0,
        abilityMod: 'none',
        flatBonus: 0,
        maxUses: 0,
        currentUses: 0,
        recharge: 'none',
        description: '1×/turno ao acertar com arma, joga os dados de dano duas vezes e escolhe o maior resultado.',
      });
    } else if (fNorm.includes('habilidoso') && !seenFeatSlugs.has('habilidoso')) {
      seenFeatSlugs.add('habilidoso');
      pushFeat('habilidoso', {
        name: 'Habilidoso',
        source: 'Talento',
        actionType: 'passive',
        effectType: 'resource',
        diceCount: 0,
        diceSides: 0,
        abilityMod: 'none',
        flatBonus: 0,
        maxUses: 0,
        currentUses: 0,
        recharge: 'none',
        description: 'Concede proficiência em qualquer combinação de 3 perícias ou ferramentas.',
      });
    } else if (fNorm.includes('iniciado em magia') && !seenFeatSlugs.has('iniciado_magia')) {
      seenFeatSlugs.add('iniciado_magia');
      pushFeat('iniciado_magia', {
        name: rawFeatName.trim(),
        source: 'Talento',
        actionType: 'action',
        effectType: 'resource',
        diceCount: 0,
        diceSides: 0,
        abilityMod: 'none',
        flatBonus: 0,
        maxUses: 1,
        currentUses: 1,
        recharge: 'long',
        description: '2 truques e 1 magia de 1º círculo sempre preparada (conjura 1×/Descanso Longo sem gastar espaço).',
      });
    }
  }

  // Armas equipadas no Inventário -> ações de combate automáticas
  if (ctx.inventory) {
    for (const item of ctx.inventory) {
      const wpnFeat = parseWeaponToAutoFeature(item, ctx.abilities);
      if (wpnFeat) {
        list.push(wpnFeat);
      }
    }
  }

  return list;
}

function isLegacyOrAutoFeature(f: StructuredFeature): boolean {
  return Boolean(
    f.autoKey ||
      f.id.startsWith('auto_') ||
      f.id.startsWith('class_') ||
      f.id.startsWith('species_')
  );
}

function findPreviousFeatureMatch(
  generated: StructuredFeature,
  existing: StructuredFeature[]
): StructuredFeature | undefined {
  const byId = existing.find((e) => e.id === generated.id);
  if (byId) return byId;
  // Migra IDs antigos (ex: class_retomar_folego -> auto_class_retomar_folego)
  const slug = generated.id.replace(/^auto_(class|sub|species|feat)_/, '');
  return existing.find(
    (e) => e.id === `class_${slug}` || e.id === `species_${slug}`
  );
}

/**
 * Reconcilia automaticamente todas as habilidades derivadas de classe, subclasse, espécie, talentos e armas equipadas,
 * preservando cargas gastas, buffs ativos e personalizações feitas pelo jogador.
 */
export function reconcileAutoFeatures(sheet: CharacterSheet): CharacterSheet {
  const existing = sheet.features || [];
  const dismissed = new Set(sheet.dismissedAutoFeatureIds || []);
  const classList = sheet.profile.classes;
  const totalLevel = Math.max(1, Math.min(20, Math.floor(sheet.profile.level || 1)));
  const effectiveProfBonus =
    sheet.overrideProficiencyBonus !== undefined && !isNaN(sheet.overrideProficiencyBonus)
      ? sheet.overrideProficiencyBonus
      : Math.ceil(totalLevel / 4) + 1;

  let generated: StructuredFeature[] = [];
  if (classList && classList.length > 1) {
    const primary = classList[0];
    generated = buildDefaultFeaturesForCharacter({
      className: primary.className,
      subclass: primary.subclass,
      level: primary.level,
      abilities: sheet.abilities,
      speciesName: sheet.profile.race,
      originFeat: sheet.profile.originFeat,
      feats: sheet.profile.feats,
      inventory: sheet.inventory,
      overrideProficiencyBonus: effectiveProfBonus,
    });
    const seenIds = new Set(generated.map((f) => f.id));
    for (const extraCls of classList.slice(1)) {
      const extraFeatures = buildDefaultFeaturesForCharacter({
        className: extraCls.className,
        subclass: extraCls.subclass,
        level: extraCls.level,
        abilities: sheet.abilities,
        overrideProficiencyBonus: effectiveProfBonus,
      });
      for (const ef of extraFeatures) {
        if (!seenIds.has(ef.id)) {
          seenIds.add(ef.id);
          generated.push(ef);
        }
      }
    }
  } else {
    const single = classList?.[0];
    generated = buildDefaultFeaturesForCharacter({
      className: single?.className || sheet.profile.characterClass,
      subclass: single?.subclass ?? sheet.profile.subclass,
      level: single?.level ?? sheet.profile.level,
      abilities: sheet.abilities,
      speciesName: sheet.profile.race,
      originFeat: sheet.profile.originFeat,
      feats: sheet.profile.feats,
      inventory: sheet.inventory,
      overrideProficiencyBonus: sheet.overrideProficiencyBonus,
    });
  }

  const mergedAuto: StructuredFeature[] = [];
  for (const gen of generated) {
    if (dismissed.has(gen.id)) continue;
    const prev = findPreviousFeatureMatch(gen, existing);
    if (prev?.userModified) {
      mergedAuto.push({
        ...prev,
        id: gen.id,
        autoKey: gen.id,
        category: prev.category || gen.category,
      });
    } else if (prev) {
      const maxDelta = Math.max(0, gen.maxUses - prev.maxUses);
      const nextCurrent =
        gen.maxUses <= 0
          ? 0
          : Math.max(0, Math.min(gen.maxUses, prev.currentUses + maxDelta));
      mergedAuto.push({
        ...gen,
        currentUses: nextCurrent,
        acBuffActive: prev.acBuffActive,
      });
    } else {
      mergedAuto.push(gen);
    }
  }

  const customFeatures = existing.filter((f) => !isLegacyOrAutoFeature(f));
  const nextFeatures = [...mergedAuto, ...customFeatures];

  const unchanged =
    nextFeatures.length === existing.length &&
    nextFeatures.every((nf, idx) => {
      const ef = existing[idx];
      return (
        ef &&
        nf.id === ef.id &&
        nf.name === ef.name &&
        nf.source === ef.source &&
        nf.category === ef.category &&
        nf.actionType === ef.actionType &&
        nf.effectType === ef.effectType &&
        nf.diceCount === ef.diceCount &&
        nf.diceSides === ef.diceSides &&
        nf.abilityMod === ef.abilityMod &&
        nf.flatBonus === ef.flatBonus &&
        nf.addLevel === ef.addLevel &&
        nf.addProficiency === ef.addProficiency &&
        nf.saveTargetAbility === ef.saveTargetAbility &&
        nf.saveDcBonus === ef.saveDcBonus &&
        nf.damageType === ef.damageType &&
        nf.maxUses === ef.maxUses &&
        nf.currentUses === ef.currentUses &&
        nf.recharge === ef.recharge &&
        nf.description === ef.description &&
        Boolean(nf.acBuffActive) === Boolean(ef.acBuffActive) &&
        Boolean(nf.userModified) === Boolean(ef.userModified)
      );
    });

  if (unchanged) return sheet;

  return {
    ...sheet,
    features: nextFeatures,
  };
}
