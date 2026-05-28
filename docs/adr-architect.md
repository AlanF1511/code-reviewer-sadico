# ADR-001: Arquitetura MVP — Code Reviewer Sádico

**Status:** Accepted  
**Data:** 2026-05-24  
**Autor:** Aria (@architect)  
**Deciders:** @pm (Morgan), @architect (Aria), Product Owner  
**Documentos relacionados:** [prd-code-reviewer-sadico.md](./prd-code-reviewer-sadico.md)

---

## Context

O PRD define uma SPA de code review com persona visual novel, deploy na Vercel, sem banco de dados de aplicação, histórico em `localStorage` e API key protegida no servidor. As open questions foram resolvidas:

| Questão | Decisão |
|---------|---------|
| Provedor LLM | **Groq API** (streaming de baixa latência) |
| Sprites | **PNG originais** das 3 personagens (Akari, Hina, Alice) |
| Rate limit | **15 reviews / IP / hora** na Route Handler |

Este ADR fixa a **stack exata**, a **árvore de pastas**, o **contrato da API**, o **schema do localStorage** e o **fluxo de streaming Groq → Next.js 15 (App Router) → cliente**.

---

## Decision

### 1. Stack exata (MVP)

| Camada | Tecnologia | Versão alvo | Notas |
|--------|------------|-------------|-------|
| Runtime | Node.js | **20 LTS** | Alinhado ao runtime Vercel default |
| Framework | **Next.js** | **15.x** (App Router) | `app/`, Route Handlers, `next/image` para sprites |
| Linguagem | **TypeScript** | **5.6+** | `strict: true` |
| UI | **React** | **19.x** (via Next 15) | Server Components onde possível; client nos widgets interativos |
| Estilo | **Tailwind CSS** | **4.x** (ou 3.4 se template usar 3) | Tokens do PRD (`#0f0f14`, `#ff6b9d`, `#7c5cff`) |
| LLM | **Groq** + **`groq-sdk`** | latest | API OpenAI-compatible; streaming nativo |
| Validação | **Zod** | **3.x** | Request body + env |
| IDs | **`crypto.randomUUID()`** | nativo | IDs de histórico no cliente |
| Rate limit | **`@upstash/ratelimit`** + **`@upstash/redis`** | latest | Estado compartilhado entre instâncias serverless (não é DB de app) |
| Testes | **Vitest** | latest | Unit em `lib/` e route mockada |
| Lint | **ESLint** + **eslint-config-next** | via template | |
| Deploy | **Vercel** | — | Root do app = repositório da aplicação |

**Modelo Groq padrão (env):** `llama-3.3-70b-versatile` — bom equilíbrio qualidade PT-BR + velocidade Groq.  
**Fallback opcional (env):** `llama-3.1-8b-instant` se custo/latência exigir.

**Dependências principais (`package.json`):**

```json
{
  "dependencies": {
    "next": "^15.0.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "groq-sdk": "^0.19.0",
    "zod": "^3.24.0",
    "@upstash/ratelimit": "^2.0.0",
    "@upstash/redis": "^1.34.0"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "vitest": "^3.0.0",
    "@types/node": "^22.0.0",
    "@types/react": "^19.0.0",
    "tailwindcss": "^4.0.0",
    "eslint": "^9.0.0",
    "eslint-config-next": "^15.0.0"
  }
}
```

**Variáveis de ambiente:**

| Variável | Obrigatória | Descrição |
|----------|-------------|-----------|
| `GROQ_API_KEY` | Sim | Chave Groq (somente servidor) |
| `GROQ_MODEL` | Não | Default: `llama-3.3-70b-versatile` |
| `MAX_SNIPPET_CHARS` | Não | Default: `8000` |
| `RATE_LIMIT_MAX` | Não | Default: `15` |
| `RATE_LIMIT_WINDOW` | Não | Default: `1 h` |
| `UPSTASH_REDIS_REST_URL` | Prod | Redis REST Upstash (rate limit) |
| `UPSTASH_REDIS_REST_TOKEN` | Prod | Token Upstash |

> **Nota sobre “sem banco”:** O PRD proíbe persistência de dados do usuário em servidor. Upstash Redis aqui é **apenas contador de rate limit** (chave `rl:{ip}`), não armazena código nem reviews. Em desenvolvimento local, sem Upstash, usar fallback em memória documentado na seção 5.

---

### 2. Estrutura do projeto

Repositório **polyrepo** dedicado: `code-reviewer-sadico/` (separado do monorepo `aiox-core`). Este ADR vive em `MeuProjeto/docs/` como documentação de planejamento até o scaffold.

```
code-reviewer-sadico/
├── app/
│   ├── layout.tsx                 # Root layout, fonts, metadata
│   ├── page.tsx                   # Review Studio (Server Component shell)
│   ├── globals.css                # Tailwind + CSS variables (tokens VN)
│   └── api/
│       └── review/
│           └── route.ts           # POST — Groq stream + rate limit + validação
├── components/
│   ├── review-studio/
│   │   ├── ReviewStudio.tsx       # Client: orquestra layout 3 colunas
│   │   ├── CodeEditor.tsx         # textarea + contador de chars
│   │   ├── PersonaSelector.tsx    # Akari | Hina | Alice
│   │   ├── LanguageSelect.tsx
│   │   ├── ReviewButton.tsx
│   │   ├── HistorySidebar.tsx     # lista + clear + restore
│   │   ├── VisualNovelPanel.tsx   # sprite + balão
│   │   └── SpeechBubble.tsx       # typewriter + aria-live
│   └── ui/                        # primitivos (Button, Select, Dialog confirm)
├── lib/
│   ├── groq/
│   │   ├── client.ts              # Groq singleton (server-only)
│   │   └── stream-review.ts       # createStream + system prompts por persona
│   ├── prompts/
│   │   ├── base.ts                # Regras globais (roast código, estrutura FR5)
│   │   ├── akari.ts
│   │   ├── hina.ts
│   │   └── alice.ts
│   ├── api/
│   │   ├── schemas.ts             # Zod: ReviewRequest, ErrorResponse
│   │   └── rate-limit.ts          # Upstash + fallback dev
│   ├── storage/
│   │   ├── schema.ts              # Tipos + Zod localStorage v1
│   │   ├── keys.ts                # STORAGE_KEY = 'sadico-reviewer:v1'
│   │   └── history-repository.ts  # get, add, clear, migrate
│   ├── constants.ts               # LANGUAGES, PERSONAS, LIMITS
│   └── utils.ts
├── public/
│   └── characters/
│       ├── akari.png
│       ├── hina.png
│       └── alice.png
├── types/
│   └── index.ts                   # Re-exports de tipos públicos
├── tests/
│   ├── lib/storage.test.ts
│   ├── lib/schemas.test.ts
│   └── api/review.route.test.ts   # mock Groq + rate limit
├── .env.example
├── .env.local                     # gitignored
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── vitest.config.ts
├── package.json
└── README.md
```

**Convenções:**

- Arquivos com `'use client'` apenas em `components/review-studio/*` e hooks.
- `lib/groq/*` e `lib/prompts/*` importados **somente** de Route Handlers ou Server Actions — nunca do cliente.
- Sprites em `public/characters/{persona}.png`; `next/image` com `width`/`height` fixos e `alt` descritivo (FR a11y).

**Scaffold inicial:**

```bash
npx create-next-app@latest code-reviewer-sadico \
  --typescript --tailwind --eslint --app --src-dir=false --import-alias "@/*"
cd code-reviewer-sadico
npm install groq-sdk zod @upstash/ratelimit @upstash/redis
npm install -D vitest @vitejs/plugin-react
```

---

### 3. Schema da API

#### 3.1 `POST /api/review`

**Request** (`Content-Type: application/json`):

```typescript
// lib/api/schemas.ts
import { z } from 'zod';

export const PersonaIdSchema = z.enum(['akari', 'hina', 'alice']);

export const LanguageSchema = z.enum([
  'javascript',
  'typescript',
  'python',
  'java',
  'csharp',
  'go',
  'sql',
  'html_css',
  'other',
]);

export const ReviewRequestSchema = z.object({
  code: z.string().min(1).max(8000),
  language: LanguageSchema,
  persona: PersonaIdSchema,
});

export type ReviewRequest = z.infer<typeof ReviewRequestSchema>;
```

**Exemplo:**

```json
{
  "code": "function add(a, b) { return a + b }",
  "language": "javascript",
  "persona": "akari"
}
```

**Response — sucesso (streaming):**

| Header | Valor |
|--------|-------|
| `Content-Type` | `text/plain; charset=utf-8` |
| `Cache-Control` | `no-cache, no-transform` |
| `X-Review-Persona` | `akari` \| `hina` \| `alice` (opcional, debug) |

Corpo: **stream de texto puro** (tokens concatenados). O cliente faz append incremental no balão VN. Não usar SSE com eventos nomeados no MVP — `text/plain` + `ReadableStream` é mais simples que `data:` frames.

**Response — erro (JSON):**

```typescript
export const ErrorCodeSchema = z.enum([
  'VALIDATION_ERROR',
  'RATE_LIMIT_EXCEEDED',
  'GROQ_ERROR',
  'TIMEOUT',
  'INTERNAL_ERROR',
]);

export const ErrorResponseSchema = z.object({
  error: z.object({
    code: ErrorCodeSchema,
    message: z.string(),       // PT-BR, pode usar tom da persona em mensagens 4xx leves
    retryAfterSeconds: z.number().optional(), // quando 429
  }),
});

export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
```

**Status HTTP:**

| Status | `code` | Quando |
|--------|--------|--------|
| 400 | `VALIDATION_ERROR` | Zod falhou, código vazio, > MAX_SNIPPET_CHARS |
| 429 | `RATE_LIMIT_EXCEEDED` | > 15 req/IP/hora |
| 502 | `GROQ_ERROR` | Groq 4xx/5xx ou stream abortado |
| 504 | `TIMEOUT` | Abort após 45s (PRD NFR1) |
| 500 | `INTERNAL_ERROR` | Erro inesperado |

**Exemplo 429:**

```json
{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Chega por agora. 15 reviews por hora — volta depois.",
    "retryAfterSeconds": 1847
  }
}
```

#### 3.2 Fluxo da Route Handler

```
Client POST /api/review
    → extrair IP (x-forwarded-for | x-real-ip)
    → rateLimit.limit(ip) — se fail → 429 JSON
    → ReviewRequestSchema.safeParse(body) — se fail → 400 JSON
    → montar messages[] = [system: persona+base, user: code+language]
    → groq.chat.completions.create({ stream: true, ... })
    → return new Response(ReadableStream, { headers text/plain })
```

**Nunca** logar `body.code` em produção (NFR6 PRD).

---

### 4. Streaming Groq no Next.js App Router

#### 4.1 Servidor — `app/api/review/route.ts`

```typescript
import Groq from 'groq-sdk';
import { buildMessages } from '@/lib/groq/stream-review';
import { checkRateLimit } from '@/lib/api/rate-limit';
import { ReviewRequestSchema } from '@/lib/api/schemas';

export const runtime = 'nodejs';        // groq-sdk requer Node (não Edge)
export const maxDuration = 45;          // Vercel Pro; Hobby = 10s — documentar no README

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit(ip);
  if (!rl.success) {
    return Response.json(
      { error: { code: 'RATE_LIMIT_EXCEEDED', message: '...', retryAfterSeconds: rl.retryAfter } },
      { status: 429 }
    );
  }

  const parsed = ReviewRequestSchema.safeParse(await req.json());
  if (!parsed.success) {
    return Response.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Snippet inválido.' } },
      { status: 400 }
    );
  }

  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  const messages = buildMessages(parsed.data);

  const completion = await groq.chat.completions.create({
    model: process.env.GROQ_MODEL ?? 'llama-3.3-70b-versatile',
    messages,
    stream: true,
    temperature: 0.6,
    max_tokens: 2048,
  });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const abort = AbortSignal.timeout(45_000);
      try {
        for await (const chunk of completion) {
          if (abort.aborted) throw new Error('TIMEOUT');
          const text = chunk.choices[0]?.delta?.content;
          if (text) controller.enqueue(encoder.encode(text));
        }
        controller.close();
      } catch {
        controller.error(new Error('GROQ_STREAM_ERROR'));
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache',
    },
  });
}

function getClientIp(req: Request): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1'
  );
}
```

#### 4.2 Cliente — consumo do stream

```typescript
// hooks/useReviewStream.ts ('use client')
export async function streamReview(
  payload: ReviewRequest,
  onChunk: (text: string) => void,
  signal?: AbortSignal
): Promise<string> {
  const res = await fetch('/api/review', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    const err = await res.json();
    throw err; // ErrorResponse
  }

  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let full = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    full += chunk;
    onChunk(full); // SpeechBubble recebe texto acumulado
  }

  return full;
}
```

**Typewriter (FR UX):** Se `preferences.typewriterEnabled` e `!prefers-reduced-motion`, animar exibição localmente *após* chunks; se reduced motion, mostrar `full` direto.

#### 4.3 System prompt (estrutura FR5)

`buildMessages()` concatena:

1. `lib/prompts/base.ts` — regras: roast só do código, estrutura em 4 seções, PT-BR, não inventar bugs, priorizar segurança.
2. `lib/prompts/{persona}.ts` — voz Akari / Hina / Alice.
3. User message:

```text
Linguagem declarada: {language}
Analise o snippet abaixo e responda na estrutura obrigatória.

``` 
{code}
```
```

---

### 5. Rate limit — 15 reviews / IP / hora

#### 5.1 Produção (recomendado)

```typescript
// lib/api/rate-limit.ts
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const redis = Redis.fromEnv();

const ratelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(15, '1 h'),
  prefix: 'sadico:review',
});

export async function checkRateLimit(identifier: string) {
  return ratelimit.limit(identifier);
}
```

Chave: IP sanitizado. Upstash free tier cobre MVP.

#### 5.2 Desenvolvimento local (fallback)

Se `UPSTASH_REDIS_REST_URL` ausente, usar `Map<string, { count: number; resetAt: number }>` em `globalThis` com mesma janela 1h — **best-effort**, apenas dev.

#### 5.3 Vercel Hobby

`maxDuration` default 10s pode cortar reviews longos. Opções: encurtar `max_tokens`, modelo `8b-instant`, ou upgrade Pro para 45s alinhado ao PRD.

---

### 6. Schema `localStorage`

**Chave:** `sadico-reviewer:v1`

```typescript
// lib/storage/schema.ts
import { z } from 'zod';
import { PersonaIdSchema, LanguageSchema } from '@/lib/api/schemas';

export const ReviewHistoryItemSchema = z.object({
  id: z.string().uuid(),
  createdAt: z.string().datetime(), // ISO 8601
  code: z.string().max(8000),
  language: LanguageSchema,
  persona: PersonaIdSchema,
  response: z.string(),
  preview: z.string().max(80),      // primeiras linhas do code p/ sidebar
});

export const UserPreferencesSchema = z.object({
  typewriterEnabled: z.boolean().default(true),
  lastPersona: PersonaIdSchema.optional(),
  lastLanguage: LanguageSchema.optional(),
});

export const StorageV1Schema = z.object({
  version: z.literal(1),
  history: z.array(ReviewHistoryItemSchema).max(20),
  preferences: UserPreferencesSchema,
});

export type StorageV1 = z.infer<typeof StorageV1Schema>;
export type ReviewHistoryItem = z.infer<typeof ReviewHistoryItemSchema>;
```

**Exemplo persistido:**

```json
{
  "version": 1,
  "history": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "createdAt": "2026-05-24T18:30:00.000Z",
      "code": "SELECT * FROM users WHERE id = \" + userId",
      "language": "sql",
      "persona": "hina",
      "response": "## Abertura\n...\n## Problemas\n1. SQL injection...",
      "preview": "SELECT * FROM users WHERE id = \" + userId"
    }
  ],
  "preferences": {
    "typewriterEnabled": true,
    "lastPersona": "hina",
    "lastLanguage": "sql"
  }
}
```

**Operações (`history-repository.ts`):**

| Método | Comportamento |
|--------|---------------|
| `load()` | `JSON.parse` + `StorageV1Schema.safeParse`; se inválido → estado vazio |
| `add(item)` | prepend; slice(0, 20); `preview` = first line of code |
| `remove(id)` | filter history |
| `clear()` | `history: []` mantendo preferences |
| `save(state)` | stringify; try/catch quota exceeded → toast erro |

**Migração:** Futuro `v2` usa chave `sadico-reviewer:v2`; ao detectar `v1`, migrar uma vez e remover chave antiga.

**SSR:** Todo acesso a `localStorage` apenas em `useEffect` ou handlers client; estado inicial vazio no servidor.

---

### 7. Mapeamento PRD → arquitetura

| PRD | Implementação |
|-----|---------------|
| FR4 POST /api/review | `app/api/review/route.ts` |
| FR5 estrutura resposta | `lib/prompts/*` + instrução no system prompt |
| FR7 histórico 20 itens | `StorageV1Schema.history.max(20)` |
| FR8 sidebar restore | `HistorySidebar` + `load()` por `id` |
| NFR2 API key | `GROQ_API_KEY` só em servidor |
| NFR3 sem DB | Sem Prisma/SQL; Upstash só rate limit |
| NFR6 sem log de código | `console.log` proibido com body em prod |
| Sprites PNG | `public/characters/*.png` |

---

## Consequences

### Positivas

- Groq entrega primeiro token rápido → atende NFR1 e métrica de produto.
- Stream `text/plain` evita complexidade de SSE/EventSource no MVP.
- Zod único para API e storage reduz drift de tipos.
- Upstash garante rate limit correto em serverless multi-instância.
- Estrutura de pastas clara para @dev implementar por epic.

### Negativas / trade-offs

- **Upstash** é dependência externa (não é “DB de app”, mas adiciona setup Vercel).
- **Vercel Hobby** limita duração da function (10s) — reviews longos podem truncar sem Pro.
- **Rate limit por IP** é frágil atrás de NAT corporativo (aceitável no MVP).
- **localStorage** não sincroniza entre dispositivos (escopo PRD).
- **Groq** pode variar qualidade em PT-BR vs OpenAI — mitigar com prompts rígidos e modelo 70B.

---

## Handoff

| Agente | Próximo passo |
|--------|----------------|
| **@sm** | Stories Epic 1–4 com AC ligados a FR/NFR e paths deste ADR |
| **@ux-design-expert** | Spec visual dos PNG (tamanhos, estados loading/success) |
| **@dev** | Scaffold `code-reviewer-sadico` + Epic 1 (`route.ts`, prompts, rate limit) |

---

## Change Log

| Date | Version | Description | Author |
|------|---------|-------------|--------|
| 2026-05-24 | 1.0 | ADR inicial — stack, estrutura, API, Groq stream, localStorage | Aria (@architect) |
