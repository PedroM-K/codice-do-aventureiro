# Códice do Aventureiro

Ficha digital interativa em formato de grimório manuscrito, compatível com as regras de **D&D 5ª Edição (revisão 2024 / 5.5e)**. A aplicação roda integralmente no navegador e salva todas as fichas localmente em **IndexedDB**, sem necessidade de servidor ou cadastro.

## Funcionalidades

- **Assistente de Criação & Evolução (Nv 1–20):** preenchimento rápido para todas as 12 classes abertas do SRD 5.2, escolha de espécies e antecedentes com bônus de origem (`+2/+1` ou `+1/+1/+1`), distribuição de atributos (Conjunto Padrão `15..8`, Compra de `27` pontos ou rolagem `4d6↓`) e botão de avanço de nível em um clique com atualização de PV, Dados de Vida, XP e espaços de magia.
- **Combate, Vitalidade e Testes:** cálculo automático de C.A. (*Sem Armadura*, *Leve*, *Média*, *Pesada*, *Bárbaro*, *Monge* e *Dracônica* + escudo), penalidade de deslocamento, **Exaustão** (`-2 × nível` nos testes de d20 e `-1,5 m × nível` no deslocamento), **Inspiração Heroica** integrável na rolagem e testes contra a morte.
- **Rolador de Dados Integrado:** clique diretamente em qualquer perícia, atributo, salvaguarda ou iniciativa para rolar com modo normal, vantagem ou desvantagem.
- **Magias & Descansos:** espaços de magia para conjuradores completos, meio-conjuradores (a partir do nível 1) e magia de pacto, marcador de concentração ativa e recuperação automática em Descanso Curto e Descanso Longo.
- **Inventário & Riquezas:** controle de carga em kg, moedas (`PO`, `PP`, `PC`), propriedades de **Maestria em Armas** e limite simultâneo de **Sintonia** (`0/3`).
- **Gerenciamento Offline & Impressão:** múltiplas fichas salvas no navegador, exportação/importação em `.json` e folha de impressão A4.

## Como executar localmente

Requer **Node.js 20+**.

```bash
npm install
npm run dev
```

Para gerar o build de produção e validar tipagem e lint:

```bash
npm run build
npm run lint
```

## Tecnologias

- React + TypeScript
- Vite
- Tailwind CSS
- Framer Motion
- IndexedDB (`idb`) & Lucide React

## Licença e Conteúdo Aberto (SRD 5.2)

Este trabalho inclui material adaptado do [System Reference Document 5.2 ("SRD 5.2")](https://www.dndbeyond.com/srd) by Wizards of the Coast LLC, licenciado sob a [Creative Commons Attribution 4.0 International License (CC-BY-4.0)](https://creativecommons.org/licenses/by/4.0/legalcode).

Este é um projeto independente, de código aberto, sem afiliação ou endosso da Wizards of the Coast. Nenhum livro proprietário ou PDF de terceiros acompanha este repositório.
