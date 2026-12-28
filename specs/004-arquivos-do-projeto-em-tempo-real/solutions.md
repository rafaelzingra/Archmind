# Solutions: 004 - Arquivos do projeto em tempo real

## Decisão

Mesmo desenho das anteriores: Spring JDBC, sessão por cookie, escritório sempre da sessão. Arquivos ficam num bucket S3 privado (SeaweedFS no Docker, S3 real na 010) acessado pelo AWS SDK v2 (`software.amazon.awssdk:s3`, única dependência nova). O "tempo real" é consulta periódica da tela. Enquadra-se em `docs/arquitetura.md`; não precisa de ADR.

## Armazenamento no `docker-compose.yml`

- Serviço `storage`: `chrislusf/seaweedfs:4.59`, comando `server -s3 -dir=/data` com `-s3.config` apontando para um JSON de desenvolvimento versionado em `storage/s3.json` (chave e segredo de desenvolvimento), volume nomeado, porta `8333` publicada. O bucket `archmind-arquivos` é criado pelo servidor na subida se não existir.
- `backend` ganha `S3_ENDPOINT` (`http://storage:8333`), `S3_PUBLIC_URL` (`http://localhost:8333`), `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_REGION` (`us-east-1`), com padrões de desenvolvimento, e `depends_on: storage`. Acesso por path-style. O cliente S3 usa `requestChecksumCalculation` e `responseChecksumValidation` em `WHEN_REQUIRED`: com o padrão do SDK (soma de verificação em trailer, `aws-chunked`) o SeaweedFS 4.00 grava a moldura do envio dentro do objeto. Pelo mesmo motivo o envio usa `chunkedEncodingEnabled(false)` e o conteúdo entra como fornecedor de fluxo (relido para o hash), senão o objeto ganha `Content-Encoding: aws-chunked`.
- Se o `storage` não subir com esse comando, ajustar os argumentos mantendo a imagem e a versão; trocar de imagem exige novo Grill.

## Dados

Migration `V4__arquivos.sql`:

- `arquivo(id uuid pk, escritorio_id fk, projeto_id fk, nome, criado_em)`; índice único em `(projeto_id, lower(nome))`.
- `arquivo_versao(id uuid pk, arquivo_id fk, numero int, nome_original, extensao, tamanho bigint check > 0, chave unique, enviado_por fk usuário, criado_em)`; único `(arquivo_id, numero)`.
- `chave` = `{escritorio_id}/{projeto_id}/{versao_id}` (nunca o nome enviado pela pessoa).

## Contrato de API

Todas exigem sessão (401 sem ela), sem restrição de papel. Erros no formato da 002 (`{"erro":...}`). Projeto ou arquivo de outro escritório, inexistente ou com `{id}` não-UUID: 404 `projeto_nao_encontrado` / `arquivo_nao_encontrado`.

| Método e caminho | Corpo e resposta |
|---|---|
| `GET /api/projetos/{id}/arquivos` | 200 `[Arquivo]` ordenado por nome (sem maiúsculas) |
| `POST /api/projetos/{id}/arquivos` | `multipart/form-data`, campo `arquivo` (um por chamada; a tela envia um após o outro) → 201 `Arquivo`. 400 `arquivo_vazio`; 413 `arquivo_grande` (> 50 MB); 400 `nome_invalido` (vazio, > 200, com `/`, `\` ou caractere de controle: CR, LF, NUL e demais abaixo de 0x20, ou 0x7F) |
| `GET /api/projetos/{id}/arquivos/{arquivoId}/versoes/{numero}/link` | 200 `{url,expiraEm,abreNaTela}`; com `?baixar=true` o link é assinado com `attachment; filename*=UTF-8''<nome original da versão>` e `application/octet-stream` para qualquer extensão (é o que o "Baixar" usa; "Abrir" não manda o parâmetro e segue inline);  404 `versao_nao_encontrada` se a versão não existir (ou o número não for inteiro) |

`Arquivo` = `{id,nome,versaoAtual,versoes:[Versao]}`. `Versao` = `{numero,tamanho,enviadoPor:{id,nome},criadoEm,abreNaTela}`, da mais nova para a mais antiga. `abreNaTela` é verdadeiro só para `pdf`, `png`, `jpg`, `jpeg`.

## Regras de implementação

- **Envio:** valida projeto do escritório, tamanho (`spring.servlet.multipart.max-file-size` e `max-request-size` em 50 MB; o estouro vira 413 com o formato da 002) e nome. Grava o objeto com a chave nova e depois o registro, numa transação: acha ou cria o `arquivo` por `(projeto_id, lower(nome))` com `insert ... on conflict do nothing`, e cria a versão `max(numero)+1`. Em conflito do índice `(arquivo_id, numero)`, repete até 3 vezes.
- **Gravação:** o `PutObject` grava `Content-Type` e `Content-Disposition` fixos pela extensão (mesmos valores do link), para que a R4 não dependa só de o armazenamento honrar os cabeçalhos de resposta do link.
- **Limite e Lambda:** 50 MB vale no computador. O envio pelo servidor não passa de cerca de 6 MB na Lambda (ADR-002); a 010 decide entre baixar o limite e trocar o envio por link temporário de upload com confirmação. Não se promete que o código não muda.
- **Link:** confere o escritório e o projeto, depois assina um GET de 5 minutos com o host de `S3_PUBLIC_URL`. `abreNaTela`: `Content-Disposition: inline` e `Content-Type` fixo pela extensão (`application/pdf`, `image/png`, `image/jpeg`); os demais, `attachment; filename*=UTF-8''<nome original>` e `application/octet-stream`. Os dois valores entram na assinatura (`response-content-*`).
- `S3_PUBLIC_URL` só aparece no link; endereço e chave de armazenamento nunca vão ao banco nem à tela.
- **Extensão:** minúscula, depois do último ponto; sem ponto, vazia (baixa).
- **Atualização na tela:** `GET .../arquivos` é a única consulta periódica; é barata (duas queries por projeto, sem ler objeto).

## Componentes

- **backend/**: pacote `com.archmind.arquivos` (controller, repositório `JdbcTemplate`, `ArmazenamentoS3` atrás de uma interface para trocar por fake nos testes). Cria o bucket na subida (ignora "já existe").
- **frontend/**: `/projetos/:id` ganha abas "Resumo" (a da 003) e "Arquivos". A aba "Arquivos" tem envio (seletor e arrastar), lista com versão atual, histórico expansível, "Abrir" (visualização na própria página com `<iframe>` para PDF e `<img>` para imagem, usando o link temporário) e "Baixar". Hook de consulta a cada 5 s, parado com `document.hidden` e retomado em `visibilitychange`; ignora a resposta antiga se uma mais nova já chegou; uma falha isolada não mostra erro. O link é pedido no clique, nunca guardado na lista.

## Testes

- **Servidor (JUnit + Testcontainers, na base da 003):** envio cria v1 e reenvio v2 com maior número como atual (C1); nome com caixa diferente é o mesmo arquivo; 0 bytes e > 50 MB; nome inválido, incluindo CR, LF e NUL; `abreNaTela` só nas quatro extensões e `.svg` não abre; link com `X-Amz-Expires=300` e endpoint do link exigindo sessão do escritório dono; 401 sem sessão e dois escritórios (o outro não lista, não pede link, 404) (C3); envios simultâneos do mesmo nome dão versões distintas. Armazenamento falso na maioria; um teste de integração com contêiner `chrislusf/seaweedfs:4.59` grava, assina e baixa o link, e confere `Content-Type` e `Content-Disposition` devolvidos para um PDF (inline) e um SVG (attachment, octet-stream) (C2).
- **Tela (Playwright, `page.route`):** vazio, lista com versões, envio com erro por arquivo, abrir PDF e imagem, só baixar para DWG, e a lista mudando sozinha quando a resposta do `page.route` muda (C4, simulado com relógio da página), nos tamanhos de computador e celular. Os prints de `screenshots/` saem de script temporário, apagado depois.
