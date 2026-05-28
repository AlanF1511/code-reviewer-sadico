# Story 1.1: Core Review Loop

**Story ID:** 1.1  
**Epic:** Epic 1 — Foundation & Core Review Studio  
**Status:** Approved  
**Priority:** Critical  
**Executor:** @dev  
**Quality Gate:** @architect  

**Documentos base:**
- [prd-code-reviewer-sadico.md](../prd-code-reviewer-sadico.md)
- [adr-architect.md](../adr-architect.md)
- [ui-spec-code-reviewer-sadico.md](../ui-spec-code-reviewer-sadico.md)

---

## Objetivo

Entregar o **fluxo principal do MVP**: o usuário cola um snippet, escolhe linguagem e revisoras (Akari, Hina, Alice), aciona **Revisar** e recebe o roast técnico com correção via **streaming Groq** no balão de visual novel, com sprites que reagem ao estado da UI.

Esta story cobre **Route Handler + orquestração client do Review Studio** (sem histórico `localStorage`, sem sidebar — stories futuras).

---

## Story

**As a** desenvolvedor usando o Code Reviewer Sádico,  
**I want** colar código, escolher linguagem e personagem, e receber o review em streaming no painel visual novel,  
**so that** obtenho feedback técnico corrigível com a experiência imersiva da persona escolhida.

---

## Escopo

### In scope (Story 1.1)

| Área | Entrega |
|------|---------|
| API | `POST /api/review` — validação Zod, Groq stream `text/plain`, erros JSON |
| Prompts | `lib/prompts/base.ts` + `akari.ts` / `hina.ts` / `alice.ts` — estrutura FR5 |
| Client | `ReviewStudio` + editor, seletores, painel VN, consumo de stream |
| UI VN | Sprites `/public/characters/{persona}/{emotion}.png`, `resolveEmotion`, estados idle/loading/success/error |
| Validação | Snippet vazio ou > 8000 chars bloqueado no client (FR11) |
| A11y mínimo | `aria-live` no balão; `prefers-reduced-motion` no typewriter |

### Out of scope (stories seguintes)

- Histórico `localStorage` e sidebar (Epic 3 — Story 1.3)
- Rate limit Upstash em produção (Story 1.2 — pode usar fallback dev apenas se bloquear 1.1)
- Deploy Vercel / polish (Epic 4)
- Copy da resposta, limpar histórico, preferências persistidas

---

## Mapeamento PRD → Story

| Ref | Requisito | Cobertura 1.1 |
|-----|-----------|---------------|
| FR1 | Editor de código | AC-F1 |
| FR2 | Seleção de linguagem | AC-F2 |
| FR3 | Três personagens | AC-F3 |
| FR4 | POST `/api/review` + balão VN | AC-B1, AC-F4 |
| FR5 | Estrutura da resposta LLM | AC-B2 |
| FR10 | Estados idle/loading/success/error | AC-F5, AC-F6 |
| FR11 | Validação snippet vazio/limite | AC-F7 |
| NFR2 | API key só no servidor | AC-B3 |
| NFR6 | Não logar código em prod | AC-B4 |

---

## Critérios de Aceite

### Backend — Route Handler (`app/api/review/route.ts`)

- [ ] **AC-B1:** `POST /api/review` aceita body JSON `{ code, language, persona }` validado por `ReviewRequestSchema` (Zod). Campos: `code` (1–8000 chars), `language` (enum MVP), `persona` (`akari` \| `hina` \| `alice`). Body inválido retorna **400** com `ErrorResponse` `{ error: { code: 'VALIDATION_ERROR', message } }`.
- [ ] **AC-B2:** Em sucesso, a resposta é **stream `text/plain; charset=utf-8`** com tokens Groq concatenados. O system prompt (base + persona) exige resposta em PT-BR com 4 blocos: abertura persona, problemas numerados, correção sugerida, fechamento persona (FR5). `GROQ_API_KEY` lida apenas de `process.env` — nunca exposta ao client (NFR2).
- [ ] **AC-B3:** Falha Groq ou stream abortado retorna **502** `{ code: 'GROQ_ERROR' }`. Timeout da function (45s ou limite Vercel) retorna **504** `{ code: 'TIMEOUT' }`. Erro interno **500** `{ code: 'INTERNAL_ERROR' }`.
- [ ] **AC-B4:** Em produção, o handler **não** faz `console.log` do `body.code` (NFR6).
- [ ] **AC-B5:** `export const runtime = 'nodejs'` e `maxDuration` configurado conforme ADR. Dependências: `groq-sdk`, `lib/groq/stream-review.ts`, `lib/api/schemas.ts`.

### Frontend — Review Studio

- [ ] **AC-F1:** A página principal renderiza `ReviewStudio` com `CodeEditor` (textarea mono, contador de caracteres, fundo `--vn-editor-bg`). Ao colar/focar, o editor recebe o snippet do usuário.
- [ ] **AC-F2:** `LanguageSelect` lista as linguagens MVP do PRD (JS/TS, Python, Java, C#, Go, SQL, HTML/CSS, Outro/Auto) com labels PT-BR.
- [ ] **AC-F3:** `PersonaSelector` permite escolher **Akari**, **Hina** e **Alice**. Troca de persona atualiza o preview do sprite (`CharacterSprite` com emoção `idle`) sem reprocessar review anterior.
- [ ] **AC-F4:** Botão **Revisar** dispara `fetch('/api/review')` com payload `{ code, language, persona }`. Durante o request, `reviewState === 'loading'`: botão desabilitado com indicador de carregamento; balão mostra placeholder na persona; chunks appendados em tempo real no `SpeechBubble`.
- [ ] **AC-F5:** Após stream completo (HTTP 200), `reviewState === 'success'`; balão exibe texto integral; sprite usa `resolveEmotion(persona, 'success', ctx)` conforme [ui-spec §4.2](../ui-spec-code-reviewer-sadico.md).
- [ ] **AC-F6:** Em erro (4xx/5xx ou falha de rede), `reviewState === 'error'`; balão `variant="error"` com mensagem PT-BR amigável; sprite em emoção de erro conforme matriz da UI spec.
- [ ] **AC-F7:** Snippet vazio ou `code.length > 8000` impede envio; mensagem de validação exibida no balão ou abaixo do editor, na voz da persona selecionada (FR11). Botão Revisar permanece desabilitado.
- [ ] **AC-F8:** `VisualNovelPanel` é apresentacional: recebe `emotion` calculado por `ReviewStudio` via `lib/ui/emotion-map.ts` (`resolveEmotion` + `characterSpriteSrc`). Sprites carregam de `/public/characters/{persona}/{emotion}.png` com `next/image` e `alt` descritivo.
- [ ] **AC-F9:** Layout Review Studio em desktop: coluna editor + controles + painel VN lado a lado; fundo app `#0f0f14`; CTA **Revisar** com acentos `#ff6b9d` / `#7c5cff` (tokens em `globals.css`).
- [ ] **AC-F10:** `SpeechBubble` usa `aria-live="polite"` e `aria-busy` durante streaming. Se `prefers-reduced-motion: reduce`, `TypewriterText` exibe texto completo sem animação letra a letra.

### Testes mínimos (Vitest)

- [ ] **AC-T1:** Teste unitário de `ReviewRequestSchema` (válido, vazio, overflow 8001 chars, persona inválida).
- [ ] **AC-T2:** Teste da route com Groq **mockado** retornando stream fake — status 200 e `Content-Type` text/plain.
- [ ] **AC-T3:** Teste de `resolveEmotion` para cada persona nos quatro `reviewState`.

---

## Tasks / Subtasks

### 1. Foundation (lib + env)

- [ ] Criar `lib/constants.ts` — `LANGUAGES`, `PERSONAS`, `MAX_SNIPPET_CHARS`
- [ ] Criar `lib/api/schemas.ts` — `ReviewRequestSchema`, `ErrorResponseSchema`, tipos exportados
- [ ] Criar `lib/prompts/base.ts`, `akari.ts`, `hina.ts`, `alice.ts`
- [ ] Criar `lib/groq/stream-review.ts` — `buildMessages(data: ReviewRequest)`
- [ ] Adicionar `.env.example` com `GROQ_API_KEY`, `GROQ_MODEL`, `MAX_SNIPPET_CHARS`

### 2. Route Handler

- [ ] Implementar `app/api/review/route.ts` (validação → Groq stream → headers)
- [ ] Tratamento de erros JSON padronizado
- [ ] `tests/api/review.route.test.ts` (mock Groq)

### 3. UI helpers

- [ ] `lib/ui/character-asset.ts` — `characterSpriteSrc`
- [ ] `lib/ui/emotion-map.ts` — `resolveEmotion` (matriz UI spec)
- [ ] `app/globals.css` — CSS variables VN (§2 UI spec)

### 4. Components (`components/review-studio/`)

- [ ] `ReviewStudioLayout.tsx`
- [ ] `CodeEditor.tsx`, `LanguageSelect.tsx`, `PersonaSelector.tsx`, `ReviewButton.tsx`
- [ ] `CharacterSprite.tsx`, `SpeechBubble.tsx`, `TypewriterText.tsx`
- [ ] `VisualNovelPanel.tsx`
- [ ] `ReviewStudio.tsx` — state machine + `hooks/useReviewStream.ts`

### 5. Page integration

- [ ] `app/page.tsx` — shell Server Component → `ReviewStudio` client
- [ ] Placeholder PNGs em `public/characters/{akari,hina,alice}/*.png` (4 emoções cada; pode duplicar `normal` até assets Figma)

### 6. Quality gate (@dev antes de Done)

- [ ] `npm run lint`
- [ ] `npm run typecheck`
- [ ] `npm test`

---

## Dev Notes

### Contrato API (ADR §3)

```typescript
// Request
{ code: string; language: Language; persona: 'akari' | 'hina' | 'alice' }

// Success: ReadableStream text/plain (não SSE no MVP)

// Error JSON
{ error: { code: ErrorCode; message: string; retryAfterSeconds?: number } }
```

### Hook de stream (ADR §4.2)

```typescript
// hooks/useReviewStream.ts
streamReview(payload, onChunk, signal?) → Promise<string>
// onChunk recebe texto acumulado; SpeechBubble renderiza o acumulado
```

### Estado client

```typescript
type ReviewStudioState = 'idle' | 'loading' | 'success' | 'error';
// ReviewStudio calcula emotion = resolveEmotion(persona, reviewState, { errorCode?, codeAccepted? })
// VisualNovelPanel NÃO recalcula emotion internamente
```

### Placeholders idle (UI spec §4.3)

| Persona | Mensagem idle |
|---------|----------------|
| akari | "Não me faça esperar à toa. Cola o código." |
| hina | "O trono aguarda sua vergonha. Cole o snippet." |
| alice | "Aguardando input." |

### Rate limit

Não bloqueia conclusão da 1.1 se usar fallback em memória em dev (`lib/api/rate-limit.ts` stub). Story **1.2** cobre Upstash 15 req/IP/h.

### Arquivos esperados (checklist @dev)

```
app/api/review/route.ts
app/page.tsx
app/globals.css
components/review-studio/*.tsx
hooks/useReviewStream.ts
lib/api/schemas.ts
lib/groq/stream-review.ts
lib/prompts/*.ts
lib/ui/emotion-map.ts
lib/ui/character-asset.ts
lib/constants.ts
public/characters/{persona}/{emotion}.png
tests/api/review.route.test.ts
tests/lib/emotion-map.test.ts
```

---

## Definition of Done

- [ ] Todos os AC-B*, AC-F* e AC-T* marcados
- [ ] Fluxo manual validado: colar código → selecionar Hina → Revisar → ver stream no balão + sprite `maldosa` em loading
- [ ] `GROQ_API_KEY` ausente no bundle client (inspecionar build ou grep em `.next` static)
- [ ] File list atualizada nesta story (seção abaixo)
- [ ] Handoff para @qa ou Story 1.2 conforme backlog

---

## File List

| Arquivo | Status |
|---------|--------|
| `docs/stories/001-core-review-loop.md` | [x] Criado |
| `app/api/review/route.ts` | [ ] |
| `components/review-studio/ReviewStudio.tsx` | [ ] |
| `components/review-studio/VisualNovelPanel.tsx` | [ ] |
| `components/review-studio/SpeechBubble.tsx` | [ ] |
| `components/review-studio/CodeEditor.tsx` | [ ] |
| `lib/ui/emotion-map.ts` | [ ] |
| `lib/groq/stream-review.ts` | [ ] |
| `hooks/useReviewStream.ts` | [ ] |

---

## Backlog MVP (referência @sm)

| Story | Título | Foco |
|-------|--------|------|
| **1.1** | Core Review Loop | Esta story — fluxo principal |
| 1.2 | API Hardening | Rate limit Upstash, testes route completos |
| 1.3 | Local History | `localStorage` v1, sidebar, restore, clear |
| 1.4 | Deploy & Polish | Vercel, README, reduced-motion, smoke |

---

## Change Log

| Date | Version | Description | Author |
|------|---------|-------------|--------|
| 2026-05-25 | 1.0 | Story 1.1 — Core Review Loop para @dev | River (@sm) |

---

## Handoff

**Próximo:** `@dev` — branch sugerida `feature/1.1-core-review-loop`  
**Implementar na ordem:** Tasks §1 → §2 → §3 → §4 → §5 → quality gates
