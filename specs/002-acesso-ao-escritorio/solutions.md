# Solutions: 002 - Acesso ao escritório

## Decisão

Spring Security no servidor, com sessão em JWT num cookie, e React Router na tela. Descartado: sessão em memória do servidor (a produção é sem servidor ligado) e OAuth de terceiros (sem insumo externo). Enquadra-se em `docs/arquitetura.md`; não precisa de ADR.

## Dados

Migration `V2__acesso.sql`:

- `escritorio(id uuid pk, nome, criado_em)`
- `usuario(id uuid pk, escritorio_id fk, nome, email, senha_hash, papel, criado_em)`. `papel` com check em `TITULAR` ou `EQUIPE`. Índice único em `lower(email)` (um escritório por conta).
- `tentativa_login(email_normalizado pk, falhas int, bloqueado_ate timestamptz)`: contagem por e-mail, exista conta ou não.
- `convite(id uuid pk, escritorio_id fk, email, papel, token_hash unique, expira_em, usado_em, revogado_em, criado_por fk usuario, criado_em)`.

Convite pendente é o que não tem `usado_em` nem `revogado_em` e não venceu.

## Contrato de API

Erros em JSON `{"erro":"<codigo>"}`. Campos inválidos: 400 com `{"erro":"invalido","campos":{"senha":"..."}}`.

| Método e caminho | Quem | Corpo e resposta |
|---|---|---|
| `GET /api/entrada` | público | 200 `{"precisaCriarConta":true\|false}` |
| `POST /api/conta` | público, só sem escritório | `{escritorio,nome,email,senha}` → 201 `Usuario` + cookie; 409 `conta_ja_existe` |
| `POST /api/sessao` | público | `{email,senha}` → 200 `Usuario` + cookie; 401 `credenciais_invalidas`; 429 `muitas_tentativas` |
| `GET /api/sessao` | logado | 200 `Usuario`; 401 |
| `DELETE /api/sessao` | logado | 204, cookie apagado |
| `GET /api/equipe` | titular | 200 `{membros:[{id,nome,email,papel}],convites:[{id,email,papel,expiraEm}]}` |
| `POST /api/equipe/convites` | titular | `{email,papel}` → 201 `{id,email,papel,expiraEm,token}`; 409 `email_ja_tem_acesso` |
| `DELETE /api/equipe/convites/{id}` | titular | 204; 404 se de outro escritório ou inexistente |
| `GET /api/convites/{token}` | público | 200 `{email,papel,escritorio}`; 404 `convite_invalido` |
| `POST /api/convites/{token}/aceite` | público | `{nome,senha}` → 201 `Usuario` + cookie; 404 `convite_invalido` |

`Usuario` = `{id,nome,email,papel,escritorio}`. A tela monta o link como `<origem>/convite/<token>`; o `token` só vem na resposta de criação (R4 da spec). Papel inválido no convite: 400. Equipe em rota do titular: 403 `sem_permissao`. Sem sessão em rota protegida: 401. `/api/saude` segue público.

## Segurança

- **Sessão:** JWT assinado (HS256, segredo `JWT_SECRET`, mínimo 32 caracteres; sem valor padrão em `application.properties`, então o servidor não sobe sem ele; as propriedades de teste definem um valor fixo e a suíte da 001 continua verde), claim `sub` = id do usuário, validade de 8 horas. Cookie `HttpOnly`, `SameSite=Strict`, `Secure` (desligável só por `COOKIE_SECURE=false`), `Path=/`. SameSite estrito cobre CSRF; as rotas de escrita só aceitam JSON.
- **Filtro de sessão:** a cada chamada lê o id do JWT e carrega usuário, papel e `escritorio_id` do banco. Papel e escritório nunca vêm do token nem do corpo (R1, R2). Usuário inexistente = 401.
- **Papel:** `/api/equipe/**` exige `TITULAR` (regra central na configuração de segurança, não espalhada nos controllers). Regra nova de rota do titular (inclusive as de cotação, quando existirem) entra nessa mesma lista. Todas as demais rotas, exceto as públicas da tabela e `/api/saude`, exigem sessão.
- **Senha:** BCrypt (custo 10), mínimo 10 caracteres. Falha de login retorna a mesma resposta para e-mail inexistente e senha errada; para e-mail inexistente roda um hash falso para igualar o tempo. As falhas são contadas em `tentativa_login` pelo e-mail normalizado, exista conta ou não; na 5ª, `bloqueado_ate = agora + 15 min`, e o 429 é idêntico nos dois casos. Sucesso apaga a linha.
- **Convite:** token de 32 bytes aleatórios (`SecureRandom`, base64 url). O banco guarda o SHA-256. O aceite roda em transação que marca `usado_em` com `update ... where usado_em is null` e confere 1 linha afetada, evitando uso duplo. Convite inexistente, vencido, usado e revogado devolvem o mesmo 404.
- **Criação da conta:** o cadastro roda em transação e falha com 409 se já existir qualquer escritório; a corrida entre dois cadastros é resolvida por trava (`lock table escritorio`) na transação.
- Logs não registram senha, token nem cookie.

## Componentes

- **backend/**: pacotes `com.archmind.acesso` (config de segurança, filtro, serviço de sessão), `.conta`, `.equipe`. Dependências novas: `spring-boot-starter-security` e `jjwt`. Spring JDBC (`JdbcTemplate`), sem JPA. Variáveis novas: `JWT_SECRET`, `COOKIE_SECURE`, `CONVITE_DIAS` (padrão 7).
- **frontend/**: `react-router` e `@fontsource-variable/archivo` (fonte Archivo variável, eixos de peso e largura, carregada em `main.tsx` e servida pelo próprio app, sem CDN). Um 401 fora de `/api/sessao`, `/api/conta`, `/api/convites` e `/api/entrada` (sessão vencida) faz o contexto de sessão voltar a anônimo e a tela ir para a entrada. A senha é limitada a 72 bytes UTF-8 (limite do BCrypt), com o mesmo erro de campo 400. Rotas: `/entrar`, `/criar-conta`, `/convite/:token`, `/estado` (página da 001), e as áreas dentro de um `Layout` protegido: `/projetos`, `/agenda`, `/tarefas`, `/cotacoes`, `/financeiro`, `/notas-fiscais`, `/instagram`, `/equipe`. `/` vai para `/projetos`. Um contexto de sessão chama `GET /api/sessao` ao abrir ("Verificando..."). Sem sessão (401), a tela chama `GET /api/entrada`: com `precisaCriarConta=true` vai para `/criar-conta`; com `false` vai para `/entrar`. Se `/criar-conta` for aberta quando `precisaCriarConta=false`, redireciona para `/entrar`; se `/entrar` for aberta com `true`, redireciona para `/criar-conta`.
- **Mapa de áreas** em um único arquivo (`areas.ts`: caminho, título, ícone, papéis permitidos; Projetos, Agenda e Tarefas para os dois papéis, as demais só `TITULAR`), usado pelo menu, pela barra do celular e pela proteção de rota. Menu lateral no computador, barra inferior no celular com "Mais" para o que não cabe. Rota sem permissão mostra "Você não tem acesso a esta área". Área sem tela mostra título e "Em breve".
- **Tela "Equipe"**: formulário de convite, link com botão "Copiar", listas de membros e convites com "Revogar".
- `.env.example` ganha `JWT_SECRET` (valor de desenvolvimento) e `COOKIE_SECURE=false`; o compose repassa ao `backend`.

## Testes

- **Servidor (JUnit + Testcontainers, na base da 001):** criação da conta única (C1); login certo, errado, bloqueio na 5ª falha e desbloqueio com o relógio avançado, com 429 igual para e-mail sem conta (C2); 401 sem sessão; convite completo, token usado, vencido, revogado, e-mail já existente, outro escritório (C3); equipe recebe 403 em `/api/equipe/**` e papel vem do banco, não do token (C4); `/api/saude` continua 200 sem sessão. O relógio é injetado (`Clock`).
- **Tela (Playwright, sem compose, `page.route`):** menu do titular e da equipe, acesso negado por endereço, erro de login, aceite de convite, e a escolha entre `/entrar` e `/criar-conta`, nos tamanhos de computador e celular (C4, C5). A suíte não grava arquivos: os prints de `screenshots/` saem de um script temporário, apagado depois.
