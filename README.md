# Pato Ladrão

Um site em que um pato rouba o seu cursor e o arrasta para fora da tela. Sacuda o mouse para se soltar!

É um projeto de estudo full-stack: **React + TypeScript** no front, **API .NET 10** com **EF Core** e **Azure SQL** no back, testes nos dois lados e **deploy automático no Azure** com **GitHub Actions**.

```
Navegador
   │
   ├──► Azure Static Web Apps ──── front React (build do Vite)
   │
   └──► Azure App Service ──────── API .NET 10 (Minimal API)
                                        │
                                        └──► Azure SQL Database (gratuito)

GitHub (push na main) ──► GitHub Actions: build → testes → deploy
```

---

## Como o truque funciona

O navegador **não deixa um site mover o cursor de verdade**. Então o site esconde o cursor real (`cursor: none`) e desenha um cursor falso no lugar dele. Enquanto o pato está passeando, o cursor falso segue o mouse. Quando o pato pega o cursor, o falso passa a seguir o bico do pato, e o seu mouse "fica para trás".

Cada roubo, resgate ou fuga vira um evento que a API grava no banco. O placar mostra os seus números e os de todo mundo.

---

## Onde estudar cada conceito no código

| Conceito | Onde está |
| --- | --- |
| Estrutura por feature (front) | `web/src/features/` (pato, estatisticas), `shared/`, `app/` |
| Lógica pura e testável, separada do React | `web/src/features/pato/logic/maquina.ts` |
| `useEffect` com cleanup, `useRef`, `useEffectEvent` | `web/src/features/pato/hooks/usePatoLadrao.ts` |
| Por que não usar estado para animar a 60 fps | Comentário no topo do `usePatoLadrao.ts` |
| Estado do servidor com TanStack Query | `web/src/features/estatisticas/api/estatisticasApi.ts` |
| CSS Modules e CSS global mínimo | `*.module.css` e `web/src/styles/global.css` |
| `ref` como prop (React 19, sem forwardRef) | `web/src/features/pato/components/Pato.tsx` |
| Testes do front (Vitest + Testing Library) | `maquina.test.ts` e `App.test.tsx` |
| Domínio rico (entidade que se protege) | `api/src/PatoLadrao.Api/Domain/EventoPato.cs` |
| Vertical Slice (cada endpoint com o seu contrato) | `api/src/PatoLadrao.Api/Features/` |
| DI e tempos de vida (DbContext scoped, TimeProvider singleton) | `api/src/PatoLadrao.Api/Program.cs` |
| Pipeline de middlewares, CORS, rate limiting, ProblemDetails | `Program.cs` |
| Leitura com `AsNoTracking` e projeção | `Features/Estatisticas/ObterEstatisticas.cs` |
| Teste unitário sem mock | `api/tests/.../Domain/EventoPatoTests.cs` |
| Teste de integração com banco real (Testcontainers) | `api/tests/.../Integracao/` |
| CI/CD: testes antes do deploy, build once | `.github/workflows/` |

---

## 1. Rodar na sua máquina

**Pré-requisitos:** .NET SDK 10, Node 22 e Docker.

### Passo obrigatório: criar a migração inicial

A migração do banco **não está no repositório**: gere uma vez, antes do primeiro push. Sem ela, a API não sobe e os testes de integração falham com a mensagem *"pending model changes"*.

```bash
dotnet tool install --global dotnet-ef        # se ainda não tiver
cd api
dotnet ef migrations add Inicial --project src/PatoLadrao.Api
```

Isso cria a pasta `api/src/PatoLadrao.Api/Migrations/`. Faça commit dela.

### Subir tudo localmente

```bash
# 1. SQL Server em Docker (a senha é a do appsettings.Development.json)
docker run -d --name pato-sql -e "ACCEPT_EULA=Y" -e "MSSQL_SA_PASSWORD=Pato@Local123" \
  -p 1433:1433 mcr.microsoft.com/mssql/server:2022-latest

# 2. API (aplica a migração ao subir) em http://localhost:5080
cd api
dotnet run --project src/PatoLadrao.Api

# 3. Front em http://localhost:5173 (outro terminal)
cd web
npm install
npm run dev
```

O Vite encaminha `/api` para a API local (veja `web/vite.config.ts`), então não precisa de CORS em desenvolvimento.

### Rodar os testes

```bash
cd api && dotnet test            # precisa do Docker ligado (Testcontainers)
cd web && npm test
```

---

## 2. Publicar no Azure

Crie tudo num **Resource Group** só, por exemplo `rg-pato-ladrao`, na mesma região (por exemplo, Brazil South ou East US 2). Assim, para apagar tudo depois, basta apagar o grupo.

### 2.1 Banco: Azure SQL Database (oferta gratuita)

1. No portal: **Criar recurso → SQL Database**.
2. No topo da tela de criação, aplique a **oferta gratuita** (*"Apply offer"*). Ela dá um banco serverless com uma cota mensal gratuita. Confira os limites atuais na própria tela.
3. Crie um **servidor novo**:
   - nome, por exemplo `sql-pato-ladrao-SEUNOME` (precisa ser único);
   - autenticação: **SQL authentication**, com um usuário e uma senha forte (guarde-os).
4. Nome do banco: `PatoLadrao`.
5. Em **Networking**, marque **"Allow Azure services and resources to access this server"**, para o App Service conseguir conectar.
6. Depois de criado, abra o banco → **Connection strings** → aba **ADO.NET** e copie a string. Troque `{your_password}` pela sua senha.

Na oferta gratuita, o banco **pausa quando fica sem uso**. A primeira requisição depois de uma pausa pode demorar até um minuto; a API já tem retry configurado para isso.

### 2.2 API: Azure App Service

1. **Criar recurso → Web App**.
2. Nome, por exemplo `app-pato-ladrao-SEUNOME` (vira `https://app-pato-ladrao-SEUNOME.azurewebsites.net`).
3. **Publish:** Code. **Runtime stack:** .NET 10. **Sistema operacional:** Linux.
4. **Plano de preço:** **Free F1** para estudo. Se o .NET 10 não aparecer no F1 na sua região, use B1 (pago) ou outra região.
5. Depois de criado, configure:
   - **Settings → Environment variables → Connection strings:** adicione `Default`, tipo `SQLAzure`, com a connection string do passo 2.1.
   - **Settings → Environment variables → App settings:** adicione `Cors__Origens__0` com a URL do front (você terá no passo 2.3, algo como `https://xxxx.azurestaticapps.net`). Não configure CORS também no menu "CORS" do portal: ele passa por cima do código.
   - **Settings → Configuration → General settings:** ligue **"SCM Basic Auth Publishing Credentials"**. É o que permite baixar o *publish profile* usado pelo pipeline.
6. Na página **Overview**, clique em **Download publish profile** e guarde o arquivo. Ele é um segredo: **não faça commit dele**.

### 2.3 Front: Azure Static Web Apps

1. **Criar recurso → Static Web App**.
2. Plano **Free**.
3. Em **Deployment details**, escolha **Other**. O deploy será feito pelo nosso workflow, e não pelo que o Azure geraria sozinho.
4. Depois de criado:
   - copie a **URL** (Overview) e volte ao passo 2.2 para preencher o `Cors__Origens__0`;
   - clique em **Manage deployment token** e copie o token.

### 2.4 Configurar o GitHub

Crie um repositório (pode ser privado) e suba este projeto. Depois, em **Settings → Secrets and variables → Actions**:

**Secrets** (valores sensíveis):

| Nome | Valor |
| --- | --- |
| `AZURE_WEBAPP_PUBLISH_PROFILE` | O conteúdo inteiro do arquivo de publish profile (passo 2.2) |
| `AZURE_STATIC_WEB_APPS_API_TOKEN` | O deployment token do Static Web Apps (passo 2.3) |

**Variables** (valores públicos):

| Nome | Valor |
| --- | --- |
| `AZURE_WEBAPP_NAME` | O nome do App Service, por exemplo `app-pato-ladrao-SEUNOME` |
| `API_URL` | `https://app-pato-ladrao-SEUNOME.azurewebsites.net` (sem barra no final) |

### 2.5 Publicar

```bash
git add .
git commit -m "Pato Ladrão: primeira versão"
git push origin main
```

Na aba **Actions** do repositório, os dois workflows rodam: build → testes → deploy. A API só é publicada se os testes passarem.

Depois, teste:
- `https://app-pato-ladrao-SEUNOME.azurewebsites.net/health` deve responder `Healthy`;
- `https://app-pato-ladrao-SEUNOME.azurewebsites.net/api/estatisticas` deve devolver um JSON;
- a URL do Static Web Apps deve abrir o site, e o placar "Todo mundo" deve mostrar números.

---

## 3. Problemas comuns

| Sintoma | Causa provável |
| --- | --- |
| API não sobe; log fala em *pending model changes* | Faltou a migração inicial (seção 1) |
| `/health` dá erro de conexão | Connection string errada, senha sem trocar, ou o acesso de serviços do Azure desligado no SQL |
| Primeira chamada demora ~1 minuto | O banco gratuito estava pausado; é normal |
| Placar mostra "API indisponível" no site publicado | `API_URL` errada no GitHub ou `Cors__Origens__0` diferente da URL do front |
| Deploy da API falha com 401 | Publish profile desatualizado ou "SCM Basic Auth" desligado |
| Deploy do front falha | Token do Static Web Apps errado ou expirado |

Os logs da API ficam no App Service, em **Monitoring → Log stream**.

---

## 4. Próximos passos para estudar

- **Sem senhas no pipeline:** trocar o publish profile por login com **OIDC** (`azure/login`).
- **Sem senha do banco:** usar **Managed Identity** do App Service com autenticação do Microsoft Entra no Azure SQL.
- **Segredos:** mover a connection string para o **Key Vault**.
- **Observabilidade:** ligar o **Application Insights** no App Service e adicionar OpenTelemetry.
- **Migrações no pipeline:** gerar um *migration bundle* (`dotnet ef migrations bundle`) e rodar no deploy, em vez de migrar ao subir a API.
- **Homologação:** criar um *deployment slot* de staging no App Service e um environment com aprovação no GitHub.
- **Front:** um teste E2E com Playwright fazendo o pato roubar o cursor.

## Custos

Static Web Apps Free, App Service F1 e a oferta gratuita do Azure SQL não cobram nada dentro dos limites deles. Mesmo assim, configure um **alerta de orçamento** (Cost Management → Budgets) e, quando terminar de estudar, apague o Resource Group inteiro.
