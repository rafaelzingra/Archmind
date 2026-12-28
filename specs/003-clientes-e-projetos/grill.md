# Grill: 003 - Clientes e projetos

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** a 002 está entregue (✅ na visão do produto): sessão, papéis, menu com a área "Projetos" ("Em breve") e `V2` no Flyway. Esta feature troca o "Em breve" de Projetos pela tela real e usa o escritório da sessão.
- **Insumos externos:** nenhum. Os dados do protótipo são exemplos; clientes e projetos reais a arquiteta cadastra pelo sistema.

## Perguntas

### Q1 - O cliente é registro próprio ou parte do projeto?

- **A (recomendada):** registro próprio (nome, e-mail, telefone), criado no formulário do projeto ou escolhido entre os existentes. Evita redigitar quando o mesmo cliente tem outro projeto.
- **B:** dados do cliente digitados dentro de cada projeto.
- **C:** tela própria de clientes.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (duplica dados), C (feature a mais; a visão pede só cadastrar junto).

### Q2 - Quais campos o projeto tem e quais são obrigatórios?

- **A (recomendada):** nome, cliente, prazo (data) e área (m²) obrigatórios; etapa é Briefing ao criar. São exatamente os dados que o resultado esperado manda mostrar.
- **B:** só nome e cliente obrigatórios.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (a lista teria buracos).

### Q3 - Como a etapa muda?

- **A (recomendada):** só avança, uma por vez, com proteção contra dois cliques ou duas pessoas ao mesmo tempo. Voltar etapa não entra.
- **B:** escolher qualquer etapa num seletor.
- **C:** avançar e voltar.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B, C (o pedido é "avança a etapa"; voltar vira feature se ela errar um clique com frequência).

### Q4 - Editar e excluir entram?

- **A (recomendada):** não. A visão pede cadastrar, listar, abrir e avançar. Corrigir um dado errado fica para feature própria.
- **B:** editar projeto e cliente agora.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (maior risco de a arquiteta cadastrar com erro e ficar sem corrigir; é a primeira candidata a feature seguinte).

### Q5 - Quem acessa?

- **A (recomendada):** titular e equipe, como no mapa de áreas da 002 (Projetos é dos dois).
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: só titular (contradiz a tabela de papéis da visão).

### Q6 - Ordem e organização da lista?

- **A (recomendada):** prazo mais próximo primeiro, sem busca nem filtro; prazo vencido destacado.
- **B:** mais recentes primeiro, com busca.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (busca só vale com muitos projetos).

## Riscos

- **K1:** `areas.ts` e a rota `/projetos` hoje mostram "Em breve". Tratado: a T003 troca só a tela dessa rota e mantém o mapa de papéis.
- **K2:** a "Obra" como última etapa e as etapas em si são suposição da visão. Tratado: ficam numa lista única no servidor e na tela; mudar é uma alteração pequena.
