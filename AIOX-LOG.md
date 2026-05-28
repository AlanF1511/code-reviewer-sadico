# AIOX Log — Code Reviewer Sádico

## @aiox-master
**Pergunta:** Apresentei a ideia do Code Reviewer Sádico (sem DB, deploy no Vercel) e perguntei por onde começar.
**Resposta resumida:** O agente recomendou criar um repositório separado usando Next.js 15 (App Router) para esconder a API Key do LLM no backend. Sugeriu focar no prompt da persona (insulto + correção real), usar localStorage para o histórico e seguir a sequência de agentes para gerar o PRD, arquitetura e UI.

## @pm
**PRD Gerado:** O agente definiu o MVP como "Review Studio", focado em uma UI de visual novel (com as personagens Akari, Hina e Alice). Estabeleceu as regras de tom (insultar o código, não o humano), a stack (Next.js 15, localStorage para histórico) e o fluxo do usuário (colar código -> escolher personagem -> receber roast + correção técnica). Definiu foco em detectar falhas como vulnerabilidades de segurança e "código de tutorial".

## @architect
**Decisão de stack:** O agente definiu a stack baseada em Next.js 15 (App Router) e detalhou como implementar a Groq API via Route Handler para proteger a chave e garantir o streaming rápido da resposta. Também definiu os schemas de dados para o localStorage (guardando o histórico localmente) e para a API.

## @architect
**Decisão de stack:** O agente definiu Next.js 15 (App Router) com TypeScript e Tailwind CSS. A Groq API será consumida via Route Handler com streaming (`ReadableStream`) para não expor a chave no frontend. O rate limit (15 req/IP/hora) usará @upstash/ratelimit. O histórico será salvo localmente no localStorage usando o schema `sadico-reviewer:v1`.

## @ux-design-expert
**Spec gerada:** `docs/ui-spec-code-reviewer-sadico.md` — tokens (#0f0f14, #ff6b9d, #7c5cff), sprites `/public/characters/{persona}/{emotion}.png`, matriz `resolveEmotion(persona, reviewState)`, componentes React com props (ReviewStudio, VisualNovelPanel, SpeechBubble, CodeEditor, etc.).

## @sm
**Story 1.1:** `docs/stories/001-core-review-loop.md` — Core Review Loop (editor + persona + stream Groq no balão VN). ACs separados Route Handler (AC-B*) e front-end (AC-F*). Histórico/localStorage fora de escopo (Story 1.3).

## @dev
**Story 1.1 implementada:** Review Studio (VN panel, sprites + resolveEmotion), POST `/api/review` Groq stream, `useReviewStream` com getReader. Placeholders em `public/characters/`. Rodar: `cp .env.example .env.local` + `GROQ_API_KEY` → `npm run dev`.

**QA fixes (P0/P2/P3):** Protocolo `<!--SADICO_ERROR:TIMEOUT|GROQ_ERROR-->` mid-stream; cliente `useReviewStream` lança `ReviewApiError`; TypewriterText animado; `key={persona-emotion}` no sprite.

## @qa (Rodada 2)
**Veredicto:** PASS (9.2 / 10)
**Issues encontrados:** Os apontamentos anteriores (P0, P2 e P3) foram resolvidos com sucesso. O streaming trata erros corretamente e a animação funciona.

## @po
**Veredicto:** GO [8.0/10] — A story foi aprovada para implementação. O agente sugeriu refinamentos nos Critérios de Aceite referentes aos headers de streaming e limites rígidos de segurança da API Key no servidor, mas sem bloquear o handoff.

## @devops
**Comando de deploy:** npx vercel --prod
**URL final:** https://code-reviewer-sadico.vercel.app

## Reflexão
**Comentário** Genuinamente conhecer essa ferramenta foi muito divertido, já tenho planos futuros pra ela, como um mestre de RPG, achei ela perfeita para isso, sendo uma extensão da nossa criatividade.
O passo mais dificil na minha opinião foi agrdar o qa, mas o resultado final fez tudo valer a muito a pena.

