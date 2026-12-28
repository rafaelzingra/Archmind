# Plan: 028 - Orçamento com valores e Cotações do protótipo

- **Ordem:** migration e servidor primeiro (valores, envio, aceite, editar pedido); o aceite já traz a migration e o modo opcional do projeto (T002); depois a edição de prazo e área e o tratamento de nulo nos consumidores, que atravessam várias telas; depois as regras puras e a tela de Cotações; por fim a janela de editar, o celular e a validação.
- **Integração:** a janela e o "Salvo" vêm da 024; o lembrete usa a tarefa da 006; "Editar dados" do projeto vem da 025. Contratos no [Solutions](solutions.md).
- **Riscos técnicos:** projeto com prazo e área nulos em todos os consumidores (Grill K1); testes de cotação que dependem do aceite com prazo e área (K2); conversão de reais e centavos em um lugar só (K4); número da migration conferido contra a `develop` e as `feat/*` abertas.
- **Validação:** `npx tsc -b`, `npm run test` e `./mvnw verify`; `docker compose up --build` e conferir o caminho novo, valores, enviar, aceitar sem dados, lembrete, editar pedido, projeto sem prazo na lista e no painel, e fora da agenda, e o celular.
