# Teste real com o Claude (T006)

Feito em 2026-12-30 com `node estudio/testar.mjs`, no computador do dono, com dados inventados: uma recepção de 6 x 4 m a partir do 3D aprovado, móveis comprados prontos, balcão sob medida e limite de R$ 25.000.

| Teste | Resultado |
|---|---|
| 1º | Falhou em 38 min. Quatro pranchas passavam da página, porque as cotas de altura saíam para baixo do piso. Também: total em branco, cor da parede ignorada, capa com os móveis antigos, unidades misturadas |
| 2º, com as correções | 18 pranchas em 38 min, 1 conserto. Total de R$ 9.489,34 com a soma certa; 89 peças em 3 chapas, iguais na lista e no plano de corte; 9 de 14 itens com link e preço conferidos |

O 2º ainda trouxe erro de projeto: um recorte que faltava no tampo do balcão, fixações difíceis de executar, altura de acessibilidade sem consulta à norma, tomadas sem posição e itens do 3D sem produto. As instruções do agente foram reforçadas para cada um, sem um terceiro teste. A Leroy Merlin recusa a leitura automática (erro 403), e o preço dela vem da busca.
