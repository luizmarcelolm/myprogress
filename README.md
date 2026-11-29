# Meu Progresso — treino e dieta

App web particular (no máximo 2 pessoas) que guia o treino e a dieta dia a dia e se ajusta toda semana. Escopo completo em [`docs/escopo.md`](docs/escopo.md). Regras para a IA em [`CLAUDE.md`](CLAUDE.md).

**Estado atual:** Etapas 1, 2 e 3 prontas.

- Etapa 1: Next.js + Tailwind, Neon + Drizzle, Better Auth com cadastro só por convite, Administração (convites e usuários) e as 4 abas.
- Etapa 2: configuração inicial (passos 1 a 4: dados, restrições, rotina, perfil), cálculo das metas e tela Perfil com edição dos dados.
- Etapa 3: catálogo de exercícios (34, com foto e instruções em português), passo 5 da configuração (equipamentos com substituição na hora), geração do plano por dias e restrições e tela Plano.

## Catálogo e plano (Etapa 3)

- O catálogo (nomes, instruções, tags `knee_load` / `shoulder_load`, substitutos) fica em `lib/training/catalog/`; os modelos de plano em `lib/training/templates.ts`; a geração em `lib/training/plan.ts` (funções puras, testadas).
- `npm run db:seed` baixa as fotos do [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) (domínio público) para `public/exercises` em WebP e grava o catálogo no banco. Já rodado; só repita se mudar o catálogo.
- O plano de 5 dias é o modelo exato da seção 4.2 do escopo. **Os planos de 3 e 4 dias são uma proposta** (o escopo só define a divisão): revise as listas em `lib/training/templates.ts`.
- Halteres (com banco) e peso do corpo são considerados disponíveis em toda academia e não são perguntados.
- A restrição de lombar é guardada, mas o escopo não define regra para ela, então ainda não altera o plano.

## Metas (Etapa 2)

Regras em `lib/nutrition` e `lib/progress`, com testes. Detalhes e fontes em `docs/escopo.md`, seção 5.1.

- TMB: Mifflin-St Jeor. Gasto total: TMB × fator de atividade (1,2 / 1,375 / 1,55 / 1,725).
- Recomposição: gasto − 10%. Ganho de massa: gasto + 5% (o escopo dá a faixa de 5 a 10%; o dono escolheu 5%, em `lib/nutrition/constants.ts`).
- Calorias arredondadas para 10 kcal e nunca abaixo da TMB. Proteína: 1,6 g por kg.
- Recomendação de perfil: relação cintura/altura de 0,50 ou menos → Ganho de massa; acima disso → Recomposição.
- As metas são calculadas na hora a partir do último peso salvo; a tabela `nutrition_target` chega com os ajustes semanais (Etapa 6).

## Como rodar no computador

Requer Node.js 22 ou mais novo.

```bash
npm install
cp .env.example .env.local   # preencha as variáveis (veja abaixo)
npm run db:migrate           # cria as tabelas no Neon
npm run db:seed              # fotos e catálogo de exercícios
npm run create-admin         # cria a primeira conta (administrador)
npm run dev                  # http://localhost:3000
```

## Variáveis de ambiente

Só os nomes; os valores ficam no `.env.local` (computador) e nas configurações do projeto no Vercel. O `.env.local` nunca vai para o GitHub.

- `DATABASE_URL`: connection string do Neon (a de pooling, região São Paulo).
- `BETTER_AUTH_SECRET`: texto aleatório longo (ex.: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`).
- `BETTER_AUTH_URL`: `http://localhost:3000` no computador; o endereço do Vercel em produção.

## Como criar o administrador

`npm run create-admin` pergunta nome, e-mail e senha no terminal (a senha não aparece). Depois, em **Perfil → Administração**, gere um link de convite (uso único, vale 24 h) e envie para a pessoa.

## Como rodar os testes

```bash
npm run lint
npm run typecheck
npm test            # Vitest (regras e validações)
npm run test:e2e    # Playwright, viewport de celular; usa o banco do DATABASE_URL
```

Os testes e2e sobem um servidor próprio na porta 3100 (não reaproveitam o `npm run dev`) e criam e apagam contas `e2e-*@example.test`. Rode-os contra um **branch de teste do Neon**, nunca contra os dados reais. No CI, o branch de teste vem do segredo `TEST_DATABASE_URL`.

## Deploy no Vercel

1. Importe o repositório no Vercel (as funções rodam em `gru1`, ver `vercel.json`).
2. Cadastre as três variáveis de ambiente acima.
3. Rode `npm run db:migrate` e `npm run db:seed` com a `DATABASE_URL` de produção antes do primeiro acesso.
4. O deploy de produção só acontece a partir da `main`, depois do CI verde.

## Backup, restauração e erros

Chegam na Etapa 7 (botão Baixar backup, `npm run backup` / `restore`, tela de Erros do sistema).

## Segurança

- Segredos fora do Git: `.env*` ignorado (só `.env.example`). O **gitleaks** roda no commit (husky; instale com `winget install Gitleaks.Gitleaks`) e no CI. Se um segredo vazar, troque a senha do banco no Neon e o `BETTER_AUTH_SECRET` na hora.
- `RATE_LIMIT_DISABLED=1` só existe para os testes e2e; não use em produção.
