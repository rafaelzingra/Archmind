# Plan: 032 - Instagram com números informados à mão

- **Ordem:** migration e leitura/semana no servidor; depois publicações, roteiros e a tarefa de gravação; as regras puras; a tela de leitura; os formulários; por fim o celular e a validação.
- **Integração:** a tarefa usa a tabela da 006; a janela e o "Salvo" vêm da 024; a rota e o acesso só do titular já existem. Contratos no [Solutions](solutions.md).
- **Riscos técnicos:** semana e "próxima sexta" calculadas com `Hoje.de(clock)`, fuso de São Paulo (Grill K1); criação da tarefa sem duplicar (trava da linha); número da migration conferido contra a `develop` e as `feat/*` abertas (K3).
- **Validação:** `npx tsc -b`, `npm run test` e `./mvnw verify`; `docker compose up --build` e conferir a tela vazia, informar semana, publicação e roteiro, criar a tarefa e vê-la em Tarefas, apagar, e o celular.
