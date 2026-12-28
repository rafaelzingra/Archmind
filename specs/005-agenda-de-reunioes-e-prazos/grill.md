# Grill: 005 - Agenda de reuniões e prazos

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** a 003 está entregue (✅ na visão do produto): projetos com `prazo` e `escritorio_id`, e `V3` no Flyway. A área "Agenda" já existe no menu da 002, hoje como "Em breve" (`areas.ts`). Esta feature troca esse "Em breve" pela tela real. A 007 depende desta e não é pré-requisito.
- **Insumos externos:** nenhum. Os dados do protótipo são exemplos; compromissos reais a arquiteta cadastra pelo sistema.

## Perguntas

### Q1 - Qual a visão da agenda e onde a semana começa?

- **A (recomendada):** só a semana, de segunda a domingo, com navegação anterior, próxima e hoje. É o que o resultado esperado pede.
- **B:** semana, dia e mês.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (feature a mais; mês pode vir depois).

### Q2 - Que dados tem um compromisso?

- **A (recomendada):** título, tipo (Reunião ou Visita), dia, hora de início, hora de fim e projeto opcional. Cobre "reuniões, visitas" e a ligação com projeto.
- **B:** A mais local, participantes e observação.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (participantes só fariam sentido com convite, que está fora de escopo).

### Q3 - Como tratar fuso e horário?

- **A (recomendada):** dia e hora do relógio do escritório, guardados sem fuso. Arrastar muda só o dia, então o horário "se mantém" por construção.
- **B:** guardar instante em UTC e converter.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (arrastar sobre mudança de horário de verão poderia deslocar a hora; um escritório só, numa cidade).

### Q4 - Os prazos dos projetos são cópia ou vêm do projeto?

- **A (recomendada):** vêm do projeto na hora da consulta, somente leitura. "Aparecem sozinhos" e nunca ficam desatualizados.
- **B:** gravar um compromisso por projeto.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (duplica dado e exige sincronizar).

### Q5 - Editar e excluir entram, e o prazo pode ser arrastado?

- **A (recomendada):** editar e excluir compromisso entram (a mudança de dia pelo celular exige editar). Prazo de projeto não se arrasta nem se edita aqui; mudar prazo é da página do projeto.
- **B:** só criar e arrastar.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (quem erra um título ficaria sem corrigir). Observação: a 003 não tem editar projeto, então hoje o prazo não muda depois de criado.

### Q6 - Compromissos no mesmo horário?

- **A (recomendada):** permitidos, sem aviso de conflito.
- **B:** bloquear ou avisar.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (o escritório pode ter visitas em paralelo; aviso fica para depois se pedirem).

### Q7 - Quem acessa?

- **A (recomendada):** titular e equipe, como no mapa de áreas da 002.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: só titular (contradiz a tabela de papéis).

## Riscos

- **K1:** arrastar com mouse não funciona no celular nem no teclado. Tratado: nesses casos a mudança é pelo campo de data ao abrir (decisão da visão do produto).
- **K2:** erro ao soltar o compromisso deixaria a tela mentindo. Tratado: a tela só confirma o novo dia depois da resposta do servidor, ou volta ao dia de origem.
