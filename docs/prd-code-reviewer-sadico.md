# Code Reviewer Sádico — Product Requirements Document (PRD)

**Versão:** 1.0 (MVP)  
**Autor:** Morgan (@pm)  
**Status:** Draft para validação

---

## Goals and Background Context

### Goals

- Entregar code review **útil e corrigível** para snippets colados por desenvolvedores.
- Diferenciar o produto com persona de visual novel (tsundere/kamidere) que **roasta o código**, não o humano.
- Oferecer experiência imersiva: editor + balão de fala + personagem + histórico local.
- Lançar MVP deployável na **Vercel** sem banco de dados (apenas `localStorage` no cliente).
- Proteger credenciais do LLM via **Route Handler** no servidor (Next.js 15).

### Background Context

Ferramentas de review automatizado costumam ser secas ou genéricas. Desenvolvedores em contexto de estudo, pair informal ou prototipagem rápida se beneficiam de feedback **memorável** — desde que a correção técnica seja real. O Code Reviewer Sádico combina entretenimento (persona anime, tom visual novel) com utilidade (bugs, más práticas, falhas de segurança e sugestões concretas).

O MVP é uma **single-page app** com uma única jornada: colar código → escolher linguagem e revisor → receber roast + correção → consultar histórico na sidebar. Sem login, sem persistência em servidor, sem billing.

### Change Log

| Date | Version | Description | Author |
|------|---------|-------------|--------|
| 2026-05-24 | 1.0 | PRD MVP inicial | Morgan (@pm) |

---

## Target Users

| Persona | Necessidade | Comportamento |
|---------|-------------|---------------|
| **Dev júnior/pleno** | Feedback rápido antes de abrir PR | Cola trechos de 20–200 linhas |
| **Estudante** | Aprender por correção + tom memorável | Repete reviews do mesmo padrão de erro |
| **Dev experiente** | Segunda opinião informal / diversão | Usa em snippets isolados, não repos inteiros |

**Fora de escopo no MVP:** times enterprise, review de repositório completo, integração CI/CD.

---

## Requirements

### Functional

- **FR1:** O usuário cola um snippet de código em um editor de texto na página principal.
- **FR2:** O usuário seleciona a **linguagem** do snippet (lista fixa MVP: JavaScript/TypeScript, Python, Java, C#, Go, SQL, HTML/CSS, “Outro/Auto”).
- **FR3:** O usuário escolhe uma **revisora** entre três personagens com voz distinta:
  - **Akari** — tsundere clássica: nega que se importa, mas corrige com precisão.
  - **Hina** — kamidere: arrogante, trata o código como vergonha universal.
  - **Alice** — tom sarcástico-frio: minimalista, cortante, técnica.
- **FR4:** Ao acionar **“Revisar”**, o sistema envia código + linguagem + personagem para `POST /api/review` e exibe a resposta no painel estilo **balão de visual novel**.
- **FR5:** Cada review segue estrutura obrigatória na resposta do LLM:
  1. Abertura na persona (1–3 frases, roast do **código**).
  2. **Problemas encontrados** (lista numerada: bug, smell, segurança, performance, legibilidade).
  3. **Correção sugerida** (trecho ou pseudocódigo quando aplicável).
  4. Fechamento na persona (tsundere/kamidere/sarcástico).
- **FR6:** A revisora **não inventa** problemas inexistentes; se o snippet for aceitável, admite (à moda tsundere) que “não está horrível”.
- **FR7:** O sistema persiste no `localStorage` as últimas **20 reviews** (código, linguagem, personagem, resposta, timestamp).
- **FR8:** A **sidebar** lista o histórico; ao clicar em um item, restaura código + resposta na tela principal.
- **FR9:** O usuário pode **limpar histórico** (com confirmação) e **copiar** a resposta para a área de transferência.
- **FR10:** Estados de UI: idle, loading (personagem + indicador), sucesso, erro amigável (timeout, snippet vazio, limite de tamanho, falha de API).
- **FR11:** Snippet vazio ou acima do limite (MVP: **8.000 caracteres**) bloqueia envio com mensagem na persona.

### Non-Functional

- **NFR1:** Tempo até primeiro token visível ≤ **5 s** (P95) em conexão residencial típica; resposta completa ≤ **45 s** (timeout servidor).
- **NFR2:** API key do LLM **nunca** exposta no client bundle ou `localStorage`.
- **NFR3:** Sem banco de dados; persistência apenas `localStorage` (chave versionada, ex.: `sadico-reviewer:v1`).
- **NFR4:** Deploy na Vercel com variáveis de ambiente para o provedor LLM.
- **NFR5:** Layout **responsivo**: desktop (3 colunas: sidebar | editor | VN panel); tablet/mobile (sidebar colapsável; VN abaixo do editor).
- **NFR6:** Código do usuário **não** persistido em servidor nem logado em produção.
- **NFR7:** Persona não usa insultos a identidade protegida, slurs ou ataques ao usuário como pessoa — apenas ao código/lógica.
- **NFR8:** Interface em **português (BR)** no MVP; reviews na mesma língua do UI salvo preferência futura.

---

## User Interface Design Goals

### Overall UX Vision

Sensação de **visual novel de dev tool**: fundo escuro, tipografia legível, sprite da revisoras à direita ou sobreposta ao painel de diálogo, balão com nome da personagem e efeito **typewriter** opcional (ligável nas preferências salvas em `localStorage`).

O roast deve ser divertido; a **lista de problemas** deve ser escaneável em menos de 10 segundos.

### Key Interaction Paradigms

| Ação | Comportamento |
|------|----------------|
| Colar código | Foco automático no editor; contador de caracteres visível |
| Revisar | Botão primário; desabilitado se inválido; loading com fala da personagem (“Analisando essa abominação…”) |
| Trocar personagem | Muda avatar + tom do próximo review (não reprocessa histórico) |
| Histórico | Sidebar sempre visível em desktop; drawer em mobile |
| Item do histórico | Click → preenche editor + balão; highlight do item ativo |

### Core Screens and Views

**Uma única tela — Review Studio**

```
┌─────────────┬──────────────────────┬─────────────────────────┐
│  Histórico  │   Editor de código   │  [Sprite da personagem] │
│  (sidebar)  │   + linguagem        │                         │
│             │   + seletor persona  │   ┌─────────────────┐   │
│  · item 1   │   + [ Revisar ]      │   │ Balão VN        │   │
│  · item 2   │                      │   │ (resposta)      │   │
│             │                      │   └─────────────────┘   │
└─────────────┴──────────────────────┴─────────────────────────┘
```

**Empty state:** personagem convida a colar código (“Não me faça esperar à toa.”).

### Accessibility

**WCAG AA parcial no MVP:** contraste mínimo em texto do balão e editor; navegação por teclado no editor e botão Revisar; `aria-live` no balão durante streaming. Sprites decorativas com `alt` descritivo. Animação typewriter respeita `prefers-reduced-motion` (mostra texto completo de uma vez).

### Branding

- Estética **anime / visual novel**, não corporativa.
- Paleta sugerida: fundo `#0f0f14`, acentos rosa/sakura (`#ff6b9d`) e roxo (`#7c5cff`), balão off-white com borda suave.
- Três sprites estáticas (MVP) — uma por personagem; expressão “desaprovação” no loading, “neutra/vitória” no sucesso.

### Target Platforms

**Web responsivo** — prioridade desktop (1280px+); funcional em mobile para consulta de histórico e reviews curtos.

---

## Persona & Content Rules (produto)

| Regra | Detalhe |
|-------|---------|
| Alvo do roast | Lógica, nomenclatura, segurança, “código de tutorial de 2010” |
| Proibido | Humilhação pessoal, gênero, etnia, religião, orientação, deficiência |
| Obrigatório | ≥ 1 item técnico concreto quando houver falha real |
| Segurança | Priorizar SQL injection, XSS, secrets hardcoded, `eval`, credenciais em plain text |
| Tom por personagem | Documentado em system prompt (Akari / Hina / Alice) — @architect + @dev implementam |

---

## Technical Assumptions

| Decisão | Escolha MVP | Rationale |
|---------|-------------|-----------|
| Framework | **Next.js 15** (App Router) | Route Handler, deploy Vercel nativo |
| API | `app/api/review/route.ts` | Esconde API key; rate limit básico |
| LLM | 1 provedor (ex.: OpenAI ou Anthropic) | Configurável via env; sem abstração multi-provider no MVP |
| Streaming | **Sim** (SSE ou stream do SDK) | Melhora percepção de velocidade no balão |
| Estado cliente | `localStorage` apenas | Sem DB; histórico local |
| Repositório | **Polyrepo** (app separada do aiox-core) | Produto independente |
| Testes | Unit (validação payload, limites) + smoke da route mockada | Sem teste E2E do LLM real em CI |

**Variáveis de ambiente (Vercel):** `LLM_API_KEY`, `LLM_MODEL` (opcional), `MAX_SNIPPET_CHARS=8000`.

---

## MVP Scope

### In scope

- Single page Review Studio
- 3 personagens, 8 linguagens
- Review via LLM com estrutura fixa
- Histórico `localStorage` (20 itens)
- Deploy Vercel
- Streaming de resposta no balão

### Out of scope (pós-MVP)

- Autenticação / contas
- Banco de dados, sync entre dispositivos
- Upload de arquivo / review de repo Git
- Monaco Editor / syntax highlight avançado
- Compartilhar review por URL
- Múltiplos idiomas de UI
- BYOK (chave do usuário)
- Métricas/analytics
- Moderação humana / fila de reports

---

## Success Metrics (MVP)

| Métrica | Meta (primeiras 2 semanas pós-launch) |
|---------|----------------------------------------|
| Review completado sem erro | ≥ 85% das tentativas válidas |
| Tempo médio até primeiro token | ≤ 4 s |
| Retorno no mesmo browser (2ª review no histórico) | ≥ 30% das sessões |
| Feedback qualitativo informal | Usuários citam “aprendi algo” + “foi engraçado” |

*Instrumentação mínima no MVP: opcional (Vercel Analytics page views apenas); métricas de negócio podem ser manuais no beta.*

---

## Epic List (para @sm / @po)

### Epic 1: Foundation & API

- Scaffold Next.js 15, env, Route Handler `/api/review`, prompts das 3 personagens, limites e erros.

### Epic 2: Review Studio UI

- Layout 3 zonas, editor, seletores, balão VN com streaming, estados loading/erro.

### Epic 3: Histórico local

- `localStorage` schema v1, sidebar, restore, clear, copy.

### Epic 4: Deploy & polish

- Vercel, README, `prefers-reduced-motion`, smoke test, copy de empty states.

---

## Open Questions (resolver antes de @architect)

1. **Provedor LLM** preferido (custo vs. qualidade em PT-BR)?
2. Sprites: assets próprios (ilustração original) ou placeholders até arte final?
3. Limite de **rate** por IP na Vercel (ex.: 10 reviews/hora) — aceitável para MVP público?

---

## Handoff

| Próximo agente | Entrega esperada |
|----------------|------------------|
| **@architect** | ADR: streaming, schema API, schema `localStorage`, rate limit |
| **@ux-design-expert** | Wireframe Figma ou spec de tokens + sprites |
| **@sm** | Stories por epic com acceptance criteria derivados dos FRs |
| **@dev** | Implementação após story aprovada |
