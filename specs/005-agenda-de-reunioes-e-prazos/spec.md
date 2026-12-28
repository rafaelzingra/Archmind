# Spec: 005 - Agenda de reuniões e prazos

**Branch:** `spec/005-agenda-de-reunioes-e-prazos` · **Data:** 2026-12-28 · **Origem:** Feature 005 da visão do produto

## Contexto e limites

Reuniões, visitas e prazos ficam em lugares diferentes. Esta feature cria a tela "Agenda": a semana do escritório com compromissos (reunião ou visita) e os prazos dos projetos, que aparecem sozinhos. Quem usa: titular e equipe (Agenda é área dos dois papéis, feature 002).

**Fora de escopo:** sincronizar com o Google Agenda; convite por e-mail; compromissos que se repetem; compromisso de vários dias; lembretes e avisos (007); visão de mês ou de dia; tarefas (006).

**Decisões:** arrastar o compromisso de um dia para outro, mantendo o horário (pedido da arquiteta ao ver o protótipo). Quem não arrasta (celular ou teclado) muda o dia ao abrir o compromisso. Do Grill: a semana vai de segunda a domingo; o horário é o do relógio do escritório, sem fuso; o prazo do projeto vem do projeto (003) e só se altera lá, nunca pela agenda.

## Histórias

### US1 - Ver a semana (P1)

Como arquiteta, quero ver a semana do escritório, para saber o que tenho em cada dia.

1. **Dado** que abro "Agenda", **quando** a tela carrega, **então** vejo a semana atual (segunda a domingo), com o dia de hoje destacado e cada dia listando seus compromissos por horário e, antes deles, os prazos de projetos que vencem naquele dia.
2. **Dado** a semana, **quando** clico em "Anterior", "Próxima" ou "Hoje", **então** a tela mostra a semana correspondente.
3. **Dado** uma semana sem nada, **quando** a vejo, **então** os dias aparecem vazios com "Nada marcado" na semana e o botão "Novo compromisso".
4. **Dado** um prazo de projeto, **quando** o vejo, **então** ele se distingue do compromisso (rótulo "Prazo" e nome do projeto) e, ao clicar, abre a página do projeto.

### US2 - Criar compromisso ligado a projeto (P1)

Como arquiteta, quero criar um compromisso e ligá-lo a um projeto, para achar depois o que combinei.

1. **Dado** a Agenda, **quando** clico em "Novo compromisso" e informo título, tipo (Reunião ou Visita), dia, hora de início e hora de fim, **então** o compromisso aparece no dia certo da semana.
2. **Dado** o formulário, **quando** escolho um projeto (opcional), **então** o compromisso mostra o nome do projeto e fica ligado a ele; sem escolher, fica sem projeto.
3. **Dado** título vazio, dia ou horários ausentes, ou fim não posterior ao início, **quando** envio, **então** vejo o erro ao lado do campo e nada é salvo.
4. **Dado** um compromisso em outra semana, **quando** o crio, **então** ele é salvo e aparece ao navegar até aquela semana.

### US3 - Mudar o dia arrastando (P1)

Como arquiteta, quero arrastar um compromisso para outro dia, para remarcar rápido.

1. **Dado** um compromisso num dia, **quando** o arrasto para outro dia da semana visível, **então** ele passa para o novo dia, com o mesmo horário de início e de fim.
2. **Dado** que o servidor falhe ao gravar, **quando** solto o compromisso, **então** ele volta ao dia de origem e vejo "Algo deu errado. Tente de novo".
3. **Dado** que não posso arrastar (celular ou teclado), **quando** abro o compromisso, **então** posso mudar o dia num campo de data e salvar; o horário se mantém.

### US4 - Abrir, editar e excluir compromisso (P2)

Como usuária, quero corrigir ou apagar um compromisso, para manter a agenda certa.

1. **Dado** um compromisso, **quando** clico nele, **então** vejo todos os campos e posso editá-los e salvar, com as mesmas validações da criação.
2. **Dado** o compromisso aberto, **quando** clico em "Excluir" e confirmo, **então** ele some da agenda.
3. **Dado** um compromisso de outro escritório ou inexistente, **quando** abro o endereço dele, **então** vejo "Compromisso não encontrado".

### Casos de borda

- Compromissos no mesmo horário são permitidos e aparecem lado a lado na lista do dia.
- Compromisso no passado é aceito.
- Projeto de prazo em Obra também aparece como prazo, igual aos demais.
- Prazos e compromissos de outro escritório nunca aparecem.
- Equipe e titular fazem tudo isso, sem diferença.

## Regras

- **R1:** todo compromisso pertence ao escritório da sessão; o escritório nunca vem de campo da tela, e o projeto ligado tem de ser do mesmo escritório (`docs/arquitetura.md`).
- **R2:** compromisso tem um só dia; hora de fim maior que a de início; título até 120 caracteres; tipo é Reunião ou Visita.
- **R3:** mudar o dia (arrastando ou no campo) nunca altera as horas.
- **R4:** prazos não são gravados na agenda: vêm sempre do projeto, então mudam sozinhos se o prazo do projeto mudar.
- **R5:** `docs/visao-do-produto.md` e `metodo/` não mudam nesta feature.

## Interface

- **Referência:** protótipo navegável, tela "Agenda"; os dados dele são exemplos.
- **Ações principais:** navegar entre semanas, novo compromisso, arrastar para outro dia, abrir compromisso, abrir projeto pelo prazo.
- **Vazio, carregando e erro:** "Nada marcado"; "Carregando..."; erro de campo ao lado do campo; falha do servidor em "Algo deu errado. Tente de novo".
- **No celular:** dias empilhados em lista (sem arrastar), formulário em coluna, sem rolagem horizontal.

## Como saber que ficou certo

- **C1:** criar, ver na semana certa, editar e excluir compromisso, com ou sem projeto (US1, US2, US4).
- **C2:** mudar o dia mantém início e fim, arrastando ou pelo campo de data; falha do servidor devolve o compromisso ao dia de origem (US3).
- **C3:** os prazos dos projetos aparecem no dia certo sem cadastro e abrem o projeto (US1).
- **C4:** sem sessão, 401; compromisso de outro escritório retorna 404, projeto de outro escritório é recusado como campo inválido, e nada alheio aparece na semana (R1).
- **C5:** testes do servidor (`./mvnw verify`) e da tela (`npm run test`) passam; prints da Agenda e do compromisso aberto, no computador e no celular, em `screenshots/` (US1, US3).
- **C6:** o CI do PR fica verde.
