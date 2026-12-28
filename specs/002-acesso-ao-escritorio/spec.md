# Spec: 002 - Acesso ao escritório

**Branch:** `spec/002-acesso-ao-escritorio` · **Data:** 2026-12-28 · **Origem:** Feature 002 da visão do produto

## Contexto e limites

Os dados do escritório são privados e nem toda a equipe pode ver o financeiro. Hoje o sistema não tem login: a base (001) só mostra o estado do servidor. Esta feature cria a conta do escritório, a entrada com e-mail e senha, o convite de quem trabalha com a arquiteta e a navegação com as áreas que cada papel pode abrir. Quem usa: a arquiteta (titular) e a equipe.

**Fora de escopo:** acesso do cliente; permissões por projeto; vários escritórios na mesma conta; as áreas em si (projetos, agenda, financeiro etc.), que aparecem no menu como "Em breve"; envio de e-mail; recuperar senha; trocar o papel ou desativar um membro depois de aceito o convite.

**Decisões:** dois papéis, titular e equipe (visão do produto). Do Grill: a conta nasce por um cadastro inicial que só funciona enquanto não existe escritório; depois só se entra por convite. O convite gera um link que o titular copia e envia como quiser. Sessão conforme `docs/arquitetura.md`.

## Histórias

### US1 - Criar a conta do escritório (P1)

Como arquiteta, quero criar a conta do meu escritório, para ser a titular.

1. **Dado** que ainda não existe escritório, **quando** abro o sistema, **então** vejo o cadastro (nome do escritório, meu nome, e-mail e senha) e, ao enviar, entro como titular.
2. **Dado** que o escritório já existe, **quando** tento criar outra conta, **então** o cadastro não está disponível e recebo erro.

### US2 - Entrar e sair (P1)

Como pessoa da equipe, quero entrar com e-mail e senha e sair, para acessar só o que é meu.

1. **Dado** uma conta, **quando** informo e-mail e senha corretos, **então** entro e vejo o menu do meu papel.
2. **Dado** e-mail ou senha errados, **quando** tento entrar, **então** vejo "E-mail ou senha incorretos", sem dizer qual dos dois.
3. **Dado** 5 erros seguidos na mesma conta, **quando** tento de novo, **então** a entrada fica bloqueada por 15 minutos, com a mesma resposta para e-mail com ou sem conta, e a mensagem "Muitas tentativas. Tente de novo em alguns minutos".
4. **Dado** que estou dentro, **quando** clico em "Sair", **então** a sessão acaba e volto para a entrada.
5. **Dado** que não entrei, **quando** abro qualquer endereço do sistema, **então** vou para a entrada.

### US3 - Convidar alguém da equipe (P1)

Como titular, quero convidar uma pessoa e definir o papel dela, para que só quem eu chamei entre.

1. **Dado** que sou titular, **quando** informo e-mail e papel (titular ou equipe) na tela "Equipe", **então** vejo um link de convite para copiar, válido por 7 dias e de uso único.
2. **Dado** um link válido, **quando** a pessoa o abre e informa nome e senha, **então** a conta é criada com o papel e o e-mail do convite, e ela entra.
3. **Dado** um link vencido, já usado ou revogado, **quando** abro, **então** vejo "Convite inválido ou vencido".
4. **Dado** que sou titular, **quando** vejo a tela "Equipe", **então** vejo membros e convites pendentes e posso revogar um convite.
5. **Dado** um e-mail que já tem conta, **quando** o titular o convida, **então** recebe "Esse e-mail já tem acesso".
6. **Dado** que sou da equipe, **quando** tento abrir a tela "Equipe" ou convidar, **então** não consigo.

### US4 - Navegar só pelas áreas do meu papel (P1)

Como usuária, quero um menu com as áreas que posso abrir, para não ver o que não é meu.

1. **Dado** que sou titular, **quando** entro, **então** o menu mostra Projetos, Agenda, Tarefas, Cotações, Financeiro, Notas fiscais, Instagram e Equipe.
2. **Dado** que sou da equipe, **quando** entro, **então** o menu mostra só Projetos, Agenda e Tarefas.
3. **Dado** que sou da equipe, **quando** digito o endereço de Cotações, Financeiro, Notas fiscais, Instagram ou Equipe, **então** vejo "Você não tem acesso a esta área".
4. **Dado** uma área ainda não construída, **quando** a abro, **então** vejo o título e "Em breve".
5. **Dado** o celular, **quando** abro o sistema, **então** o menu vira uma barra fixa na parte de baixo, e as áreas que não cabem ficam em "Mais".

### Casos de borda

- Convite aceito quando o e-mail já virou conta no meio tempo: o aceite falha com "Convite inválido ou vencido".
- E-mail comparado sem diferenciar maiúsculas.
- Sessão vencida (8 horas): volta para a entrada.
- Usuário cujo papel muda no banco: vale na próxima chamada, sem esperar a sessão vencer.

## Regras

- **R1:** a permissão é conferida no servidor a cada chamada, a partir da sessão. Esconder o menu é só conforto.
- **R2:** o escritório de cada consulta vem da sessão, nunca de um campo enviado pela tela.
- **R3:** senha com no mínimo 10 caracteres, nunca guardada nem devolvida em texto.
- **R4:** o link do convite só aparece uma vez, na criação; o servidor guarda só um resumo dele.
- **R5:** a mensagem de erro de entrada, o bloqueio e a de convite não revelam se um e-mail existe.
- **R6:** `docs/visao-do-produto.md` e `metodo/` não mudam nesta feature.

## Interface

- **Referência:** protótipo navegável (menu lateral e barra do celular). Telas de entrada, cadastro, convite e "Equipe" não existem nele e seguem o mesmo estilo.
- **Ações principais:** entrar, criar conta, sair, convidar, copiar link, revogar convite.
- **Vazio, carregando e erro:** "Verificando..." ao abrir; "Nenhum convite pendente"; erro de campo ao lado do campo; falha do servidor em "Algo deu errado. Tente de novo".
- **No celular:** barra inferior, formulários em coluna, sem rolagem horizontal.

## Como saber que ficou certo

- **C1:** com o banco vazio, criar a conta funciona uma vez e a segunda tentativa retorna erro (US1).
- **C2:** entrada correta, errada e bloqueada após 5 erros funcionam, e `GET` de qualquer rota protegida sem sessão retorna 401 (US2).
- **C3:** convite do titular vira conta com o papel certo; link usado, vencido ou revogado falha; equipe recebe 403 ao convidar (US3).
- **C4:** equipe recebe 403 em qualquer chamada exclusiva do titular, mesmo com a tela adulterada (R1, US4).
- **C5:** testes do servidor (`./mvnw verify`) e da tela (`npm run test`) passam; prints do menu do titular e da equipe, no computador e no celular, em `screenshots/` (US4).
- **C6:** o CI do PR fica verde.
- **C7:** o `README.md` explica o primeiro acesso (criar conta e convidar) em até 3 linhas (US1, US3).
