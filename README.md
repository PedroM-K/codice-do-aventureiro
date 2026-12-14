# Códice do Aventureiro

Ficha digital de D&D (SRD 5.2) em formato de grimório manuscrito, feita para rodar direto no navegador com armazenamento local (`IndexedDB`), sem precisar de cadastro ou servidor.

Demo: https://pedrom-k.github.io/codice-do-aventureiro/

---

## O que tem no projeto

- Ficha completa (perfil, atributos, perícias, habilidades/ações, magias, inventário e moedas) iniciando em branco para preenchimento livre.
- Assistente de criação e evolução (nível 1–20, multiclasse, cálculos automáticos de C.A., proficiência, espaços de magia, exaustão e descansos).
- Rolador de dados integrado (normal, vantagem e desvantagem).
- Personalização da cor de detalhes e bordas (incluindo código HEX), backup/importação em `.JSON` e impressão em A4.
- Layout de livro aberto no desktop e versão **Códice de Bolso** para celular.

---

## Rodar localmente

Requer **Node.js 20+**.

```bash
npm install
npm run dev
```

Build e verificação:

```bash
npm run build
npm run lint
```

---

## Stack

React, TypeScript, Vite, Tailwind CSS, Framer Motion e IndexedDB (`idb`).

---

## Licença

Código licenciado sob a [Licença MIT](./LICENSE). Detalhes de privacidade e termos estão em [LEGAL.md](./LEGAL.md).

> *This work includes material from the System Reference Document 5.2 (“SRD 5.2”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.*

**Autor:** [Pedro Moreira de Souza](https://github.com/PedroM-K)
