# Teste real com o Claude (T006)

Feito em 2026-12-29 com `node estudio/testar.mjs`, sem o sistema no ar e com dados inventados (Apartamento Teste, sala de 4,20 x 3,60 m, pé-direito 2,60 m, porta de 80 cm na frente, janela de 1,80 m no fundo, TV na parede da direita, sofá de 3 lugares na esquerda, mesa de 4 lugares no fundo). Cada fase usou como entrada a entrega da anterior, como o sistema faria. As fotos foram abertas uma a uma.

## Fase 1: ambiente atual

- **Pedido:** 3D da sala com as medidas acima; a arquiteta quer propostas depois de conferir o atual. Rodada 1.
- **Saída (549 s):** `fase: "atual"`, sem `propostas`, `cena.versoes = ["atual"]`, 6 fotos (4 vistas, maquete e entrada à noite).
- **Fotos conferidas:** entrada (janela com cortina, mesa, rack com TV) e da janela para a porta (porta de 80 cm na parede da frente, sofá na esquerda). Medidas e posições batem com o pedido, sem nenhuma proposta. O resumo diz o que foi suposto e que as propostas vêm depois da confirmação.

## Fase 2: propostas

- **Pedido:** rodada 2, `fasePedida = "propostas"`, sem comentário, com a entrega anterior e o `cena.js` do atual.
- **Saída (1039 s):** `fase: "propostas"`, `cena.versoes = ["atual", "divisoria", "banco"]`, 18 fotos (3 versões x 6).
- **Propostas:**
  - `divisoria`, "Sofá no meio, de costas para o jantar": o sofá sai da parede e divide estar e jantar, a mesa vai para a parede da janela, a TV fica onde estava.
  - `banco`, "Estar junto à janela, jantar com banco na entrada": estar inteiro perto da janela, jantar na frente da sala com banco fixo encostado na parede e meio da sala livre.
  - Cada uma traz ideia, porquê, ganha e perde, com contas de passagem.
- **Fotos conferidas (maquete de cada versão e vista de entrada do atual):** as duas propostas são diferentes de verdade (partido e circulação mudam, não só cor), cada uma no lugar que a ideia descreve (sofá solto no meio em uma, banco na parede da frente na outra), e a versão "Atual" continua no 3D, igual à da fase 1.

## Fase 3: nova rodada com comentário

- **Pedido:** rodada 3, comentário "troque o sofá de 3 lugares por um de 2 na proposta do banco e dê mais luz natural ao jantar; na outra nada muda", sem `fasePedida`.
- **Saída (401 s):** `fase: "propostas"` mantida, `cena.versoes = ["atual", "divisoria", "banco"]` (o "atual" não sumiu), 18 fotos.
- **Fotos conferidas (maquete das duas propostas):** a proposta `banco` mudou como pedido (sofá menor, mesa e banco deslocados para a frente da janela); `divisoria` ficou idêntica à rodada anterior.

## Conclusão

As três fases saíram na fase certa, com propostas diferentes entre si e no lugar certo (C6). As instruções dos agentes não precisaram de correção depois do teste.
