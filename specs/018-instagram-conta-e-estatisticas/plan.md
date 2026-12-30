# Plan: 018 - Instagram: conta e estatísticas

- **Ordem:** (1) migration e leitura combinada (`coalesce`) com a regressão da 032 e da 019, porque muda a chave da semana; (2) cifra, `MetaClient` e conexão (iniciar, retorno, token, escolher, desconectar); (3) sincronização, atualizar agora e agendador; (4) tela e janela; (5) guia `docs/guia-meta.md`.
- **Integração:** os números da Meta entram nas mesmas tabelas da 032 com `fonte = 'API'`; a ponte da 019 já os lê com a `fonte`, sem mudança. Contrato no [Solutions](solutions.md).
- **Riscos técnicos:** a troca do `unique` da semana quebra o upsert da 032 se esquecido (a regressão roda antes de seguir); o retorno do login vem de outro site e depende da rota pública com `state`; a Meta troca nomes de métricas (constantes num só arquivo); tudo é testado com a Meta simulada, e só o teste real do dono (C8) valida a conexão de verdade, inclusive o retorno em `http://localhost`.
- **Validação:** testes de Java, unidade e Playwright passando; percurso no computador com Docker e a Meta simulada: conectar, escolher conta, atualizar, desconectar, token vencido; relatório final diz que a conexão real não foi testada.
