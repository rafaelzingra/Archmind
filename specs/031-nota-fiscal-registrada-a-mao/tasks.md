# Tasks: 031 - Nota fiscal registrada à mão

Feitas na `feat/031-nota-fiscal-registrada-a-mao`, criada a partir da `spec/031-nota-fiscal-registrada-a-mao` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`). Um commit por task com o ID. As regras ficam na spec e o desenho no [Solutions](solutions.md).

- [x] T001 [US2, US3] **Nota no servidor**: migration, `apagar(chave)` no armazenamento (interface, S3 e falso), trava da linha da conta nas rotas, `POST`, `DELETE` e `GET .../nota/pdf/link`, campo `nota` na conta e recusa 409 em desfazer baixa e excluir; `NotaFiscalTest` cobre registro com e sem PDF, validações, 409 (a pagar, não baixada, já com nota, conta com nota), desfazer com PDF apagado, falha do insert apagando o PDF, registrar x desfazer baixa concorrentes, link, 404 para outro escritório e 403 para a equipe; `./mvnw verify` passa
- [x] T002 [US1, US2] **Regras puras**: `dadosNota.ts` com texto do serviço, validação do número e do arquivo e regra de quando mostrar o botão; testes de unidade passam
- [x] T003 [US1, US2, US3] **Tela**: linha com "Emitir nota fiscal" e "Nota emitida", `JanelaNota.tsx` com dados e "Copiar", aviso de emissão fora, registro com número e PDF, avisos "Nota registrada", "Registro da nota desfeito" e "Copiado", ver nota, "Abrir PDF" e "Desfazer registro" com confirmação, sem "Desfazer baixa" e "Excluir" com nota; `npx tsc -b` verde; testes de C1 a C5 passam
- [ ] T004 [US4] **Celular**: janelas e botões ao alcance do polegar; teste de C6 no celular passa
- [ ] T005 [US1 a US4] **CI verde e validação ponta a ponta**: `npx tsc -b`, `npm run test` e `./mvnw verify` verdes; `docker compose up --build` conferido no computador e no celular; prints comparados com o protótipo; PR para a `develop` com o check "CI results" verde

## Ordem

T001 a T005, em sequência.
