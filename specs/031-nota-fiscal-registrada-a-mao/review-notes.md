# Review notes: 031 - Nota fiscal registrada à mão

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 871f074

1. solutions.md: "Registrar nota" e "Desfazer baixa" podem correr juntos e deixar nota em conta não baixada (fura R1 e R4). → Trava da linha da conta (`select ... for update`) nas duas rotas, ou `update` condicional com 409 `conta_com_nota`; teste dessa ordem em `NotaFiscalTest`.
2. spec.md: avisos de rodapé divergem do protótipo ("Salvo"/"Copiado") sem constar em "Diferenças conscientes"; "Desfazer registro" sem aviso. → Listar as trocas com motivo, definir aviso (ex.: "Registro da nota desfeito") e incluir em C2 e C4.
3. spec.md (US3.2, R3, C4) e grill.md (K3): PDF "sai" mas continua no S3. → Adicionar `apagar(chave)` a `Armazenamento`, `ArmazenamentoS3` e `ArmazenamentoFalso`, chamar no DELETE e quando o insert falha; ou trocar o texto para "sem acesso" e dizer no Grill.
4. solutions.md (Dados): `nota_fiscal.escritorio_id` sem `references escritorio (id)`. → Declarar a FK e pegar `escritorio_id` da conta já conferida (`insert ... select`).
