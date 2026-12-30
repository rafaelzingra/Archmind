# Plan: 038 - Parar agente e excluir trabalho

- **Ordem:** (1) servidor (estado, parar, excluir, `tentar`), porque a tela e o `ligar.mjs` dependem do contrato; (2) `processos.mjs` e o `ligar.mjs`, testáveis com servidor falso, sem Claude; (3) tela do Estúdio e do Instagram; (4) conferência com o Claude real, por último, porque só ela mostra se sobra processo.
- **Integração:** o servidor não fala com o `ligar.mjs`. Parar e excluir mudam a linha do trabalho, e o próximo sinal (3 s) leva o 409 que o programa já entende como "perdi a vez". Contrato e arquivos no [Solutions](solutions.md).
- **Riscos técnicos:**
  - Processo que escapa, em especial no Windows (`cmd` entre o programa e o Claude) e em sistemas que não são Windows (filhos fora do grupo). Teste de unidade com processo neto e conferência real.
  - Corrida entre parar e entregar: a trava da linha decide; o resultado do perdedor dá 409 e é ignorado.
  - Apagar a pasta do trabalho no Windows com arquivo ainda preso: nova tentativa curta, e o próximo trabalho recria a pasta de qualquer jeito.
  - Constraint do estado com nome diferente do esperado: conferir no banco antes da migration.
  - Sinal a cada 3 s: uma gravação pequena no banco local; sem efeito sobre o prazo de 2 minutos que define trabalho abandonado.
- **Validação:** testes de unidade, Java e Playwright passando; percurso no computador com Docker: pedir um trabalho, parar, tentar de novo, parar e excluir, excluir um aprovado e achar o PDF em Arquivos; `node estudio/ligar.mjs` com Claude real e lista de processos antes e depois (C1).
