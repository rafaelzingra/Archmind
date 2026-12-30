# Solutions: 018 - Instagram: conta e estatísticas

## Decisão

O `GET /api/instagram` do `InstagramController` (032, 019) ganha a `conexao`; as rotas da conexão ficam no `ConexaoController` (serviço `ConexaoInstagram`), para não inchar o controller antigo; o contato com a Meta fica em um cliente próprio (`MetaClient`, interface com uma implementação HTTP e uma simulada nos testes), a sincronização em um serviço, e o disparo automático em um `@Scheduled`. Enquadra-se em `docs/arquitetura.md` ("Tokens do Instagram ... cifrados e nunca chegam à tela"); não precisa de ADR. Alternativas no [Grill](grill.md). Regras na [spec](spec.md).

## Contrato de API

Todos exigem o titular (equipe: 403), exceto o retorno do login. Filtram pelo `escritorio_id` da sessão.

- **`GET /api/instagram`** (existente) ganha `conexao`:
  `{ situacao, conta, atualizadaEm, ultimoErro, contas }`. `situacao`: `NAO_CONFIGURADA` (falta `.env`; `faltando`: nomes das variáveis), `DESCONECTADA`, `ESCOLHER` (`contas`: `[{ id, nome }]`), `CONECTADA`, `VENCIDA`. `conta` é `@usuario` ou `null`; `atualizadaEm` é ISO em UTC ou `null`; `ultimoErro` é texto curto da última falha ou `null`. Nunca traz token. `semanas` e `publicacoes` seguem a forma da 032 e passam a seguir a R1 da spec (o valor da Meta vale por campo, senão o digitado); cada publicação ganha `fonte` e `apagavel` (`false` para `API`). `vazio` considera também os dados da Meta.
- **`POST /api/instagram/conexao/iniciar`**: sem corpo. Cria um `state` e devolve 200 `{ url }` (endereço de login da Meta). Sem configuração: 409 `meta_nao_configurada` com `faltando`.
- **`GET /api/instagram/conexao/retorno?code&state`** (pública, ver Segurança): troca o `code` por token de longa duração, lista as contas profissionais e: uma conta, grava `CONECTADA` e busca os números; várias, grava `ESCOLHER`; nenhuma, erro. Responde 302 para `/instagram?conexao=ok|escolher|erro&motivo=<codigo>` (`motivo`: `state`, `recusado`, `sem_conta`, `meta`, `config`). `state` inválido, vencido (10 min) ou já usado: 302 com `erro` e `motivo=state`, sem gravar.
- **`POST /api/instagram/conexao/token`** `{ token }` (1 a 2000): troca por longa duração, lê o vencimento e a(s) conta(s) como no retorno. 200 com `conexao`. Token recusado: 422 `token_invalido` com `campos.token`; token sem conta profissional: 422 `sem_conta` com `campos.token`; Meta fora do ar: 502 `meta_indisponivel`. Sem configuração: 409 `meta_nao_configurada`.
- **`POST /api/instagram/conexao/escolher`** `{ id }`: só em `ESCOLHER`, com `id` entre as `contas`, senão 400 `campos.id`; 409 `estado_mudou` fora de `ESCOLHER`. 200 com `conexao`; já busca os números.
- **`POST /api/instagram/conexao/atualizar`**: sem corpo. Só `CONECTADA` (senão 409 `nao_conectada`; `VENCIDA`: 409 `conexao_vencida`). Menos de 60 s da última manual: 429 `aguarde`. Sincronização em andamento: 409 `atualizando`. Meta fora do ar: 502 `meta_indisponivel`, sem apagar nada. Autorização recusada (OAuthException 190): marca `VENCIDA` e responde 409 `conexao_vencida`. 200 com `conexao`.
- **`DELETE /api/instagram/conexao`**: 204. Apaga o token e a escolha pendente; mantém a linha com `situacao = DESCONECTADA` e todos os dados. Sem conexão: 204 também.
- **`DELETE /api/instagram/publicacoes/{id}`** (existente): publicação de `fonte = 'API'`: 409 `publicacao_da_meta`.

## Dados

Uma migration, no próximo número livre depois de trazer a `develop` (hoje V22 é a última) e conferindo as `feat/*` abertas. Os nomes dos `check` e do `unique` que o Postgres gerou são conferidos na hora.

- `instagram_conexao`: `escritorio_id` (chave primária e `references escritorio`), `situacao` (check dos cinco valores, sem `NAO_CONFIGURADA`, que é de ambiente), `conta_id`, `usuario`, `token_cifrado bytea` nulo, `vence_em timestamptz`, `contas_pendentes jsonb` (id, nome e o token vale só dentro de `token_cifrado`), `atualizada_em`, `ultima_manual_em`, `sincronizando_desde timestamptz` (trava, expira em 5 min), `ultimo_erro`, `criado_em`.
- `instagram_estado_login`: `state_hash text primary key` (SHA-256 do `state`), `escritorio_id`, `expira_em`.
- `instagram_semana`: o `unique (escritorio_id, inicio)` vira `unique (escritorio_id, inicio, fonte)`: a mesma semana pode ter uma linha `MANUAL` e outra `API`. O upsert do `PUT /api/instagram/semanas/{inicio}` passa a conflitar nessa chave com `fonte = 'MANUAL'` e nunca toca a linha `API`. Leitura: por campo, `coalesce(API, MANUAL)`, em um só ponto de código usado pelo `GET /api/instagram` e pelo `PonteController` (que hoje lê `instagram_semana` direto e passaria a receber semanas duplicadas). GET e ponte devolvem uma semana por `inicio`, com `fonte` em texto por semana: `API` se ao menos um campo veio da Meta, senão `MANUAL`; e `fontes` ao lado (`{ visualizacoes, seguidores, interacoes, visitasPerfil }`, cada um `API`, `MANUAL` ou `null`), igual nos dois (Grill Q10). Uma semana sem nenhuma métrica da Meta não gera linha `API` (o `check` de ao menos um valor não nulo, da V15, rejeitaria).
- `instagram_publicacao`: ganha `externo_id text` e `unique (escritorio_id, externo_id)` (vários nulos permitidos). O upsert da Meta atualiza `titulo`, `formato`, `publicada_em` e `visualizacoes` da linha `API` com o mesmo `externo_id`.

## Segurança

- **Token:** AES-GCM com chave de `INSTAGRAM_TOKEN_CHAVE` (32 bytes em base64) e IV aleatório por gravação, guardado junto do texto cifrado. Nunca em log, resposta, mensagem de erro ou ponte. Sem a chave, ou com chave que não decodifica em 32 bytes, `situacao = NAO_CONFIGURADA` e `faltando` inclui `INSTAGRAM_TOKEN_CHAVE`. Chamadas à Meta usam o token em cabeçalho `Authorization` e têm tempo limite de 10 s.
- **Retorno do login:** o navegador chega vindo da Meta, então o filtro "só deste computador" (`AcessoSemLogin`) e o cookie `SameSite=Strict` não valem ali. `GET /api/instagram/conexao/retorno` (só GET, caminho exato) entra no `permitAll` da `SegurancaConfig`, antes da regra `/api/instagram/**` com `hasRole("TITULAR")` (a primeira regra que casa vale), e só age com um `state` aleatório (32 bytes), de uso único, guardado só como hash e preso ao `escritorio_id` de quem o pediu; consumi-lo é um `delete ... returning` atômico. Sem outro efeito além de gravar a conexão desse escritório.
- Resto de `/api/instagram/**` continua `hasRole("TITULAR")`. Teste: sem sessão, as outras rotas de conexão (inclusive `POST` no mesmo caminho do retorno) respondem 401.
- `META_APP_SECRET` só no servidor. O endereço de retorno vem de `META_REDIRECT_URI` (padrão `http://localhost:${FRONTEND_PORT}/api/instagram/conexao/retorno`, que o proxy do frontend repassa ao servidor).

## Componentes

- **`.env.example` e `docker-compose.yml`:** `META_APP_ID`, `META_APP_SECRET`, `META_REDIRECT_URI`, `INSTAGRAM_TOKEN_CHAVE`, todos opcionais e vazios no `.env.example`. O `docker-compose.yml` repassa as variáveis sem valor padrão: uma chave fixa no repositório anularia a cifra. O guia ensina a gerar a chave (32 bytes em base64).
- **`CifraToken`:** cifrar e decifrar, com teste de ida e volta e de adulteração.
- **`MetaClient`:** `urlDeLogin(state)`, `trocarCode`, `alongar(token)`, `vencimento(token)`, `contas(token)`, `semana(conta, token, inicio, fim)`, `seguidores`, `publicacoes`. Versão da API e nomes das métricas (visualizações, interações totais, visitas ao perfil) em constantes de um só arquivo. Pede só as permissões de leitura de insights da conta e de lista de Páginas. Erro de autorização vira exceção própria; outro erro, `MetaIndisponivel`.
- **`SincronizaInstagram`:** pega a trava (`update ... where sincronizando_desde is null or < agora - 5 min`), busca as quatro semanas mostradas (o que a Meta recusar fica de fora, Q9), o seguidor da semana atual e as publicações dos últimos 28 dias, grava como `API` e solta a trava. Antes de gravar, na mesma transação, confere que a conexão ainda é `CONECTADA` e que `conta_id` é a mesma do início; senão descarta o resultado sem gravar, para desconectar ou trocar de conta durante a busca não deixar dado da conta antiga. Renova o token se `vence_em` está a 15 dias ou menos. Datas pela `Hoje.de(clock)`.
- **`@Scheduled` (`@EnableScheduling` na aplicação):** a cada 6 horas e uma vez ao subir, para cada conexão `CONECTADA` com `atualizada_em` anterior a 6 horas; um escritório com erro não impede os outros.
- **`docs/guia-meta.md` (novo, curto):** criar o aplicativo na Meta em modo de desenvolvimento, adicionar o produto Facebook Login, cadastrar o endereço de retorno, copiar id e segredo para o `.env`, gerar a chave com um comando, e como gerar um token no painel para o caminho alternativo.
- **Frontend:** `Instagram.tsx` ganha a situação e os botões no cabeçalho e lê `?conexao=` ao voltar do login; `JanelaConexao.tsx` (novo, usa `Janela`) com entrar, colar token, escolher conta e o texto de "falta configurar"; `dadosInstagram.ts` ganha o texto de cada situação e o "Atualizado em" (nome sem colisão de maiúsculas, como na 032). `JanelaInstagram.tsx` mostra o aviso da US5.2 com a conta conectada.

## Testes

- **Backend (`InstagramConexaoTest`, com `MetaClient` simulado):** `GET` em cada situação; iniciar (feliz, sem configuração); retorno (uma conta, várias, nenhuma, `state` inválido, vencido, reutilizado, de outro escritório, sem sessão); token colado (feliz, recusado); escolher; atualizar (feliz, 429, trava ativa, Meta fora do ar mantendo dados, 190 virando `VENCIDA`); desconectar mantém semanas e publicações; `PUT` semana não altera a linha `API` e `GET` aplica o `coalesce`; publicação `API` não se apaga; token cifrado no banco e ausente em toda resposta; 403 da equipe, 401 sem sessão nas rotas de conexão (exceto o retorno) e isolamento entre escritórios; renovação com 15 dias; agendador (só `CONECTADA`, só vencida de 6 horas, erro de um não para outro, relógio fixo).
- **Unidade:** `CifraToken` (ida e volta, adulteração, chave errada); `dadosInstagram.ts` (textos e data).
- **Tela (Playwright, `page.route`, 1280 e 390 px):** C1 a C7 com retorno `?conexao=ok`, falta de configuração, escolha de conta, vencida e erro; prints em `screenshots/` comparados com o protótipo.
- **Semana mista (GET e ponte):** com `MANUAL` e `API` na mesma semana, ambos devolvem uma só, combinada por campo, com `fonte` `API` e `fontes` corretas; só `MANUAL` dá `fonte` `MANUAL`.
- **Sincronização concorrente:** desconectar ou trocar de conta durante a sincronização não grava dados da conta antiga.
- **Regressão:** `InstagramTest` e `InstagramSugestaoTest` seguem passando com a nova chave de semana.
