# Guia: conectar o Instagram (Meta)

Para os números do Instagram chegarem sozinhos, o Archmind precisa de um cadastro (um "aplicativo") na Meta, feito uma vez só. Sem isso, a tela Instagram segue funcionando: os números são informados à mão.

Você precisa de uma conta do Instagram **profissional** (comercial ou criador), ligada a uma **Página do Facebook**. Conta pessoal não serve: mude o tipo nas configurações do Instagram.

## 1. Criar o aplicativo

1. Entre em [developers.facebook.com](https://developers.facebook.com) com o seu Facebook e escolha **Meus aplicativos > Criar aplicativo**.
2. Deixe o aplicativo em **modo de desenvolvimento**. Não é preciso passar pela revisão da Meta, porque só você (e quem você cadastrar como testador) vai usar.
3. Adicione o produto **Login do Facebook**.
4. Em **Login do Facebook > Configurações**, em "URIs de redirecionamento do OAuth válidos", cadastre o endereço de retorno:
   `http://localhost:5173/api/instagram/conexao/retorno`
   (troque `5173` se você mudou `FRONTEND_PORT` no `.env`).
5. Em **Configurações do aplicativo > Básico**, copie o **ID do aplicativo** e a **Chave secreta do aplicativo**.

## 2. Preencher o `.env`

Copie `.env.example` para `.env` (se ainda não tem) e preencha:

```text
META_APP_ID=<ID do aplicativo>
META_APP_SECRET=<chave secreta do aplicativo>
INSTAGRAM_TOKEN_CHAVE=<chave de cifra, abaixo>
```

A `INSTAGRAM_TOKEN_CHAVE` protege o token do Instagram no banco. Gere uma, com 32 bytes em base64:

```bash
openssl rand -base64 32
```

Sem as três variáveis, o botão "Conectar Instagram" só explica o que falta. Guarde a chave: se ela mudar, a conexão precisa ser feita de novo. Nunca coloque o `.env` no git.

Suba o sistema de novo para ele ler o `.env`.

## 3. Conectar

Na tela Instagram, clique em **Conectar Instagram** e em **Entrar com o Facebook**. Autorize, escolha a conta se a Meta trouxer mais de uma, e você volta para a tela já conectada. A partir daí os números se atualizam sozinhos a cada 6 horas enquanto o Archmind estiver ligado, e o botão **Atualizar agora** busca na hora.

## Se o login não voltar para o Archmind

Se a Meta recusar o endereço `http://localhost` como retorno, use o caminho alternativo, **Prefiro colar um token**:

1. No painel de desenvolvedores, abra **Ferramentas > Explorador da API do Graph**.
2. Escolha o seu aplicativo e peça as permissões `instagram_basic`, `instagram_manage_insights`, `pages_show_list` e `pages_read_engagement`.
3. Clique em **Gerar token de acesso**, copie o token e cole na janela do Archmind.

O Archmind troca o token por um de longa duração (60 dias) e o renova sozinho quando faltarem 15 dias. Se ele vencer ou for revogado, a tela pede para conectar de novo.

## O que o Archmind guarda

- O token fica cifrado no banco, só no servidor. Ele nunca aparece na tela, nos logs nem para os agentes.
- Desconectar apaga o token; os números e as publicações já guardados continuam.
- O Archmind só lê dados da conta (números e publicações). Não publica, não agenda e não responde nada.

## Ainda não testado com a Meta de verdade

A conexão real foi construída e testada com uma Meta simulada. Na documentação da Meta, conferida em 30/12/2026, a versão v23.0 da API vale até 08/10/2027, e as métricas usadas existem. A documentação consultada não diz se `http://localhost` é aceito como retorno: se não for, use o token colado. Falta o teste com uma conta real, que acontece quando o dono conectar pela primeira vez. A versão da API e os nomes das métricas ficam em um só lugar do código (`MetaClientHttp`), para ajustar sem mexer no resto.
