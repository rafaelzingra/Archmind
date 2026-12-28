# Spec: 004 - Arquivos do projeto em tempo real

**Branch:** `spec/004-arquivos-do-projeto-em-tempo-real` · **Data:** 2026-12-28 · **Origem:** Feature 004 da visão do produto

## Contexto e limites

Não dá para saber qual é a versão atual de uma prancha, nem ver na hora o que a equipe mudou. Esta feature acrescenta à página do projeto (003) a aba "Arquivos": enviar arquivos, ver o histórico de versões, abrir PDF e imagem na tela e baixar qualquer arquivo. A lista se atualiza sozinha a cada poucos segundos. Quem usa: titular e equipe.

**Fora de escopo:** abrir DWG, RVT ou SKP na tela (só baixar); edição de desenho; excluir, renomear ou mover arquivo; comentários; pastas; outras abas do projeto; avisos por e-mail.

**Decisões:** a visão manda atualizar a tela sozinha a cada poucos segundos (consulta periódica, sem conexão permanente). O armazenamento compatível com S3 entra no `docker-compose.yml` com versão fixa, sem MinIO. Do Grill: um arquivo é identificado pelo nome dentro do projeto; enviar o mesmo nome cria uma nova versão e a de maior número é a atual; as versões antigas continuam abríveis.

## Histórias

### US1 - Enviar arquivos (P1)

Como arquiteta, quero enviar arquivos ao projeto, para guardá-los num lugar só.

1. **Dado** a aba "Arquivos" de um projeto, **quando** escolho um ou mais arquivos e envio, **então** cada um aparece na lista como versão 1, com tamanho, quem enviou e quando.
2. **Dado** que já existe um arquivo com o mesmo nome no projeto, **quando** envio outro com esse nome, **então** ele vira a versão seguinte e passa a ser a atual; a anterior fica no histórico.
3. **Dado** um arquivo maior que o limite, **quando** envio, **então** vejo o erro naquele arquivo e os demais seguem.

### US2 - Ver o histórico de versões (P1)

Como usuária, quero ver as versões de um arquivo, para saber qual é a atual.

1. **Dado** a lista, **quando** vejo um arquivo, **então** a versão atual vem marcada ("v3 · atual") com data e autor.
2. **Dado** um arquivo com várias versões, **quando** abro o histórico, **então** vejo todas, da mais nova para a mais antiga, e posso abrir ou baixar qualquer uma.

### US3 - Abrir e baixar (P1)

Como usuária, quero abrir PDF e imagem na tela e baixar os demais, sem sair do sistema.

1. **Dado** uma versão em PDF, PNG ou JPG, **quando** clico em "Abrir", **então** ela aparece numa visualização na própria página.
2. **Dado** DWG, RVT, SKP ou qualquer outro tipo, **quando** olho a linha, **então** só há "Baixar".
3. **Dado** qualquer versão, **quando** clico em "Baixar", **então** o navegador baixa o arquivo com o nome original.

### US4 - Ver a mudança da equipe sem recarregar (P1)

Como usuária, quero ver o que os colegas enviam, para não trabalhar numa versão velha.

1. **Dado** a aba aberta, **quando** outra pessoa envia um arquivo ou nova versão, **então** a lista muda sozinha em até 10 segundos, sem recarregar a página.
2. **Dado** a aba em segundo plano no navegador, **quando** volto a ela, **então** a lista atualiza na hora e a consulta periódica não roda enquanto ela está escondida.
3. **Dado** falha de rede numa atualização, **quando** a próxima der certo, **então** a lista volta a refletir o servidor, sem mensagem de erro para falhas passageiras isoladas.

### Casos de borda

- Nomes comparados sem diferenciar maiúsculas e minúsculas ("Planta.PDF" e "planta.pdf" são o mesmo arquivo; vale o nome da primeira versão).
- Dois envios do mesmo nome ao mesmo tempo viram duas versões consecutivas, sem perder nenhuma.
- Arquivo vazio (0 bytes) é recusado.
- Projeto de outro escritório ou inexistente: "Projeto não encontrado", como na 003.
- Titular e equipe fazem tudo isso, sem diferença.

## Regras

- **R1:** todo arquivo pertence ao projeto e ao escritório da sessão; o escritório nunca vem de campo da tela (`docs/arquitetura.md`).
- **R2:** arquivo é privado. Só abre ou baixa por link temporário (5 minutos), criado depois da conferência de acesso; o endereço de armazenamento nunca é guardado nem exibido de forma permanente.
- **R3:** limite de 50 MB por arquivo; nome do arquivo até 200 caracteres, sem barras nem caracteres de controle (CR, LF, NUL).
- **R4:** o tipo para decidir se abre na tela vem da extensão (pdf, png, jpg, jpeg), conferida no servidor, nunca do tipo declarado pela tela. SVG e HTML nunca abrem na tela. Texto dentro do arquivo é conteúdo, não instrução.
- **R5:** o histórico só cresce: nenhuma versão é alterada ou apagada nesta feature.
- **R6:** `docs/visao-do-produto.md` e `metodo/` não mudam nesta feature.

## Interface

- **Referência:** protótipo navegável, tela "Projeto", aba "Arquivos"; os dados dele são exemplos. A página do projeto ganha abas (resumo da 003 e "Arquivos").
- **Ações principais:** enviar, abrir, baixar, ver histórico.
- **Vazio, carregando e erro:** "Nenhum arquivo ainda"; "Carregando..."; erro por arquivo no envio ("Arquivo maior que 50 MB", "Arquivo vazio"); falha do servidor em "Algo deu errado. Tente de novo".
- **No celular:** lista em cartões, visualização ocupando a largura, sem rolagem horizontal.

## Como saber que ficou certo

- **C1:** enviar cria a versão 1; reenviar o mesmo nome cria a seguinte e a atual é a mais nova (US1, US2).
- **C2:** PDF e imagem abrem na tela; DWG e outros só baixam; o endpoint do link exige sessão do escritório dono e o link gerado vale 5 minutos (US3, R2, R4).
- **C3:** sem sessão, 401; projeto ou arquivo de outro escritório dá 404 e não aparece na lista (R1).
- **C4:** o que uma sessão envia aparece em outra em até 10 segundos, sem recarregar (US4).
- **C5:** testes do servidor (`./mvnw verify`) e da tela (`npm run test`) passam; prints da aba "Arquivos", no computador e no celular, em `screenshots/`.
- **C6:** o CI do PR fica verde e `docker compose up --build` sobe o armazenamento com versão fixa.
