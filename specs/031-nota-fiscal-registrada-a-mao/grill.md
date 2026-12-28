# Grill: 031 - Nota fiscal registrada à mão

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 004 (armazenamento privado de arquivos e link temporário) e 029 (Financeiro com a linha da conta, baixa e janela comum da 024), entregues. Nada pendente.
- **Insumos externos:** nenhum. Sem integração com prefeitura ou portal; o link do portal nacional é só texto clicável.

## Perguntas

### Q1 - Quais dados da nota são guardados?

- **A (recomendada):** número (obrigatório), PDF (opcional) e a data do registro.
- **B:** também data de emissão, valor e imposto.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (o roadmap pede número e PDF; imposto está fora de escopo e o valor já é o da conta).

### Q2 - Onde fica o PDF?

- **A (recomendada):** no armazenamento privado da 004, fora da lista de arquivos do projeto, com link temporário.
- **B:** como um arquivo do projeto.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (a conta pode não ter projeto, e a nota não deve poluir a pasta que o cliente e a obra veem).

### Q3 - Desfazer um registro errado?

- **A (recomendada):** "Desfazer registro" com confirmação, que remove número e PDF da conta; para corrigir, desfaz e registra de novo.
- **B:** editar o número e trocar o PDF.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (o roadmap só pede desfazer; edição é outra tela).

### Q4 - Conta com nota e as ações "Desfazer baixa" e "Excluir"?

- **A (recomendada):** somem da linha e o servidor recusa com 409; é preciso desfazer o registro antes.
- **B:** só a baixa fica travada; excluir apaga a nota junto.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (apagaria um registro fiscal sem aviso).

### Q5 - O protótipo marca a nota ao clicar "Emitir nota". Como fica?

- **A (recomendada):** o botão da janela passa a "Registrar nota", exige o número e o aviso deixa claro que a emissão é fora.
- **B:** manter "Emitir nota" e marcar na hora.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (ela acharia que a nota saiu; contraria o roadmap).

### Q6 - O PDF de um registro desfeito fica guardado?

- **A (recomendada):** é apagado do armazenamento (novo `apagar(chave)`), também se o registro falhar depois do envio.
- **B:** só fica sem acesso.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (deixa documento fiscal esquecido no S3).

## Riscos

- **K1:** o número da migration depende da `develop` e das `feat/*` abertas (hoje a 032 usa V15).
- **K2:** `financeiro.spec.ts` mocka `GET /api/contas`; o campo novo precisa entrar nos mocks existentes.
- **K3:** o PDF e o registro no banco não são atômicos. Por isso `Armazenamento` ganha `apagar(chave)`, chamado ao desfazer o registro e quando o insert falha (Q6).
- **K4:** registrar nota e desfazer a baixa podem correr juntos; a linha da conta é travada nas duas rotas (Solutions).
