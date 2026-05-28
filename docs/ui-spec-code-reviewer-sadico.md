# UI/UX Specification — Code Reviewer Sádico

**Versão:** 1.0 (MVP)  
**Autor:** Uma (@ux-design-expert)  
**Status:** Ready for @dev  
**Base:** [prd-code-reviewer-sadico.md](./prd-code-reviewer-sadico.md), [adr-architect.md](./adr-architect.md)

---

## 1. Visão geral

O **Review Studio** é uma única tela com estética de **visual novel**: fundo escuro cinematográfico, sprites das revisoras, balão de diálogo com nome da personagem e feedback técnico escaneável. O roast entretém; a lista de problemas educa.

**Princípios UX (Sally + Brad):**

| Princípio | Aplicação |
|-----------|-----------|
| Escaneabilidade | Resposta em 4 blocos (FR5); problemas numerados com ícones de severidade |
| Delight | Typewriter opcional, troca de expressão sincronizada ao estado |
| Sistema | Tokens CSS únicos; componentes atômicos reutilizáveis |
| A11y | Contraste AA no balão/editor; `aria-live`; `prefers-reduced-motion` |

---

## 2. Design tokens e paleta

### 2.1 CSS variables (`app/globals.css`)

```css
:root {
  /* Superfícies */
  --vn-bg: #0f0f14;
  --vn-bg-elevated: #16161f;
  --vn-bg-panel: #1a1a24;
  --vn-border: #2a2a38;

  /* Marca VN */
  --vn-accent-pink: #ff6b9d;
  --vn-accent-purple: #7c5cff;
  --vn-accent-pink-muted: color-mix(in srgb, #ff6b9d 25%, transparent);
  --vn-accent-purple-muted: color-mix(in srgb, #7c5cff 20%, transparent);

  /* Balão VN */
  --vn-bubble-bg: #f4f0eb;
  --vn-bubble-text: #1a1a24;
  --vn-bubble-border: #e8e2da;
  --vn-bubble-name-bg: var(--vn-accent-purple);

  /* Editor */
  --vn-editor-bg: #12121a;
  --vn-editor-text: #e8e6f0;
  --vn-editor-caret: var(--vn-accent-pink);

  /* Semântica */
  --vn-success: #4ade80;
  --vn-error: #f87171;
  --vn-warning: #fbbf24;

  /* Tipografia */
  --vn-font-ui: var(--font-geist-sans), system-ui, sans-serif;
  --vn-font-mono: var(--font-geist-mono), ui-monospace, monospace;
  --vn-font-vn: "Segoe UI", system-ui, sans-serif; /* balão — legível, levemente arredondado */

  /* Raios e sombras VN */
  --vn-radius-bubble: 1rem 1rem 0.25rem 1rem;
  --vn-shadow-glow-pink: 0 0 24px var(--vn-accent-pink-muted);
  --vn-shadow-glow-purple: 0 0 32px var(--vn-accent-purple-muted);
}
```

### 2.2 Uso da paleta por zona

| Zona | Fundo | Acento | Detalhe |
|------|-------|--------|---------|
| **App shell** | `#0f0f14` | — | Gradiente sutil radial roxo no canto superior direito (`--vn-accent-purple-muted`) |
| **Sidebar histórico** | `--vn-bg-elevated` | Borda/item ativo `#7c5cff` | Hover rosa `#ff6b9d` no item |
| **Coluna editor** | `--vn-bg-panel` | Botão primário **Revisar** gradiente `pink → purple` | Contador de chars rosa quando > 90% do limite |
| **Painel VN** | transparente sobre `--vn-bg` | Glow roxo atrás do sprite | Balão off-white; faixa do nome em roxo |
| **Loading** | — | Spinner + borda balão rosa pulsante | Sprite em expressão “desaprovação” |
| **Erro** | — | Texto/borda `--vn-error` | Sprite `brava` ou `triste` conforme persona |

### 2.3 Tailwind (mapeamento)

```ts
// tailwind.config.ts — extend theme
colors: {
  vn: {
    bg: '#0f0f14',
    panel: '#1a1a24',
    pink: '#ff6b9d',
    purple: '#7c5cff',
    bubble: '#f4f0eb',
  },
}
```

---

## 3. Assets de personagens

### 3.1 Convenção de paths

```
public/characters/
├── akari/
│   ├── normal.png
│   ├── brava.png
│   ├── triste.png
│   └── maldosa.png
├── hina/
│   ├── normal.png
│   ├── brava.png
│   ├── triste.png
│   └── maldosa.png
└── alice/
    ├── normal.png
    ├── brava.png
    ├── triste.png
    └── maldosa.png
```

**Export Figma (MVP confirmado):** Alice e Hina com os 4 estados acima. **Akari** segue a mesma estrutura para paridade visual; até arte final, fallback `normal.png`.

### 3.2 Dimensões recomendadas

| Atributo | Valor |
|----------|-------|
| Canvas sprite | **480 × 720 px** (retrato, PNG transparente) |
| `next/image` | `width={480}` `height={720}` `priority` no sprite ativo |
| Safe area | Personagem centralizada; rosto entre 15–45% da altura (balão não cobre rosto) |

### 3.3 Helper de URL

```typescript
// lib/ui/character-asset.ts
export type CharacterEmotion = 'normal' | 'brava' | 'triste' | 'maldosa';
export type PersonaId = 'akari' | 'hina' | 'alice';

export function characterSpriteSrc(
  persona: PersonaId,
  emotion: CharacterEmotion
): string {
  return `/characters/${persona}/${emotion}.png`;
}
```

---

## 4. Estado global da UI

### 4.1 `ReviewStudioState`

```typescript
export type ReviewStudioState = 'idle' | 'loading' | 'success' | 'error';
```

| Estado | Gatilho | Balão | Botão Revisar |
|--------|---------|-------|---------------|
| **idle** | Montagem; histórico restaurado sem stream ativo; após clear | Empty state na persona | Habilitado se snippet válido |
| **loading** | POST `/api/review` em andamento | Placeholder persona + chunks parciais | Desabilitado + spinner |
| **success** | Stream completo HTTP 200 | Resposta completa (typewriter opcional) | Habilitado |
| **error** | 4xx/5xx, timeout, abort, validação cliente | Mensagem de erro na persona | Habilitado após correção |

Estado elevado em `ReviewStudio` (Context ou `useReducer`); filhos recebem `reviewState` + setters.

### 4.2 Mapeamento `reviewState` → `emotion`

Função pura: `resolveEmotion(persona, reviewState, context?)`.

```typescript
export type EmotionContext = {
  /** Quando true, review admitiu código aceitável (heurística: contém "não está horrível" etc.) */
  codeAccepted?: boolean;
  /** Código de erro da API, para nuances */
  errorCode?: 'VALIDATION_ERROR' | 'RATE_LIMIT_EXCEEDED' | 'GROQ_ERROR' | 'TIMEOUT' | 'INTERNAL_ERROR';
};

export function resolveEmotion(
  persona: PersonaId,
  reviewState: ReviewStudioState,
  ctx: EmotionContext = {}
): CharacterEmotion {
  // Matriz base por persona × estado
  const matrix: Record<PersonaId, Record<ReviewStudioState, CharacterEmotion>> = {
    akari: {
      idle: 'normal',
      loading: 'brava',
      success: ctx.codeAccepted ? 'triste' : 'normal', // tsundere: elogia com vergonha
      error: ctx.errorCode === 'RATE_LIMIT_EXCEEDED' ? 'brava' : 'triste',
    },
    hina: {
      idle: 'maldosa',
      loading: 'maldosa',
      success: ctx.codeAccepted ? 'normal' : 'maldosa',
      error: 'brava',
    },
    alice: {
      idle: 'normal',
      loading: 'normal', // fria, impassível enquanto analisa
      success: ctx.codeAccepted ? 'normal' : 'maldosa',
      error: 'brava',
    },
  };

  let emotion = matrix[persona][reviewState];

  // Overrides globais
  if (reviewState === 'error' && ctx.errorCode === 'TIMEOUT') {
    emotion = persona === 'alice' ? 'brava' : 'triste';
  }
  if (reviewState === 'loading' && persona === 'akari') {
    emotion = 'brava';
  }

  return emotion;
}
```

**Transição visual:** `CharacterSprite` aplica `opacity` crossfade 200ms entre emoções (`prefers-reduced-motion`: corte instantâneo).

### 4.3 Falas placeholder por estado (idle/loading/error)

| Estado | Akari | Hina | Alice |
|--------|-------|------|-------|
| idle | "Não me faça esperar à toa. Cola o código." | "O trono aguarda sua vergonha. Cole o snippet." | "…" / "Aguardando input." |
| loading | "Analisando essa abominação… não olhe pra mim." | "Contemplando o fracasso. Fique quieto." | "Processando." |
| error (genérico) | "I-isso não foi culpa minha! Tenta de novo." | "Até o servidor recusou sua mediocridade." | "Falha. Tente quando aprender a enviar dados válidos." |

---

## 5. Layout e responsividade

### 5.1 Desktop (≥ 1280px)

```
┌──────────────────────────────────────────────────────────────────────────┐
│  [Logo/título]                                    [⚙ preferências]      │
├─────────────┬──────────────────────────────┬─────────────────────────────┤
│ Histórico   │  Editor + Language + Persona │  VisualNovelPanel         │
│ 280px       │  flex-1 min 400px            │  min 380px                  │
│             │  [ Revisar ]                 │  Sprite (direita, bottom)   │
│             │                              │  SpeechBubble (sobreposto)  │
└─────────────┴──────────────────────────────┴─────────────────────────────┘
```

Grid: `grid-cols-[280px_1fr_minmax(380px,0.9fr)]` gap-4, `min-h-screen`, `bg-vn-bg`.

### 5.2 Tablet (768–1279px)

Sidebar vira **drawer** (ícone histórico); VN abaixo do editor (`flex-col`).

### 5.3 Mobile (< 768px)

Ordem: Editor → controles → VN panel (sprite menor 60% width) → drawer histórico.

---

## 6. Árvore de componentes (Atomic Design)

```
Page (Review Studio)
└── ReviewStudioLayout          [Template]
    ├── HistorySidebar          [Organism]
    ├── ReviewControlsColumn    [Organism]
    │   ├── CodeEditor          [Molecule]
    │   ├── LanguageSelect      [Atom]
    │   ├── PersonaSelector     [Molecule]
    │   └── ReviewButton        [Atom]
    └── VisualNovelPanel        [Organism]
        ├── CharacterSprite     [Atom]
        └── SpeechBubble        [Molecule]
            └── TypewriterText  [Atom]
```

**Primitivos `components/ui/`:** `Button`, `Select`, `Dialog`, `IconButton`, `Badge` — estilizados com tokens VN.

---

## 7. Especificação de componentes React

### 7.1 `ReviewStudio`

Orquestrador client (`'use client'`). Fonte única de verdade.

```typescript
type ReviewStudioProps = {
  /** Limites do servidor — injetados do Server Component shell */
  maxSnippetChars?: number; // default 8000
};

// Estado interno (não props):
// - reviewState: ReviewStudioState
// - selectedPersona: PersonaId
// - selectedLanguage: Language
// - code: string
// - streamText: string
// - activeHistoryId: string | null
// - preferences: UserPreferences (localStorage)
```

**Responsabilidades:** validação cliente, `streamReview()`, persistência histórico, `resolveEmotion()`, repasse de props aos filhos.

---

### 7.2 `ReviewStudioLayout`

```typescript
type ReviewStudioLayoutProps = {
  sidebar: React.ReactNode;
  main: React.ReactNode;
  vnPanel: React.ReactNode;
  header?: React.ReactNode;
  className?: string;
};
```

Shell responsivo; sem lógica de negócio.

---

### 7.3 `CodeEditor`

```typescript
type CodeEditorProps = {
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  disabled?: boolean;
  language: Language; // exibe hint "Colando {language}" opcional
  onFocus?: () => void;
  id?: string; // default "code-snippet"
  'aria-invalid'?: boolean;
  errorMessage?: string; // validação local (vazio, overflow)
};
```

**UI:** `<textarea>` mono, fundo `--vn-editor-bg`, borda `--vn-border`, focus ring roxo. **CharCounter** embutido (filho ou slot): rosa se `value.length > maxLength * 0.9`.

**A11y:** `aria-describedby` apontando para contador e erro.

---

### 7.4 `LanguageSelect`

```typescript
type LanguageSelectProps = {
  value: Language;
  onChange: (language: Language) => void;
  disabled?: boolean;
  options?: readonly { value: Language; label: string }[];
};
```

Labels PT-BR (FR2). Estilo: select custom ou Radix Select com borda roxa no focus.

---

### 7.5 `PersonaSelector`

```typescript
type PersonaOption = {
  id: PersonaId;
  label: string;       // "Akari", "Hina", "Alice"
  tagline: string;     // "Tsundere clássica", etc.
  thumbnailEmotion?: CharacterEmotion; // default 'normal'
};

type PersonaSelectorProps = {
  value: PersonaId;
  onChange: (persona: PersonaId) => void;
  options: readonly PersonaOption[];
  disabled?: boolean;
  /** Mini sprite 64×96 no card selecionado */
  showThumbnails?: boolean; // default true
};
```

**Comportamento:** troca persona **não** reprocessa histórico (FR); atualiza sprite preview e `lastPersona` no storage.

---

### 7.6 `ReviewButton`

```typescript
type ReviewButtonProps = {
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  label?: string; // default "Revisar"
};
```

Gradiente pink→purple; `aria-busy={loading}`; ícone spinner quando loading.

---

### 7.7 `HistorySidebar`

```typescript
type HistorySidebarProps = {
  items: ReviewHistoryItem[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onClear: () => void;
  isOpen?: boolean;              // mobile drawer
  onOpenChange?: (open: boolean) => void;
};
```

**Item:** preview monospace truncado, badge persona (cor rosa/roxo/alternado), timestamp relativo. **Clear:** `Dialog` confirmação FR8. Item ativo: borda esquerda `#7c5cff` + glow sutil.

---

### 7.8 `VisualNovelPanel`

```typescript
type VisualNovelPanelProps = {
  persona: PersonaId;
  emotion: CharacterEmotion;       // derivado de resolveEmotion — NÃO calcular aqui
  reviewState: ReviewStudioState;
  speakerName: string;             // display name da persona
  bubbleContent: string;           // stream acumulado ou placeholder
  isStreaming?: boolean;
  typewriterEnabled?: boolean;
  onCopyResponse?: () => void;     // FR9 — visível em success
  className?: string;
};
```

**Composição:**

```
<section aria-label="Painel visual novel">
  <CharacterSprite persona emotion reviewState />
  <SpeechBubble
    speakerName={speakerName}
    content={bubbleContent}
    isStreaming={isStreaming}
    typewriterEnabled={typewriterEnabled}
    variant={reviewState === 'error' ? 'error' : 'default'}
    onCopy={onCopyResponse}
  />
</section>
```

**Layout CSS:** `position: relative; min-height: 520px`. Sprite `absolute bottom-0 right-0`. Balão `absolute bottom-8 left-4 right-[40%]` (não cobre sprite).

**Importante:** `ReviewStudio` calcula `emotion = resolveEmotion(persona, reviewState, ctx)` e passa como prop — `VisualNovelPanel` é apresentacional.

---

### 7.9 `CharacterSprite`

```typescript
type CharacterSpriteProps = {
  persona: PersonaId;
  emotion: CharacterEmotion;
  reviewState: ReviewStudioState;
  priority?: boolean;
  className?: string;
};
```

- `src={characterSpriteSrc(persona, emotion)}`
- `alt={`${persona}, expressão ${emotion}`}` — decorativo mas descritivo (FR a11y)
- Glow: `box-shadow: var(--vn-shadow-glow-purple)` quando `reviewState === 'loading'`
- `loading`: animação `pulse` leve 2s na sombra (respeita reduced motion)

---

### 7.10 `SpeechBubble`

```typescript
type SpeechBubbleVariant = 'default' | 'error' | 'empty';

type SpeechBubbleProps = {
  speakerName: string;
  content: string;
  variant?: SpeechBubbleVariant;
  isStreaming?: boolean;
  typewriterEnabled?: boolean;
  onCopy?: () => void;
  className?: string;
};
```

**Anatomia:**

1. **Name plate** — faixa roxa `#7c5cff`, texto branco, canto superior esquerdo do balão  
2. **Body** — fundo `#f4f0eb`, texto `#1a1a24`, padding generoso  
3. **Actions** — botão copiar (success); indicador "digitando…" três pontos rosa (streaming)

**A11y:**

- `role="region"` `aria-label={`Diálogo de ${speakerName}`}`
- `aria-live="polite"` durante streaming
- `aria-busy={isStreaming}`

**Parsing opcional (pós-MVP):** destacar seções `## Problemas` com borda rosa à esquerda.

---

### 7.11 `TypewriterText`

```typescript
type TypewriterTextProps = {
  text: string;
  enabled: boolean;
  isComplete?: boolean;  // stream terminou
  charsPerTick?: number; // default 3
  tickMs?: number;       // default 16
  className?: string;
};
```

Se `!enabled` ou `prefers-reduced-motion: reduce` → renderiza `text` integral. Caso contrário, revela progressivamente até `text.length`; novos chunks do stream estendem o alvo.

---

### 7.12 Componentes auxiliares (recomendados)

| Componente | Props principais |
|------------|------------------|
| `CharCounter` | `{ current, max, className? }` |
| `CopyResponseButton` | `{ text, onCopied?, disabled? }` |
| `PreferencesToggle` | `{ typewriterEnabled, onChange }` → localStorage |
| `EmptyStateVN` | `{ persona, emotion='normal', message }` — usado quando `bubbleContent` vazio em idle |
| `ConfirmClearDialog` | `{ open, onConfirm, onCancel }` |

---

## 8. Fluxo de interação (sequência)

```mermaid
sequenceDiagram
  participant U as Usuário
  participant RS as ReviewStudio
  participant VN as VisualNovelPanel
  participant API as POST /api/review

  U->>RS: Cola código + Revisar
  RS->>RS: reviewState = loading
  RS->>VN: emotion = resolveEmotion(..., loading)
  RS->>API: stream
  loop chunks
    API-->>RS: text/plain chunk
    RS->>VN: bubbleContent += chunk
  end
  RS->>RS: reviewState = success
  RS->>RS: emotion = resolveEmotion(..., success, ctx)
  RS->>RS: historyRepository.add()
```

---

## 9. Preferências e microinterações

| Preferência | Storage | Default |
|-------------|---------|---------|
| `typewriterEnabled` | `sadico-reviewer:v1` | `true` |
| `lastPersona` | idem | — |
| `lastLanguage` | idem | — |

**Microinterações:**

- Hover em botão primário: glow rosa
- Seleção persona: scale 1.02 no card + borda roxa
- Histórico restore: flash rosa 300ms no balão (`@keyframes vn-highlight`)
- Copy success: toast discreto "Copiado!" roxo

---

## 10. Checklist de aceitação UX (derivado FR/NFR)

- [ ] Fundo `#0f0f14` em toda a shell
- [ ] Acentos rosa `#ff6b9d` e roxo `#7c5cff` em CTA, focus, item ativo
- [ ] Sprites Alice/Hina com 4 emoções em `/public/characters/{nome}/{estado}.png`
- [ ] `VisualNovelPanel` recebe `emotion` calculado externamente via `resolveEmotion`
- [ ] Estados idle / loading / success / error alteram sprite e copy do balão
- [ ] Typewriter respeita `prefers-reduced-motion`
- [ ] `aria-live` no balão durante stream
- [ ] Layout 3 colunas desktop; drawer + VN abaixo em mobile (NFR5)
- [ ] Snippet vazio ou > 8000 chars bloqueia com mensagem na persona (FR11)

---

## 11. Handoff @dev

| Prioridade | Arquivo | Notas |
|------------|---------|-------|
| P0 | `lib/ui/emotion-map.ts` | `resolveEmotion` + `characterSpriteSrc` |
| P0 | `components/review-studio/VisualNovelPanel.tsx` | Compõe Sprite + Bubble |
| P0 | `components/review-studio/ReviewStudio.tsx` | State machine + stream |
| P1 | `app/globals.css` | Tokens §2 |
| P1 | Demais componentes §7 | Conforme ADR tree |

**Fora deste spec:** prompts LLM, route handler, testes — cobertos pelo ADR.

---

## Change Log

| Date | Version | Description | Author |
|------|---------|-------------|--------|
| 2026-05-25 | 1.0 | Spec UI/UX VN — tokens, emoções, componentes React | Uma (@ux-design-expert) |
