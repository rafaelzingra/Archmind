# Spec: 026 - Agenda igual ao protótipo

**Branch:** `spec/026-agenda-igual-ao-prototipo` · **Data:** 2026-12-28 · **Origem:** Feature 026 da visão do produto

## Contexto e limites

A Agenda (005) mostra sete dias, prazos e orçamentos com rótulos próprios e abre o compromisso numa página de edição. O objetivo é deixar a semana, os prazos e a abertura do compromisso como no protótipo aprovado.

**Fora de escopo:** sincronizar com o Google Agenda; criar compromisso (é o "Novo" da 024); novo tipo no servidor.

**Decisões:** as do roadmap (sábado, domingo e horas fora do intervalo só aparecem quando há algo neles; tipos "Reunião" e "Obra"; troca de semana discreta ao lado do título) e as do [Grill](grill.md).

## Histórias

### US1 - Semana e prazos (P1)

Como arquiteta, quero ver a semana como no protótipo, para achar o que importa em uma olhada.

1. **Dado** uma semana, **quando** abre a Agenda, **então** o título é "11 a 15 de janeiro" (mês nos dois lados quando a semana cruza o mês, ano quando cruza o ano) e há uma coluna de segunda a sexta.
2. **Dado** compromisso ou prazo no sábado ou domingo, **então** a coluna desse dia aparece; sem nada nele, não aparece.
3. **Dado** o dia de hoje na semana, **então** a coluna dele fica destacada e o nome termina com "(hoje)".
4. **Dado** prazos de projeto e orçamentos a enviar do dia, **então** aparecem no topo da coluna, como "Prazo ..." (R2).
5. **Dado** a grade, **então** vai das 8 às 17 horas; compromisso fora disso estende a grade só o necessário.
6. **Dado** um compromisso, **então** o bloco mostra título e "09:00 às 10:00 · Reunião" (ou "Obra").
7. **Dado** a troca de semana, **então** "Anterior", "Hoje" e "Próxima" ficam discretos ao lado do título e seguem funcionando.
8. **Dado** "Novo compromisso" no alto da Agenda, **quando** clica, **então** abre o "Novo" já em Compromisso, como no protótipo.

### US2 - Abrir o compromisso (P1)

Como arquiteta, quero abrir o compromisso numa janela, para ver e ajustar sem sair da semana.

1. **Dado** um compromisso, **quando** clica nele, **então** abre uma janela com título, data e horário, tipo e local, "Mudar para outro dia" e, se houver projeto, "Abrir <projeto>".
2. **Dado** a janela, **quando** escolhe outro dia, **então** o compromisso muda de dia, a janela fecha e aparece o recado (`Recado`) "<título> agora é <dia da semana em minúscula>".
3. **Dado** a janela, **então** há também "Editar compromisso", que leva à página de edição da 005 (R3).
4. **Dado** a janela, **então** fecha como as da 024 (Esc, clique fora, "Fechar", foco devolvido).

### US3 - Arrastar para outro dia (P1)

1. **Dado** o computador, **quando** arrasta um compromisso sobre uma coluna, **então** a coluna de destino fica destacada.
2. **Dado** que soltou em outro dia, **então** o compromisso muda de dia e aparece o mesmo aviso da US2.2; soltar no mesmo dia não faz nada.

### US4 - Celular (P2)

1. **Dado** o celular, **então** a semana é uma lista por dia (mesmos dias da US1.2), cada um com prazos e compromissos (hora, título e "Tipo, local"), e "Dia livre" quando não há nada.
2. **Dado** o celular, **quando** toca num compromisso, **então** abre a mesma janela da US2. Não há arrastar.

### Casos de borda

- Falha ao carregar: mensagem geral, como hoje. Semana sem nada: cinco colunas e "Nada marcado nesta semana".
- Falha ao mudar o dia (janela ou arrastar): mensagem geral, o compromisso fica onde estava. Compromisso apagado em outra aba: "Compromisso não encontrado" e a semana recarrega.
- Compromissos que se cruzam dividem a largura da coluna, como hoje.

## Regras

- **R1:** os tipos aparecem como "Reunião" e "Obra" em toda a interface (Agenda, janela, página de edição, "Novo", projeto). O valor guardado e a API continuam `REUNIAO` e `VISITA`.
- **R2:** prazo de projeto aparece como "Prazo <etapa>, <projeto>" e leva ao projeto; orçamento a enviar como "Prazo Orçamento de <solicitante>" e leva à cotação.
- **R3:** a edição completa, a exclusão e o aviso de conflito seguem na página da 005; a janela só acrescenta o atalho.
- **R4:** mudar o dia mantém horário, tipo, local e projeto (regra da 005).

## Interface

- **Referência:** protótipo, `agenda.png` e `celular-agenda.png` (em `docs/prototipo/`).
- **Ações principais:** abrir compromisso, mudar de dia, arrastar, abrir projeto, trocar de semana.
- **Vazio, carregando e erro:** como nos casos de borda.
- **No celular:** US4.

## Como saber que ficou certo

- **C1:** título no formato da US1.1, inclusive semana que cruza mês e ano.
- **C2:** sem nada no fim de semana há cinco colunas; com compromisso ou prazo no sábado ou domingo, a coluna aparece; hoje fica destacado.
- **C3:** prazos e orçamentos no topo com o texto da R2; grade das 8 às 17, estendida por compromisso fora do intervalo.
- **C4:** o bloco mostra horário e tipo; "Visita" não aparece mais em lugar nenhum (inclusive na mensagem de validação do servidor), só "Obra".
- **C5:** clicar abre a janela com os dados da US2.1 e o botão do projeto só quando há projeto; "Mudar para outro dia" chama a API, fecha e mostra a mensagem.
- **C6:** arrastar destaca a coluna de destino e, ao soltar, move e mostra a mensagem; falha mostra erro e não move.
- **C7:** no celular há lista por dia, "Dia livre" nos vazios e a janela abre ao tocar.
- **C8:** Esc, clique fora e "Fechar" fecham a janela e o foco volta ao compromisso.
