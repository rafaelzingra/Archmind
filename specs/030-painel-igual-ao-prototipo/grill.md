# Grill: 030 - Painel igual ao protótipo

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 009 (painel), 025 (projeto), 026 (marco e etapas), 028 (menu e sino) e 029 (campo `nome` da conta), todas entregues. Nada fica pendente.
- **Insumos externos:** nenhum.

## Perguntas

### Q1 - O sino já mostra "Agente terminou"?

Hoje não: o painel inclui os trabalhos prontos do Estúdio, o sino não. A decisão do roadmap ("mesma lista e mesma ordem") obriga a um dos dois lados.

- **A (recomendada):** o sino passa a incluir os trabalhos prontos, como o painel e o protótipo (que conta 6 no sino e lista 6 no painel). Nenhum aviso novo: só a mesma lista.
- **B:** tirar "Agente terminou" do painel. Contraria `painel.png` e a regra de manter o que as Features 011 a 016 entregaram.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B.

### Q2 - Qual atraso aparece em cada indicador?

- **A (recomendada):** "A receber" mostra o atraso de todos os meses (como hoje); "Saldo" mostra só o atraso do mês, que é o que o saldo soma. Assim o texto "Contando os R$ X" é verdadeiro.
- **B:** o mesmo atraso total nos dois, o que pode dizer que o saldo conta um valor que ele não soma.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B.

### Q3 - Quantos projetos aparecem em "Projetos em andamento"?

- **A (recomendada):** os mesmos 5 de hoje, por prazo, com "Ver todos".
- **B:** todos.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (o protótipo mostra quatro, e a lista completa já está em "Projetos").

### Q4 - O que aparece embaixo do título no "Hoje" sem local?

- **A (recomendada):** o nome do projeto; sem projeto, nada.
- **B:** sempre vazio.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (perde o dado que o painel mostra hoje).

### Q5 - A equipe vê "Agente terminou"?

Hoje o painel já passa os trabalhos sem checar o papel, e `/estudio` é aberto a todos.

- **A (recomendada):** sim, para todos os papéis, no painel e no sino; sem mudança de acesso.
- **B:** só o titular, o que mudaria o painel atual da equipe.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B.

## Riscos

- **K1:** `painel.spec.ts`, `estudio.spec.ts` (linha do "Agente terminou") e o teste do sino usam os textos e a estrutura antigos (cartões, "A receber no mês", título com `descricao`). Atualizar na mesma task, sem enfraquecer.
- **K2:** a regra de largura `.conteudo:has(.cartoes)` (1280 px) vale para o painel só porque ele usa `.cartoes`; trocar por linhas tira o painel dela, sem mexer na tela de Projetos.
- **K3:** o contador do menu "Cotações" e o do sino leem o mesmo provedor; mudar o cálculo de `itens` não pode alterar `contadorCotacoes`.
