# Grill: 018 - Instagram: conta e estatísticas

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 019 e 032 constam como concluídas em `docs/visao-do-produto.md`. A 032 deixou `fonte` (`MANUAL`/`API`) em semana, publicação, roteiro e cena; a 019 lê semanas e publicações com a `fonte`, então a ponte (`PonteController`) lê `instagram_semana` direto, então a 018 a ajusta para a mesma leitura combinada do `GET` (R1 da spec).
- **Insumos externos:** conta do Instagram profissional, Página do Facebook ligada a ela e cadastro do aplicativo na Meta são do dono, e só são necessários para o teste real. Para construir e testar, a Meta é simulada (cliente trocável nos testes). Não bloqueia a feature; a entrega diz que falta o teste real (C8 da spec). Este PM não tinha acesso à internet para conferir a documentação da Meta: a Q1 e os nomes das métricas da Q8 precisam ser conferidos na hora de codar e no teste real.

## Perguntas

### Q1 - O retorno do login pode ser um endereço local sem HTTPS? (roadmap)

Pelo que se sabe da Meta, em aplicativo em modo de desenvolvimento o Facebook Login aceita `http://localhost` como "URI de redirecionamento OAuth válido" (HTTPS só é exigido em modo ativo). O login com o Instagram direto (sem Página) costuma exigir HTTPS, por isso fica fora.

- **A (recomendada):** Facebook Login em modo de desenvolvimento, com retorno em `http://localhost:<porta>/api/instagram/conexao/retorno`, e a mesma janela aceita um token colado como alternativa. Se a conferência da documentação ou o teste real mostrar que o retorno local não funciona, o token colado já cobre: a janela deixa só "Prefiro colar um token". Durante a T002 o Dev confere a Q1 e os nomes das métricas da Q8 na documentação da Meta e registra o resultado no `review-notes.md`.
- **B:** só o token colado.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (pior para a titular, que teria de gerar o token no painel a cada 60 dias).

### Q2 - Qual conta o Instagram precisa ser?

- **A (recomendada):** profissional (comercial ou criador), ligada a uma Página do Facebook, como exige a API de insights da Meta. Conta pessoal: a janela explica que precisa mudar o tipo no Instagram.
- **B:** tentar conta pessoal. Não oferece números.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (inviável).

### Q3 - Como conviver com os números digitados?

- **A (recomendada):** por número, vale o da Meta quando existe e, senão, o digitado; os dois ficam guardados (sem sobrescrever). A janela de semana avisa isso.
- **B:** o último a ser gravado vence.
- **C:** a Meta apaga o digitado.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (o valor na tela dependeria de quem gravou por último, difícil de explicar), C (o roadmap proíbe apagar).

### Q4 - Desconectado, o histórico da Meta continua na tela?

- **A (recomendada):** sim. O roadmap diz "mantém o histórico".
- **B:** some da tela e fica guardado.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (a tela perderia números sem a titular pedir).

### Q5 - Mais de uma conta profissional no login?

- **A (recomendada):** a janela lista e ela escolhe uma.
- **B:** pegar a primeira.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (risco de ligar a conta errada e mostrar números de outra).

### Q6 - Frequência da atualização automática

- **A (recomendada):** a cada 6 horas e ao ligar o Archmind se passou disso; manual com intervalo mínimo de 60 segundos.
- **B:** a cada hora.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (mais chamadas à Meta sem ganho: os números mudam devagar).

### Q7 - Onde guardar a chave que cifra o token?

- **A (recomendada):** variável própria `INSTAGRAM_TOKEN_CHAVE` no `.env` , AES-GCM, sem valor padrão no repositório (chave fixa pública anularia a cifra); o guia ensina a gerar. Sem a chave, a conexão não é oferecida e a janela diz o que falta.
- **B:** derivar do `JWT_SECRET`. Trocar o segredo da sessão invalidaria os tokens.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q8 - Quais números a Meta fornece?

- **A (recomendada):** por semana, visualizações, interações totais e visitas ao perfil (insights da conta, uma consulta por semana mostrada), seguidores pelo campo da conta (retrato do momento, sem histórico), e as publicações recentes com as visualizações de cada uma. Os nomes exatos das métricas mudam entre versões da API (`impressions` foi aposentada em favor de `views`): o Dev confere na documentação e fixa a versão em um só lugar.
- **B:** só seguidores e publicações.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (a tela ficaria sem as barras).

### Q9 - O que fazer quando a Meta recusa uma métrica?

- **A (recomendada):** aquela semana ou métrica fica sem número e a atualização segue; só erro de autorização marca "vencida".
- **B:** falhar a atualização inteira.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q10 - Qual `fonte` tem uma semana com campos de origens diferentes?

- **A (recomendada):** `fonte` em texto por semana (`API` se ao menos um campo veio da Meta, senão `MANUAL`), mais `fontes` por campo ao lado. Mantém a forma que a ponte da 019 já espera.
- **B:** só `fontes` por campo, mudando a forma da ponte.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B (quebraria o consumo da 019).

## Riscos

- **K1:** a Meta mudar nome de métrica ou versão. Mitigação: nomes e versão num só arquivo; teste real é do dono (C8).
- **K2:** o retorno do login vem de outro site, e o servidor local recusa chamada cruzada (`AcessoSemLogin`) e o cookie é `SameSite=Strict`. Mitigação: a rota de retorno é pública e se apoia em `state` aleatório de uso único, não em sessão ([Solutions](solutions.md)).
- **K3:** atualização automática sobreposta ou repetida. Mitigação: trava no banco por escritório.
