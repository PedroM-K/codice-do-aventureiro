import React from 'react';
import type { CharacterSheet } from '../../types/dnd';
import {
  calcAbilityModifier,
  calcACTotal,
  calcProficiencyBonus,
  calcSkillTotal,
  calcSpellAttackMod,
  calcSpellSaveDC,
  formatModifier,
} from '../../utils/dndRules';

interface PrintableSheetProps {
  sheet: CharacterSheet;
}

export const PrintableSheet: React.FC<PrintableSheetProps> = ({ sheet }) => {
  const profBonus = calcProficiencyBonus(sheet.profile.level, sheet.overrideProficiencyBonus);
  const acInfo = calcACTotal(sheet.acBase, sheet.acBonuses, sheet.overrideAc);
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

  return (
    <div className="hidden print:block p-4 max-w-4xl mx-auto font-serif text-black bg-white">
      {/* Cabeçalho da Ficha */}
      <div className="border-b-2 border-black pb-3 mb-4 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight uppercase">
            {sheet.profile.name || 'Aventureiro Sem Nome'}
          </h1>
          <p className="text-sm italic">
            {[
              sheet.profile.characterClass,
              sheet.profile.level > 0 ? `Nível ${sheet.profile.level}` : '',
              sheet.profile.race,
            ]
              .filter(Boolean)
              .join(' • ') || '—'}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-xs uppercase tracking-wider">
            Antecedente: <strong>{sheet.profile.background || '—'}</strong>
          </p>
          <p className="font-mono text-xs uppercase tracking-wider">
            Bônus Proficiência: <strong>+{profBonus}</strong>
          </p>
        </div>
      </div>

      {/* Grid Principal: Vitals + Atributos + Perícias */}
      <div className="grid grid-cols-12 gap-4 mb-4">
        {/* Atributos (3 colunas) */}
        <div className="col-span-3 border border-black p-2 space-y-2">
          <h2 className="font-sans text-xs font-bold uppercase tracking-widest text-center border-b border-black pb-1">
            Atributos
          </h2>
          {(['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'] as const).map((key) => {
            const ability = sheet.abilities[key];
            const mod = calcAbilityModifier(ability.value, ability.overrideModifier);
            return (
              <div key={key} className="border border-black p-1 text-center">
                <span className="block text-[10px] uppercase font-bold">{key}</span>
                <span className="text-xl font-mono font-bold block">{formatModifier(mod)}</span>
                <span className="text-[10px] font-mono text-gray-700">({ability.value})</span>
              </div>
            );
          })}
        </div>

        {/* Status Vitais & Perícias (9 colunas) */}
        <div className="col-span-9 space-y-4">
          {/* Status Vitais */}
          <div className="grid grid-cols-4 gap-2 border border-black p-2 text-center">
            <div>
              <span className="block text-[9px] uppercase font-bold">C.A.</span>
              <span className="text-2xl font-mono font-bold">{acInfo.total}</span>
            </div>
            <div>
              <span className="block text-[9px] uppercase font-bold">PV Atual / Max</span>
              <span className="text-2xl font-mono font-bold">
                {sheet.hpCurrent} / {sheet.hpMax}
              </span>
            </div>
            <div>
              <span className="block text-[9px] uppercase font-bold">CD Magia</span>
              <span className="text-2xl font-mono font-bold">{spellDC.dc}</span>
            </div>
            <div>
              <span className="block text-[9px] uppercase font-bold">Ataque Mágico</span>
              <span className="text-2xl font-mono font-bold">{formatModifier(spellAtk.mod)}</span>
            </div>
          </div>

          {/* Perícias em 2 Colunas */}
          <div className="border border-black p-2">
            <h2 className="font-sans text-xs font-bold uppercase tracking-widest border-b border-black pb-1 mb-2">
              Perícias
            </h2>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
              {sheet.skills.map((skill) => {
                const { total } = calcSkillTotal(skill, sheet.abilities, profBonus);
                const mark =
                  skill.proficiency === 'expert'
                    ? '[E]'
                    : skill.proficiency === 'proficient'
                    ? '[P]'
                    : '[ ]';
                return (
                  <div key={skill.id} className="flex justify-between border-b border-gray-300 py-0.5">
                    <span>
                      <strong className="font-mono">{mark}</strong> {skill.name} ({skill.ability})
                    </span>
                    <span className="font-mono font-bold">{formatModifier(total)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Espaços de Magia e Magias Preparadas */}
      <div className="border border-black p-3 mb-4">
        <h2 className="font-sans text-xs font-bold uppercase tracking-widest border-b border-black pb-1 mb-2 flex justify-between">
          <span>Grimório de Magias</span>
          <span className="font-mono text-[10px]">Atributo: {sheet.spellcastingAbility || '—'}</span>
        </h2>

        {/* Espaços */}
        <div className="grid grid-cols-9 gap-1 text-center font-mono text-xs mb-3">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => {
            const slot = sheet.spellSlots[c];
            return (
              <div key={c} className="border border-black p-1">
                <span className="block text-[9px]">{c}º</span>
                <strong>{slot?.total || 0}</strong>
              </div>
            );
          })}
        </div>

        {/* Lista de Magias */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          {sheet.spells.map((spell) => (
            <div key={spell.id} className="border border-gray-400 p-1.5">
              <div className="flex justify-between font-bold">
                <span>{spell.name}</span>
                <span className="font-mono">{spell.level === 0 ? 'Truque' : `${spell.level}º Círculo`}</span>
              </div>
              <p className="text-[10px] text-gray-700 italic">
                {spell.castingTime} • {spell.range} • {spell.duration}
              </p>
              <p className="text-[11px] line-clamp-2 mt-0.5">{spell.description}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="print-page-break" />

      {/* Inventário e Riquezas */}
      <div className="border border-black p-3 mb-4">
        <div className="flex justify-between items-center border-b border-black pb-1 mb-2">
          <h2 className="font-sans text-xs font-bold uppercase tracking-widest">
            Inventário & Riquezas
          </h2>
          <div className="font-mono text-xs flex gap-3">
            <span>PO: <strong>{sheet.currencies.po}</strong></span>
            <span>PP: <strong>{sheet.currencies.pp}</strong></span>
            <span>PC: <strong>{sheet.currencies.pc}</strong></span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          {sheet.inventory.map((item) => (
            <div key={item.id} className="border-b border-gray-300 py-1">
              <div className="flex justify-between font-bold">
                <span>{item.name} {item.equipped ? '(Equipado)' : ''}</span>
                <span className="font-mono">x{item.quantity}</span>
              </div>
              {item.description && <p className="text-[10px] text-gray-700">{item.description}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Habilidades & Recursos Estruturados */}
      {(sheet.features || []).length > 0 && (
        <div className="border border-black p-3 mb-4">
          <h2 className="font-sans text-xs font-bold uppercase tracking-widest border-b border-black pb-1 mb-2">
            Habilidades, Características & Recursos ({(sheet.features || []).length})
          </h2>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {(sheet.features || []).map((f) => (
              <div key={f.id} className="border-b border-gray-300 py-1">
                <div className="flex justify-between font-bold">
                  <span>{f.name}</span>
                  {f.maxUses > 0 && (
                    <span className="font-mono">
                      {f.currentUses}/{f.maxUses} ({f.recharge})
                    </span>
                  )}
                </div>
                {f.description && <p className="text-[10px] text-gray-700">{f.description}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Histórico do Personagem */}
      {sheet.profile.backstory && (
        <div className="border border-black p-3 mb-4">
          <h2 className="font-sans text-xs font-bold uppercase tracking-widest border-b border-black pb-1 mb-2">
            Histórico
          </h2>
          <p className="text-xs leading-relaxed whitespace-pre-line">
            {sheet.profile.backstory}
          </p>
        </div>
      )}

      {/* Anotações */}
      {sheet.profile.notes && (
        <div className="border border-black p-3">
          <h2 className="font-sans text-xs font-bold uppercase tracking-widest border-b border-black pb-1 mb-2">
            Anotações
          </h2>
          <p className="text-xs leading-relaxed whitespace-pre-line">
            {sheet.profile.notes}
          </p>
        </div>
      )}
    </div>
  );
};
