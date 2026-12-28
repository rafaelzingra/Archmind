# Review notes: 002 - Acesso ao escritório

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 23a8e0e

1. spec.md (US4.2, US4.3, C4), grill.md (Q7), solutions.md: a equipe vê Cotações, contra a tabela de papéis da visão do produto (equipe só tem Projetos, agenda e tarefas). O Q7 diz que a visão "não cita" Cotações, o que é falso. → Cotações só do titular (opção B do Q7); ajustar US4.1–4.3, areas.ts, testes e rotas do titular; corrigir o Q7 mantendo a marca "Decidido no modo autônomo, revisar".
2. solutions.md (Segurança), spec.md (US2.3, R5): o bloqueio por contador na linha do usuário revela se o e-mail existe (429 só para conta existente). → Contar falhas por e-mail normalizado, também sem conta (tabela tentativa_login na V2); 429 igual nos dois casos; teste em C2.
3. grill.md (K2), tasks.md (T003): saude.spec.ts faz goto('/') e quebra, pois / redireciona para /entrar. → T003 muda saude.spec.ts para /estado; corrigir K2; /estado público.
4. solutions.md (Segurança): não há perfis Spring no backend; "sem JWT_SECRET fora do perfil de teste" não é suportado. → JWT_SECRET sem padrão em application.properties e valor fixo nas propriedades de teste; dizer em Solutions e T001 que a suíte da 001 continua verde.
5. tasks.md (T004): exige README sobre primeiro acesso sem requisito na spec. → Tirar da T004 ou ligar a um critério (C7).

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM): 1. Cotações só do titular (Q7 opção B; US4.2/4.3, areas.ts, tasks ajustados). 2. Nova tabela `tentativa_login` por e-mail normalizado, 429 idêntico com ou sem conta (US2.3, R5, C2, T001). 3. K2 corrigido; T003 muda saude.spec.ts para /estado. 4. JWT_SECRET sem padrão em application.properties, valor fixo nas propriedades de teste; T001 exige suíte da 001 verde. 5. README ligado ao novo critério C7, movido para T005.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: c2d64cc

Os 5 achados da rodada 1 foram resolvidos. Restam:

1. solutions.md (Testes), tasks.md (T004): a seção "Tela" faz os testes Playwright gravarem prints em `screenshots/`; o método diz que a suíte não grava arquivos e os prints saem de script temporário apagado depois. → Tirar a gravação da suíte; T004 só com testes de menu e prints fora da suíte.
2. solutions.md (Componentes), tasks.md (T003): falta dizer como a tela decide entre `/entrar` e `/criar-conta` (GET /api/entrada, `precisaCriarConta`) e o que `/criar-conta` faz quando já há escritório. → Escrever em Solutions e incluir em T003 teste Playwright com `page.route` em `/api/entrada` para os dois casos.

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 2 (PM): 1. Prints saem de script temporário fora da suíte (Solutions/Testes e T004). 2. Sem sessão, a tela consulta GET /api/entrada e vai para /criar-conta ou /entrar conforme `precisaCriarConta`; /criar-conta com escritório redireciona; T003 ganha teste Playwright com `page.route` nos dois casos.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 6156df4

Os dois achados da rodada 2 estão resolvidos. Nada novo contra o checklist (segurança, alinhamento com ADR-001 e visão do produto, Grill, cobertura C1 a C7 pelas tasks T001 a T005).

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: dc4380b

1. Validacao.java:41 (exigirSenha): limite de 72 conta caracteres, mas o BCrypt limita em 72 bytes; senha com acentos acima de 36 caracteres dá 500 no cadastro e no aceite de convite. → Validar em bytes UTF-8 (máx. 72), mesmo erro de campo (400), com teste de senha multibyte longa.
2. api.ts:20, Equipe.tsx:36: sessão vencida com a tela aberta mostra "Algo deu errado" em vez de ir para a entrada. → Tratar 401 no contexto de sessão (voltar a anônimo, recarregarEntrada) e teste Playwright com /api/equipe 401 indo para /entrar.
3. estilo.css:20, index.html: fonte Archivo declarada mas não carregada (sem @font-face), font-stretch sem efeito. → Carregar a Archivo variável (atualizar Solutions se houver dependência nova) e refazer os prints; ou registrar o adiamento no Solutions e na spec.
4. screenshots/computador-equipe.png e celular-equipe.png: dois membros com o mesmo e-mail. → Refazer os prints com e-mails distintos.

## 2026-12-28 · Dev (agente, modo autônomo)

Resposta à rodada 1 (Revisor): 1. Senha limitada a 72 bytes UTF-8 em `exigirSenha`, erro 400 de campo, teste multibyte. 2. 401 em chamada autenticada volta a sessão para anônimo e redireciona para `/entrar`; teste Playwright. 3. Archivo variável carregada via `@fontsource-variable/archivo`; Solutions atualizado; prints refeitos. 4. Prints da Equipe com e-mails distintos.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: d9e5a1a

Os 4 achados da rodada 1 estão resolvidos (senha em bytes, 401 com sessão vencida, fonte Archivo, prints da Equipe). Nada novo.
