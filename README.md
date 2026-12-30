# 📐 Archmind

> O escritório de arquitetura em ordem, com agentes de IA que propõem e uma arquiteta que decide.

**Archmind** reúne em um só lugar a gestão de um escritório de arquitetura (agenda, cotações, projetos, financeiro e Instagram) e um estúdio de agentes de IA que ajuda a desenvolver os projetos.

Hoje essas informações costumam ficar espalhadas, e responder a uma cotação ou cumprir um prazo depende da memória. No Archmind, o que precisa de decisão aparece primeiro.

![Painel do Archmind, com o que precisa de decisão, os compromissos de hoje e os indicadores do escritório](docs/prototipo/painel.png)

<sub>As imagens são do protótipo aprovado pela arquiteta, com dados de exemplo. Ele é a referência das telas.</sub>

> 🚧 **Em construção.** O que já foi entregue e o que vem a seguir estão no [roadmap](docs/visao-do-produto.md#roadmap). No sistema, uma área que ainda não ficou pronta não está no menu ou mostra "Em breve".

**Ir para:** [O que faz](#-o-que-faz) · [Estúdio de agentes](#-estúdio-de-agentes) · [Rodar no computador](#-rodar-no-computador) · [Arquitetura](#%EF%B8%8F-arquitetura) · [Como é construído](#-como-é-construído) · [Documentos](#-documentos)

## 🎯 O que faz

Estas são as áreas do produto:

- 📊 **Painel:** o que decidir hoje e, depois, os números do escritório
- 📅 **Agenda:** reuniões, visitas e prazos da semana, com arrastar para mudar o dia e o horário
- ✅ **Tarefas:** a lista de afazeres e o planner da semana
- 📨 **Cotações:** os pedidos que chegam, o prazo de cada orçamento e o aviso antes de vencer
- 🏠 **Projetos:** um espaço para cada um, com etapa, prazo e arquivos atualizados em tempo real
- 🤖 **Estúdio:** os agentes que ajudam a desenvolver o projeto
- 💰 **Financeiro:** contas a pagar e a receber e emissão de nota fiscal
- 📱 **Instagram:** estatísticas da conta e roteiros de conteúdo

| Agenda | Cotações |
|---|---|
| ![Agenda da semana, com reuniões, visitas e prazos](docs/prototipo/agenda.png) | ![Pedidos de cotação e definição do prazo do orçamento](docs/prototipo/cotacoes.png) |
| **Projetos** | **Estúdio** |
| ![Projetos do escritório, cada um com planta, etapa e prazo](docs/prototipo/projetos.png) | ![Trabalhos dos agentes esperando a aprovação da arquiteta](docs/prototipo/estudio.png) |

O site é pensado também para o celular, para consultar em reunião e em obra.

## 🤖 Estúdio de agentes

Cada agente é especialista em uma parte do projeto:

| Agente | O que entrega |
|---|---|
| **Arquitetura** | Programa de necessidades, setorização e alternativas de partido, a partir do briefing |
| **Design 3D** | Estudos de volume, a descrição pronta para gerar imagens conceituais e a marcenaria: lista de peças, ferragens e plano de corte de um móvel |
| **Projeto executivo** | Lista de pranchas, memorial descritivo e quadros de esquadrias e acabamentos |
| **Revisão de executivos** | Apontamentos nas pranchas: cota ausente, divergência, item sem especificação |

```mermaid
flowchart LR
    A([Arquiteta<br/>pede]) --> B[Agente<br/>trabalha] --> C[Rascunho] --> D{Arquiteta<br/>confere}
    D -->|aprova| E([Entra no projeto])
    D -->|devolve com<br/>comentário| B
```

Aprovar já chama o próximo: a **Arquitetura** aprovada começa o **Design 3D**, e o **Design 3D** aprovado começa o **Projeto executivo**. Ela pode desmarcar isso ao aprovar e pode pedir qualquer agente à parte, sem esperar a aprovação.

Todo agente recebe os arquivos do projeto e o que os outros agentes já entregaram nele, em qualquer etapa. A entrega aprovada também vira um PDF na aba **Arquivos** do projeto, com versões.

**O agente propõe, a arquiteta decide.** Nada feito por agente é enviado, publicado ou tratado como final sem a aprovação dela. O desenho final continua no programa que ela já usa, e a responsabilidade técnica é sempre dela.

Os agentes são do Claude, como os que desenvolvem este sistema, e usam a conta do Claude do computador, sem chave de API. As instruções ficam em [`estudio/`](estudio). Para mudar o jeito de um agente, abra o Claude nessa pasta e peça em português simples: ele anota a preferência e passa a segui-la.

## 🚀 Rodar no computador

Com o Docker aberto, na raiz do repositório:

```bash
docker compose up --build
```

O comando sobe o banco, o servidor e a tela, que fica em http://localhost:5173. Para conferir se está tudo no ar, abra http://localhost:5173/estado: devem aparecer "Servidor: ok" e "Banco: ok".

O sistema abre direto, sem conta nem senha, e só atende neste computador: outro aparelho da mesma rede não consegue abrir.

Para usar os agentes do Estúdio, instale o Node 24 e o [Claude Code](https://code.claude.com/docs), entre na sua conta e deixe este comando rodando em outra janela:

```bash
node estudio/ligar.mjs
```

No Windows, abrir o arquivo `Archmind.cmd` faz tudo isso de uma vez: sobe o sistema, abre a tela e liga os agentes. Se o Archmind for atualizado com essa janela aberta, os agentes recarregam sozinhos antes do próximo trabalho.

Os dados ficam guardados mesmo depois de `docker compose down`. Só `docker compose down -v` apaga tudo.

<details>
<summary><b>🧪 Rodar os testes</b></summary>

<br/>

Precisa de Java 21, Node 24 e do Docker aberto. Na primeira vez:

```bash
npm --prefix frontend ci
npm --prefix frontend exec playwright install chromium
```

Testes da tela, a partir da raiz:

```bash
npm --prefix frontend run test
```

Testes do servidor, dentro de `backend/`:

```bash
./mvnw verify
```

No PowerShell ou no Prompt de Comando, use `.\mvnw.cmd verify`.

</details>

<details>
<summary><b>⚙️ Mudar portas ou senha do banco</b></summary>

<br/>

Os valores padrão já funcionam. Se uma porta estiver ocupada, copie `.env.example` para `.env` e mude o valor lá. O `.env` não vai para o git.

</details>

<details>
<summary><b>🔑 Religar o login</b></summary>

<br/>

O login está desligado porque só a arquiteta usa o sistema. Para voltar a ter conta, senha e convites de equipe, copie `.env.example` para `.env`, mude para `LOGIN_LIGADO=true` e suba de novo. Na primeira vez, a tela pede nome, e-mail e senha, e os dados já cadastrados continuam lá.

</details>

## 🏗️ Arquitetura

```mermaid
flowchart LR
    U([Navegador]) --> F[Tela<br/>React] --> B[Servidor<br/>Spring Boot]
    B --> D[(PostgreSQL)]
    B --> S[(Arquivos<br/>S3)]
    L[Agentes<br/>Claude no computador] -->|busca pedidos e<br/>devolve rascunhos| B
```

| Parte | Tecnologia |
|---|---|
| Tela | React 19, TypeScript e Vite |
| Servidor | Java 21, Spring Boot 4 e Spring JDBC |
| Banco | PostgreSQL, com migrations Flyway |
| Testes | JUnit, Testcontainers e Playwright |
| Infraestrutura | AWS sem servidor ligado o tempo todo, com Terraform e GitHub Actions |

Por enquanto, o sistema roda só no computador: a [publicação na AWS](docs/deploy.md) fica para uma etapa posterior.

**Privacidade:** cada escritório só acessa os próprios dados, e só quem é titular vê financeiro, notas fiscais e Instagram. A regra completa e os motivos de cada escolha estão em [arquitetura](docs/arquitetura.md).

### O que tem em cada pasta

| Pasta | Conteúdo |
|---|---|
| [`frontend/`](frontend) | A tela e os testes Playwright |
| [`backend/`](backend) | O servidor, as migrations e os testes |
| [`estudio/`](estudio) | Os agentes da arquiteta e o programa que os liga à tela |
| [`infra/`](infra) | Terraform da AWS |
| [`specs/`](specs) | Os documentos de cada feature |
| [`docs/`](docs) | Produto, arquitetura, telas e deploy |
| [`metodo/`](metodo/README.md) | O método de trabalho, igual em todos os projetos |
| [`scripts/`](scripts) | Apoio ao deploy |

## 🧭 Como é construído

O código não vem primeiro. Cada feature sai do roadmap, passa por documentos curtos que tiram as dúvidas e só então é implementada, testada e revisada. Agentes de IA escrevem e revisam, nenhum aprova o próprio trabalho, e o que vai para a `main` é decisão do Rafael.

```mermaid
flowchart LR
    R([Roadmap]) --> S[Spec e<br/>dúvidas] --> C[Código<br/>e testes] --> V[Revisão] -->|PR| D[develop] -->|PR| M([main])
```

| Branch | Recebe | Significa |
|---|---|---|
| `develop` | PR de cada mudança, testada no computador com Docker | Desenvolvimento |
| `main` | Somente PR vindo da `develop` | Produção |

O método vem do [Omphalos](https://github.com/rafaelzingra/omphalos), o repositório modelo de onde este projeto nasceu, e as melhorias de lá chegam por PR. Por isso a pasta `metodo/` não é editada aqui.

## 📚 Documentos

| Quero saber | Onde está |
|---|---|
| O que o produto é, o roadmap e o status de cada feature | [Visão do produto](docs/visao-do-produto.md) |
| O que já foi entregue | [Features concluídas](docs/visao-concluidas.md) |
| Como o sistema é feito e por quê | [Arquitetura](docs/arquitetura.md) e [decisões](docs/adr) |
| Como as telas devem ser | [Regras de tela](docs/regras-de-tela.md) |
| Como o sistema é publicado | [Deploy na AWS](docs/deploy.md) |
| Como o trabalho é feito | [Método](metodo/README.md) |
