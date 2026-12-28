# Grill: 004 - Arquivos do projeto em tempo real

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** a 003 está entregue (✅ na visão do produto): `projeto.id`, a página `/projetos/:id` e a `V3` no Flyway. Esta feature usa o projeto da 003 e a sessão da 002; a próxima migration é a `V4`.
- **Insumos externos:** nenhum que dependa do dono. O armazenamento local é uma imagem Docker pública; a visão já proíbe MinIO. Conferido em 2026-12-28 que `chrislusf/seaweedfs:4.00` existe no Docker Hub (`docker manifest inspect`). Nenhuma conta nem credencial real: as chaves do armazenamento local são de desenvolvimento, como o `JWT_SECRET`.

## Perguntas

### Q1 - Qual armazenamento compatível com S3 no Docker?

- **A (recomendada):** SeaweedFS `chrislusf/seaweedfs:4.00`, com S3 ligado e chave de desenvolvimento. Imagem mantida, versão fixa, sem conta.
- **B:** Garage (`dxflrs/garage`), que exige passo de configuração de cluster a cada subida.
- **C:** LocalStack, que passou a pedir conta.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (inicialização manual), C (exige conta).

### Q2 - Como o arquivo sobe e desce?

- **A (recomendada):** sobe pelo servidor (multipart), que confere sessão, projeto e limite e grava no armazenamento. Desce por link temporário de 5 minutos, gerado pelo servidor depois da conferência (regra da arquitetura).
- **B:** a tela sobe direto ao armazenamento com link temporário de envio.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (link de envio de 5 min com confirmação que confere tamanho, extensão e registro). Ressalva do Arquiteto: na Lambda com Function URL (ADR-002) o corpo aceita cerca de 6 MB, então o envio pelo servidor com 50 MB só vale no computador. Escolhida a opção (b) da revisão: a 010 decide entre baixar o limite e passar o envio para a opção B; esta feature não promete que o código não muda.

### Q3 - O que identifica "o mesmo arquivo" para criar versão?

- **A (recomendada):** o nome dentro do projeto, sem diferenciar maiúsculas. Reenviar "Planta.pdf" cria a versão seguinte.
- **B:** a pessoa escolhe "nova versão de" num arquivo existente.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (mais cliques; nome diferente por engano fica como arquivo novo em A, e corrigir é feature futura).

### Q4 - Limite e tipos aceitos?

- **A (recomendada):** qualquer tipo, até 50 MB (cobre PDF e DWG de prancha). Só PDF, PNG, JPG e JPEG abrem na tela; o resto baixa.
- **B:** só uma lista fechada de extensões.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (rejeitaria formatos de CAD e BIM que a equipe usa e eu não conheço todos).

### Q5 - Como é o "tempo real"?

- **A (recomendada):** a tela consulta a lista a cada 5 segundos enquanto a aba está visível (decisão da visão: sem conexão permanente, funciona na Lambda da 010).
- **B:** WebSocket ou SSE.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (já descartado pela visão).

### Q6 - Excluir, renomear ou voltar versão entram?

- **A (recomendada):** não. A visão pede enviar, ver histórico e abrir. O histórico só cresce (R5).
- **B:** excluir arquivo agora.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B (exige regra de quem pode apagar e do objeto no S3; é a primeira candidata a feature seguinte).

### Q7 - Quem acessa?

- **A (recomendada):** titular e equipe, como Projetos na 002.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: só titular (contradiz a tabela de papéis).

## Riscos

- **K1:** a tela precisa alcançar o armazenamento pelo link temporário. Tratado: variável `S3_PUBLIC_URL` (padrão `http://localhost:8333`) usada só para assinar o link; o servidor fala com o armazenamento por `S3_ENDPOINT` interno.
- **K2:** SVG ou HTML enviado como "imagem" executaria script. Tratado: R4, tipo pela extensão, só quatro extensões abrem inline; o resto vai como `attachment`.
- **K3:** envios simultâneos do mesmo nome. Tratado: índice único (arquivo, número) e nova tentativa no servidor.
- **K4:** objeto gravado sem registro (falha entre os dois passos). Tratado: grava o objeto primeiro e o registro depois; sobra de objeto órfão é aceita nesta feature e não aparece para ninguém.
