# Grill: 002 - Acesso ao escritório

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** a 001 está entregue (✅ na visão do produto): servidor Spring com Flyway até `V1`, tela React com Vite e Playwright, compose e CI. Esta feature reaproveita tudo isso e não depende de mais nada.
- **Insumos externos:** nenhum. Não há envio de e-mail (o titular copia o link), então não precisa de conta de e-mail. O segredo da sessão vem de `JWT_SECRET`: `.env.example` traz um valor só de desenvolvimento e o valor real de produção é definido na Feature 010.

## Perguntas

### Q1 - Como nasce a conta do escritório?

- **A (recomendada):** cadastro público de primeiro acesso (nome do escritório, nome, e-mail, senha) que só funciona enquanto não existe nenhum escritório. Depois disso, só por convite. Atende "quem não foi convidado não entra" e dispensa dado semeado.
- **B:** criar o titular por variável de ambiente ou script.
- **C:** cadastro sempre aberto (qualquer um cria escritório).
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B, C (C contradiz "um escritório por conta" e o requisito de só entrar convidado).

### Q2 - Como o convite chega à pessoa?

- **A (recomendada):** o sistema gera um link e o titular o copia e envia por onde quiser. Sem serviço de e-mail, sem conta externa.
- **B:** envio automático por e-mail (exige provedor e credencial).
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (exige insumo externo, fica para depois).

### Q3 - Quanto tempo vale o convite e a sessão?

- **A (recomendada):** convite de 7 dias e uso único; sessão de 8 horas, sem renovação automática.
- **B:** convite de 24 horas e sessão de 30 dias.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B.

### Q4 - Proteção contra tentativa de senha?

- **A (recomendada):** 5 erros seguidos na mesma conta bloqueiam por 15 minutos, contado no banco (a produção é sem servidor ligado, então contador em memória não serve).
- **B:** sem limite nesta feature.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B.

### Q5 - Trocar papel ou desativar um membro entra aqui?

- **A (recomendada):** não. O resultado esperado fala em definir o papel ao convidar. Entra só revogar convite pendente. Trocar papel, desativar membro e recuperar senha viram feature própria depois.
- **B:** incluir trocar papel e desativar agora.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (aumenta a feature além do objetivo; revisar se a arquiteta precisar tirar alguém logo).

### Q6 - O que as áreas ainda não construídas mostram?

- **A (recomendada):** página com o título e "Em breve", só para o menu e a regra de papel já existirem e serem testáveis.
- **B:** esconder as áreas até cada feature entregar a sua.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (a navegação pronta é parte do resultado esperado).

### Q7 - Quais áreas são só do titular?

- **A:** Financeiro, Notas fiscais, Instagram e Equipe; Cotações aberta aos dois papéis.
- **B (recomendada):** além dessas, Cotações também só do titular. A tabela de papéis da visão do produto dá à equipe apenas projetos, agenda e tarefas.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção B. Alternativas: A (abriria Cotações à equipe, contra a tabela de papéis).

## Riscos

- **K1:** cookie `Secure` em `http://localhost`: Chrome, Edge e Firefox aceitam em localhost; Safari não. Tratado: `Secure` é ligado por padrão e `COOKIE_SECURE=false` fica no `.env.example` para desenvolvimento.
- **K2:** `saude.spec.ts` da 001 faz `goto('/')`, que agora redireciona para `/entrar`. Tratado: a T003 muda o teste para `/estado`, que é pública.
- **K3:** mexer no `SaudeController` quebraria R3 da 001. Tratado: `/api/saude` continua público.
