# Spec: 018 - Instagram: conta e estatísticas

**Branch:** `spec/018-instagram-conta-e-estatisticas` · **Data:** 2026-12-30 · **Origem:** Feature 018 da visão do produto

## Contexto e limites

A tela Instagram (032) mostra números digitados semana a semana, e a 019 sugere roteiros a partir deles. Esta feature liga a conta do Instagram do escritório, para os números e as publicações chegarem sozinhos. Sem conectar, tudo segue à mão.

**Fora de escopo:** publicar, agendar ou responder pelo Archmind; anúncios; mais de uma conta por escritório; passar pela revisão da Meta (o aplicativo fica em modo de desenvolvimento, usado só pelo dono e por quem ele cadastrar como testador).

**Decisões:** as do roadmap e as do [Grill](grill.md). Só o titular acessa. Cada escritório liga a própria conta; nada de conta fixa no código ou no `.env`. O cadastro do aplicativo na Meta é um só, do sistema, no `.env`.

## Histórias

### US1 - Conectar a conta (P1)

Como arquiteta, quero ligar meu Instagram, para não digitar mais os números.

1. **Dado** o aplicativo da Meta configurado e a conta desconectada, **então** o cabeçalho da tela mostra "Conectar Instagram".
2. **Quando** clica, **então** abre uma janela (024) com "Entrar com o Facebook" e, abaixo, "Prefiro colar um token". Entrar leva à Meta, ela autoriza e volta para a tela Instagram já conectada, com "Instagram conectado".
3. **Dado** que ela colou um token válido, **então** a conexão fica igual à do login (R6). Se a Meta recusar o retorno local (Grill Q1), a janela deixa só "Prefiro colar um token" e o guia explica como gerar o token.
4. **Dado** que a Meta trouxe mais de uma conta profissional, **então** a janela lista as contas e ela escolhe uma (R7).
5. **Dado** o aplicativo da Meta não configurado, **então** o botão aparece e a janela explica o que falta (aplicativo da Meta e chave de cifra do token) e aponta o guia `docs/guia-meta.md`, sem erro e sem chamar a Meta.
6. **Dado** login recusado, token inválido ou conta sem perfil profissional, **então** a janela diz o motivo em palavras simples e nada é gravado.

### US2 - Ver a conta conectada e os números (P1)

1. **Dado** a conta conectada, **então** o cabeçalho mostra "@conta" e "Atualizado em 30 dez, 14:05" (data e hora de São Paulo), e o subtítulo é "Últimas quatro semanas da conta conectada".
2. **Dado** números vindos da Meta, **então** barras, painel Conta e "O que mais funcionou" usam as regras da 032 (R1 e R2 de lá), sobre os valores da R1 daqui.
3. **Dado** a conta conectada, **então** os números se atualizam sozinhos enquanto o Archmind estiver ligado (R3) e "Atualizar agora" busca na hora, mostrando "Atualizado" ou o erro.
4. **Dado** publicação trazida da Meta, **então** ela aparece em "O que mais funcionou" com a visualização da Meta e sem "Apagar" (voltaria na próxima atualização).
5. **Dado** a Meta fora do ar ou lenta, **então** a tela mantém os números guardados e diz "Não foi possível atualizar agora" com a hora da última atualização boa.

### US3 - Desconectar (P1)

1. **Quando** clica em "Desconectar" e confirma, **então** o token é apagado, o botão volta a "Conectar Instagram" e os números e publicações já guardados continuam na tela.
2. **Dado** a conta desconectada, **então** não há atualização automática, e informar à mão segue valendo.

### US4 - Token vencido (P1)

1. **Dado** o token perto de vencer, **então** o servidor o renova sozinho (R4).
2. **Dado** o token vencido ou revogado na Meta, **então** a tela mostra "Conexão vencida. Conecte de novo", o botão "Conectar Instagram" e os números guardados, sem erro.

### US5 - Convivência com o que foi digitado (P1)

1. **Dado** números digitados antes de conectar, **então** continuam guardados, nunca apagados (R1).
2. **Dado** a conta conectada, **quando** abre "Informar números da semana", **então** a janela avisa "Com a conta conectada, valem os números da Meta; o que você digitar só aparece onde a Meta não trouxe".

### US6 - Celular (P2)

1. **Dado** o celular, **então** o cabeçalho quebra em linhas (título, situação, botões), a janela de conexão cabe na tela e os botões ficam ao alcance do polegar.

### Casos de borda

- Duas atualizações ao mesmo tempo (automática e manual): só uma roda; a outra responde "já está atualizando".
- "Atualizar agora" repetido em menos de 60 segundos: a tela diz "Aguarde um minuto" e não chama a Meta.
- Uma semana ou métrica que a Meta recusa: fica sem número ("-"), sem derrubar as outras.
- Conectar de novo, com conta já conectada, troca a conexão; os dados antigos continuam.
- Retorno do login com `state` inválido, vencido ou já usado: volta à tela com "Não foi possível conectar. Tente de novo", sem gravar.

## Regras

- **R1:** a origem de todo dado é guardada (`MANUAL` ou `API`, R6 da 032). Para cada número de semana, vale o da Meta quando existe e, senão, o digitado; o digitado nunca é apagado nem sobrescrito pela Meta, e volta a valer nos campos que a Meta não trouxe. Seguidores da Meta só existem a partir da primeira atualização (a Meta não dá o histórico); a semana atual guarda o último valor lido.
- **R2:** o histórico fica salvo no computador: números e publicações da Meta nunca são apagados pela atualização nem pelo desconectar.
- **R3:** atualização automática a cada 6 horas e uma ao ligar o Archmind, se a última tem mais de 6 horas. Manual: no mínimo 60 segundos entre uma e outra.
- **R4:** o token vale 60 dias; é renovado quando faltam 15 dias ou menos. Se a renovação falhar e ele vencer, a conexão passa a "vencida".
- **R5:** o token fica cifrado, só no servidor, e nunca chega à tela, a logs ou ao agente. A tela vê só conta, estado e datas.
- **R6:** o token colado é trocado por um de longa duração (e o vencimento é lido na Meta); sem isso, é recusado.
- **R7:** um escritório tem uma conta. Se a Meta traz mais de uma, a titular escolhe.
- **R8:** sem `META_APP_ID`, `META_APP_SECRET` e `INSTAGRAM_TOKEN_CHAVE` no `.env`, nada é chamado na Meta e a janela explica o que falta.

## Interface

- **Referência:** protótipo, tela "Instagram", em `docs/prototipo/fonte/` (`telas.html`). Diferenças conscientes: o protótipo não tem o botão, a situação da conexão nem a janela; entram no cabeçalho com os componentes já usados (botão e `Janela`), seguindo o estilo do protótipo.
- **Ações principais:** conectar (entrar ou colar token), escolher conta, atualizar agora, desconectar.
- **Vazio, carregando e erro:** como nas histórias. Desconectada e sem números: a explicação da 032, mais "ou conecte sua conta".
- **No celular:** US6.

## Como saber que ficou certo

- **C1:** com a Meta simulada, conectar pelo login e pelo token grava a conta, mostra "@conta" e os números chegam à tela.
- **C2:** sem as três variáveis da Meta no `.env` (inclusive a chave), o botão explica o que falta, sem erro e sem chamada externa.
- **C3:** a atualização manual e a automática atualizam os números e a hora; a Meta com erro mantém os números guardados.
- **C4:** o digitado continua guardado; vale o da Meta onde existe; ao desconectar, o digitado e o histórico continuam.
- **C5:** desconectar apaga o token e mantém os dados; token vencido mostra o pedido para conectar de novo.
- **C6:** o token está cifrado no banco e não aparece em nenhuma resposta; só o titular acessa; um escritório não vê a conta do outro.
- **C7:** tela igual ao protótipo no que ele cobre, no computador e no celular.
- **C8 (fora do teste automático):** a conexão real com a Meta é testada quando o dono conectar. A entrega diz que falta esse teste.
