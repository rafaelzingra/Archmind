# Spec: 031 - Nota fiscal registrada à mão

**Branch:** `spec/031-nota-fiscal-registrada-a-mao` · **Data:** 2026-12-28 · **Origem:** Feature 031 da visão do produto

## Contexto e limites

Depois de receber uma parcela, a arquiteta não vê se a nota dela já saiu. O objetivo é ela emitir a nota fora do Archmind (prefeitura ou portal nacional) e registrar aqui o número e, se quiser, o PDF.

**Fora de escopo:** emitir pelo sistema (017); calcular imposto; cancelar nota no órgão; XML; editar uma nota registrada (desfaz e registra de novo).

**Decisões:** as do roadmap e do [Grill](grill.md). Só o titular acessa (como o Financeiro).

## Histórias

### US1 - Emitir nota fiscal de uma conta recebida (P1)

Como arquiteta, quero ter à mão os dados da nota, para emitir no site sem redigitar.

1. **Dado** conta a receber já baixada e sem nota, **então** a linha mostra o botão "Emitir nota fiscal" (R1).
2. **Dado** o clique, **então** abre a janela (024) "Emitir nota fiscal" com Cliente, Serviço ("Projeto de arquitetura, <projeto e parcela; sem projeto, a descrição da conta>") e Valor, cada um com botão "Copiar" (confirma com o aviso "Copiado").
3. **Dado** a janela, **então** ela diz com clareza, no alto: "O Archmind não emite a nota. Emita no site da prefeitura ou no portal nacional e volte aqui para registrar o número." com o link "Portal nacional" para `https://www.nfse.gov.br` (abre em outra aba).
4. **Dado** conta a pagar, ou a receber ainda não baixada, **então** não há botão de nota.

### US2 - Registrar o número e o PDF (P1)

1. **Dado** a janela, **quando** ela informa o número da nota (obrigatório) e, se quiser, anexa o PDF, e clica "Registrar nota", **então** mostra o aviso "Nota registrada", fecha e a linha passa a mostrar "Nota emitida" (R2).
2. **Dado** número vazio, grande demais, ou arquivo que não é PDF ou passa do limite, **então** erro no campo e nada é gravado (R2).
3. **Dado** a janela sem registrar, **quando** fecha, **então** nada muda: "Emitir nota fiscal" continua na linha.

### US3 - Ver e desfazer a nota registrada (P1)

1. **Dado** conta com nota, **então** "Nota emitida" é um botão que abre a janela "Nota fiscal" com Cliente, Serviço, Valor, número, a data do registro e, havendo PDF, o botão "Abrir PDF" (link temporário, em outra aba).
2. **Dado** a janela da nota, **quando** clica "Desfazer registro" e confirma, **então** o registro e o PDF saem, aparece o aviso "Registro da nota desfeito" e a linha volta a "Emitir nota fiscal" (R3).
3. **Dado** conta com nota registrada, **então** "Desfazer baixa" e "Excluir" não aparecem; ela desfaz o registro antes (R4).

### US4 - Celular (P2)

1. **Dado** o celular, **então** as janelas cabem na tela e os botões "Copiar", "Registrar nota" e "Abrir PDF" ficam ao alcance do polegar.

### Casos de borda

- Falha ao carregar ou salvar: mensagem geral e a janela continua aberta.
- Conta sumiu (404) ou já tem nota (409): "A conta mudou. Atualizamos a lista." e a lista recarrega.
- Equipe não vê o Financeiro (024); chamada direta responde 403.

## Regras

- **R1:** só conta `RECEBER` com baixa pode ter nota. O servidor recusa o resto (409).
- **R2:** número com 1 a 30 caracteres após `trim`; uma nota por conta; PDF opcional, só `.pdf` conferido no servidor, até o limite de arquivos do projeto (004).
- **R3:** desfazer o registro remove número e PDF da conta e apaga o PDF do armazenamento; a conta continua baixada.
- **R4:** conta com nota não tem a baixa desfeita nem é excluída; o servidor recusa (409).
- **R5:** o PDF é privado e abre só por link temporário depois da conferência de acesso.

## Interface

- **Referência:** protótipo, tela "Financeiro", botão "Emitir nota fiscal" e janela da nota, em `docs/prototipo/fonte/` (`telas.html`, `comportamento.js`). Diferenças conscientes: o botão "Emitir nota" do protótipo (simulação) vira "Registrar nota", com número e PDF, pois a emissão é fora; a frase "só muda com cancelamento" não entra (cancelar no órgão é fora de escopo); o aviso "Nota fiscal emitida (simulação)" vira "Nota registrada" (aqui não há emissão); "Desfazer registro" ganha o aviso "Registro da nota desfeito" e "Copiado" é novo, pois o protótipo não tem essas ações.
- **Ações principais:** emitir nota fiscal (abrir janela), copiar, registrar nota, abrir nota emitida, abrir PDF, desfazer registro.
- **Vazio, carregando e erro:** como nos casos de borda.
- **No celular:** US4.

## Como saber que ficou certo

- **C1:** só conta a receber baixada, sem nota, mostra "Emitir nota fiscal"; a janela traz cliente, serviço e valor com "Copiar" e o aviso de que a emissão é fora.
- **C2:** registrar com número grava, mostra "Nota registrada" e a linha passa a "Nota emitida" também após recarregar; com PDF, "Abrir PDF" funciona.
- **C3:** validações (número vazio ou longo, arquivo não PDF ou grande) com erro no campo.
- **C4:** desfazer registro volta ao botão com o aviso "Registro da nota desfeito" e o PDF é apagado do armazenamento; com nota, não há "Desfazer baixa" nem "Excluir" e o servidor recusa com 409.
- **C5:** só o titular acessa; 404 para conta de outro escritório.
- **C6:** disposição e textos como o protótipo, no computador e no celular.
