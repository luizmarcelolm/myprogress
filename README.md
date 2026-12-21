# My Progress

App web de treino e dieta, feito para o dia a dia no celular. Cada pessoa tem login e dados próprios; o plano se ajusta pelas medidas da semana (peso, cintura e força).

Pensado para Android (instalável pela tela inicial do Chrome) e usável no notebook.

**Repositório:** [github.com/luizmarcelolm/myprogress](https://github.com/luizmarcelolm/myprogress)  
**Demo (Vercel):** [myprogress-eta.vercel.app](https://myprogress-eta.vercel.app/login)

---

## Sobre o projeto

O My Progress monta um plano de treino e um cardápio a partir do perfil da pessoa (objetivo, rotina, restrições e equipamentos da academia). No dia a dia, a tela **Hoje** mostra o treino e as refeições; em **Progresso** entram peso, cintura e gráficos; em **Plano** ficam exercícios e cardápio completos.

O acompanhamento semanal usa as medidas do domingo para sugerir ajuste de calorias — só depois de confirmação. Regras de treino e dieta têm fonte citada em [`docs/escopo.md`](docs/escopo.md).

App particular (até duas pessoas, convite único). Escopo implementado.

---

## Telas

<p align="center">
  <img src="docs/screenshots/01-login.png" alt="Login" width="180" />
  &nbsp;
  <img src="docs/screenshots/02-hoje.png" alt="Hoje" width="180" />
  &nbsp;
  <img src="docs/screenshots/03-progresso.png" alt="Progresso" width="180" />
</p>

<p align="center">
  <img src="docs/screenshots/04-plano.png" alt="Plano" width="180" />
  &nbsp;
  <img src="docs/screenshots/05-perfil.png" alt="Perfil" width="180" />
</p>

<p align="center">
  <img src="docs/screenshots/06-dias-de-treino.png" alt="Dias de treino e descanso em Editar dados" width="180" />
  &nbsp;
  <img src="docs/screenshots/07-descanso.png" alt="Hoje no dia de descanso" width="180" />
</p>

<p align="center"><sub>Telas com uma conta de demonstração. Os dias de treino são escolhidos em Editar dados; no dia de descanso a tela Hoje fica sem treino e sem refeições.</sub></p>

| Tela          | O que faz                                                                                                                                            |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Login**     | E-mail/senha e entrada com digital (passkey / WebAuthn)                                                                                              |
| **Hoje**      | Treino do dia + refeições com status Pendente / ✓ Comi / ✓ Treino feito; nos dias de descanso (escolhidos no perfil) não mostra treino nem refeições |
| **Progresso** | Fotos do mês, medidas da semana, histórico e gráfico de peso                                                                                         |
| **Plano**     | Meta calórica/macros, exercícios e cardápio                                                                                                          |
| **Perfil**    | Dados (inclui os dias de treino e de descanso), equipamentos, digital, administração (admin)                                                         |

---

## Funcionalidades

### Treino

- Dias de treino escolhidos no perfil (toque em Seg … Dom, de 2 a 6 dias); os dias não marcados são de descanso, e neles a tela **Hoje** não mostra treino nem refeições
- Divisão montada pela quantidade de dias marcados, com restrições (joelho/ombro) e troca de exercício quando falta equipamento; mudar os dias remonta o plano
- Treino não feito não é pulado: aparece no próximo dia de treino
- Cada série abre com o último peso e repetições feitos; o app só avisa quando vale subir ou baixar a carga
- Relatório da semana diz também se é para continuar com o mesmo treino
- Modo série otimizado para celular (sem rolar): Pular, Feito, fila offline
- Cardio opcional no fim do treino

### Dieta

- Meta por Mifflin-St Jeor + fator de atividade (Recomposição ou Ganho de massa)
- Cardápio baseado no que a pessoa já come, ajustado para calorias e proteína
- Tabelas TACO / IBGE (e USDA onde a TACO não cobre)
- Refeição só conta na adesão depois de marcar **Comi**; a adesão da semana é sobre 4 refeições por dia de treino (seg a sex = 20)

### Acompanhamento

- Pesagem semanal (domingo) — peso e cintura
- Relatório da semana com ajuste de calorias sob confirmação
- Gráficos e histórico em Progresso
- Foto mensal de evolução: ao abrir o app, se o mês ainda não tem foto, um popup pede (dá para pular com "Agora não" e ele volta na próxima abertura). No popup, "Não pedir mais neste mês" cala o lembrete até o mês virar. Em Progresso, dá para trocar ou excluir a foto de qualquer mês. O card mostra a data da foto, setas/deslize para passar entre os meses e um seletor de mês (abre no mais recente). A foto é reduzida no celular (lado maior 1080 px), guardada no Postgres (`progress_photo`, uma por usuário por mês) e só o dono consegue abri-la; o backup JSON leva só a lista, sem os bytes

### Conta e segurança

- Cadastro só por convite (admin)
- Isolamento por `user_id` no servidor
- Passkey no Android; backup JSON e logs de erro para o admin

---

## Stack

| Camada    | Tecnologia                                             |
| --------- | ------------------------------------------------------ |
| Frontend  | **Next.js** (App Router), **React 19**, **TypeScript** |
| UI        | **Tailwind CSS**, dark theme mobile-first, PWA         |
| Auth      | **Better Auth** + passkey (`@better-auth/passkey`)     |
| Banco     | **Neon** (Postgres) + **Drizzle ORM**                  |
| Validação | **Zod**                                                |
| Gráficos  | **Recharts**                                           |
| Testes    | **Vitest** (regras) + **Playwright** (e2e mobile)      |
| Deploy    | **Vercel** (região `gru1`)                             |

---

## Arquitetura

```
Celular / notebook
        │
        ▼
   Next.js (App Router)
        │
        ├─ Telas finas em app/
        ├─ Components por área
        ├─ lib/  → regras puras (treino, dieta, progresso) + testes
        └─ server/ → único ponto de acesso ao banco (sempre com sessão)
                │
                ▼
           Neon (Postgres)
```

Separação proposital:

- **`lib/`** — lógica de domínio sem I/O (fácil de testar)
- **`server/`** — Server Actions e consultas; toda leitura/escrita checa a sessão
- **`db/`** — schema Drizzle, migrations e seeds (exercícios, alimentos, fotos)
- **`app/`** — rotas e UI; não fala com o banco direto

Fluxo típico do dia:

1. Configuração inicial gera plano de treino + metas + cardápio
2. **Hoje** registra treino e refeições nos dias de treino (no descanso, só a pesagem de domingo e o relatório de segunda)
3. No domingo (ou depois, se esquecer), registra peso/cintura
4. Relatório semanal pode propor ajuste de calorias → só aplica com confirmação

---

## Estrutura

```
app/           # rotas (login, hoje, progresso, plano, perfil, treino, convite)
components/    # UI por área
lib/           # treino, nutrition, progress, auth, schemas
server/        # actions e acesso ao banco
db/            # schema, migrations, seed
scripts/       # create-admin, seed, backup, restore
tests/e2e/     # Playwright (viewport de celular)
docs/          # escopo + screenshots deste README
```

---

## Como rodar

Node.js 22+ (`.nvmrc`).

```bash
npm install
cp .env.example .env.local   # DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL
npm run db:migrate
npm run db:seed
npm run create-admin
npm run dev                  # http://localhost:3000
```

Variáveis: `DATABASE_URL` (Neon), `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (`http://localhost:3000` local / URL do Vercel em produção).

Depois do admin, convide a segunda pessoa em **Perfil → Administração → Gerar convite**.

### Testes

```bash
npm run lint
npm run typecheck
npm test          # regras de treino, dieta, relatório, backup
npm run test:e2e  # Playwright — use branch de teste no Neon
```

O e2e usa a `DATABASE_URL` do `.env.local`: cria e apaga só usuários `e2e-…@example.test`. Depois de atualizar o Playwright, baixe o navegador da versão nova com `npx playwright install chromium`. Os usuários de teste treinam em 5 dias a partir do dia em que o teste roda, então a suíte passa em qualquer dia da semana.

### Deploy (Vercel)

1. Importe o repo e defina as três variáveis (`BETTER_AUTH_URL` = URL do deploy)
2. Rode migrate + seed + `create-admin` com a `DATABASE_URL` de produção. A cada nova migração em `drizzle/`, rode `npm run db:migrate` em produção junto com o deploy, senão o código novo procura colunas que o banco ainda não tem
3. No Android: Chrome → **Instalar app** / adicionar à tela inicial

Detalhes de backup, passkey, erros do sistema e regras citadas: [`docs/escopo.md`](docs/escopo.md).

---

## Autor

[Luiz Marcelo Mota](https://github.com/luizmarcelolm)
