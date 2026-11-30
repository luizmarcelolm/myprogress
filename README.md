# My Progress — treino e dieta

App web particular (no máximo duas pessoas, cada uma com login e dados próprios) que guia o treino e a dieta dia a dia e se ajusta toda semana pelos resultados medidos: peso, cintura e força. Feito para o celular (Android), instalável como app, e responsivo no notebook.

O escopo completo está em [`docs/escopo.md`](docs/escopo.md) e as regras para a IA que ajuda a desenvolver estão em [`CLAUDE.md`](CLAUDE.md). Toda regra de treino e de dieta tem fonte citada no escopo (seção 10.4); as convenções práticas ficam em `lib/progress/config.ts` e `lib/nutrition/constants.ts`.

**Estado:** as 7 etapas do escopo estão prontas.

## Como rodar no computador

Requer Node.js 22 ou mais novo (`.nvmrc`).

```bash
npm install
cp .env.example .env.local   # preencha as variáveis (abaixo)
npm run db:migrate           # cria as tabelas no Neon
npm run db:seed              # fotos e catálogo de exercícios, alimentos e medidas
npm run create-admin         # cria a sua conta (administrador)
npm run dev                  # http://localhost:3000
```

Na primeira entrada o app pede a configuração inicial (dados, restrições, rotina, perfil, equipamentos, dieta atual) e monta o plano.

> Se `npm run` falhar com "Node 18", há um `node` antigo no `package.json` da sua pasta de usuário que passa na frente do Node 22. Rode `cd ~ && npm rm node`.

## Variáveis de ambiente

Só os nomes; os valores ficam no `.env.local` (computador) e nas configurações do projeto no Vercel. O `.env.local` nunca vai para o GitHub.

- `DATABASE_URL`: connection string do Neon (a de pooling, região São Paulo).
- `BETTER_AUTH_SECRET`: texto aleatório longo (`node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`).
- `BETTER_AUTH_URL`: `http://localhost:3000` no computador; o endereço do Vercel em produção.

`RATE_LIMIT_DISABLED=1` só existe para os testes e2e; não use em produção.

## Criar o administrador e convidar o amigo

`npm run create-admin` pergunta nome, e-mail e senha (a senha não aparece na tela). Depois, em **Perfil → Administração → Gerar convite**, copie ou compartilhe o link (uso único, vale 24 horas). O cadastro só existe por convite. Na mesma tela você bloqueia, desbloqueia e exclui usuários (marque a caixa da pessoa e escolha a ação).

## Testes

```bash
npm run lint
npm run typecheck
npm test            # Vitest: regras de treino, dieta, relatório, erros, backup
npm run test:e2e    # Playwright em viewport de celular
```

Os testes e2e sobem um servidor próprio na porta 3100 e usam o banco do `DATABASE_URL`: criam e apagam contas `e2e-*@example.test`. Rode-os contra um **branch de teste do Neon**, não contra os dados reais. No GitHub Actions o e2e roda se existirem os segredos `TEST_DATABASE_URL` e `TEST_BETTER_AUTH_SECRET`; o resto (lint, tipos, testes, build, `npm audit`, gitleaks) roda sempre.

## Deploy no Vercel

1. Importe o repositório no Vercel (as funções rodam em `gru1`, ver `vercel.json`).
2. Cadastre as três variáveis de ambiente acima (`BETTER_AUTH_URL` = endereço do Vercel).
3. Com a `DATABASE_URL` de produção, rode `npm run db:migrate` e `npm run db:seed` antes do primeiro acesso. A migration `0008` é só dados (refeições antigas com status `changed` viram `done`, porque antes "Alterei" já contava como comida); rode-a antes de usar a versão nova.
4. Depois, crie a sua conta com `npm run create-admin` (também com a `DATABASE_URL` de produção).
5. O deploy de produção só acontece a partir da `main`, depois do CI verde.

No Android, abra o endereço no Chrome e use **Instalar app** (ou **Adicionar à tela inicial**): o app abre em tela cheia pelo ícone.

## Backup e restauração

- **Botão Baixar backup** (Perfil → Administração): gera um arquivo JSON com todas as tabelas, sem senhas nem sessões. Só o administrador acessa. Sugestão: baixar um por mês.
- **`npm run backup`**: cópia completa do banco (`pg_dump`) para a pasta `backups/` (que está no `.gitignore` e nunca vai para o GitHub). Precisa das ferramentas de cliente do PostgreSQL instaladas (versão igual ou maior que a do Neon).
- **`npm run restore [arquivo]`**: restaura um backup (`pg_restore`), **substituindo** o que está no banco, e só depois de você digitar `RESTAURAR`. Sem argumento usa o backup mais recente.
- O Neon gratuito também permite voltar o banco para qualquer ponto das últimas 6 horas, útil para desfazer um erro recente.

## Erros do sistema

Erros do servidor e das telas vão para a tabela `error_log` (sem senha, token, cookie, connection string, e-mail nem valores de consultas). A pessoa vê só "Algo deu errado. Tente de novo.". O administrador vê tudo em **Perfil → Administração → Erros do sistema**: os mais recentes primeiro, quantas vezes se repetiram, o detalhe técnico para copiar e colar na IA na hora de corrigir, e o botão **Marcar como resolvido**. Erros com mais de 90 dias são apagados sozinhos.

## Como o app funciona

- **Metas** (`lib/nutrition`): Mifflin-St Jeor, gasto × fator de atividade, −10% (Recomposição) ou +5% (Ganho de massa, escolha do dono dentro da faixa de 5 a 10%), proteína de 1,6 g/kg, nunca abaixo da TMB. A meta em vigor é a última linha de `nutrition_target`.
- **Treino** (`lib/training`): divisão por dias (de 2 a 6), restrições de joelho e ombro, substitutos quando falta equipamento, progressão dupla e calibração do primeiro treino. O plano de 5 dias é a tabela 4.2 do escopo (feita para joelho e ombro poupados) e vale para quem marca qualquer restrição; para quem **não marca nenhuma**, o escopo 4.2b traz uma **proposta** com supino com barra, agachamento livre, leg press, cadeira extensora e desenvolvimento, feita a partir das fontes do escopo (ACSM 2026 e revisões de volume). **Os de 2, 3, 4 e 6 dias também são proposta**, derivada da 4.2. Tudo para revisar em `lib/training/templates.ts`; as telas Plano e Resumo avisam quando o plano é proposta. Depois de atualizar o código, rode `npm run db:seed` (grava os exercícios novos e baixa as fotos que faltam) e salve **Perfil › Editar dados** para o plano ser remontado. Cardio opcional (esteira ou bicicleta, 15 min) no fim do treino.
- **Telas:** os cards (`components/ui/section-card.tsx`) ficam sempre abertos, sem seta. Na Hoje, refeição e treino mostram **Pendente** (amarelo) até a pessoa tocar, e depois **✓ Comi** / **✓ Treino feito** (verde). **Alterei** só troca os alimentos e põe o selo "alterado": a refeição continua pendente até o toque em Pendente (só refeição marcada como comida entra na adesão e no "Comido hoje"). Treino feito hoje mostra **Refazer**, que abre o mesmo treino de novo como uma sessão nova: a sequência não anda e a adesão conta 1 treino por dia. O Plano tem as abas Exercícios e Cardápio (`/plano?aba=cardapio`); o resumo da configuração (passo 7) tem as abas Treino e Refeições. Em Progresso fica a seção **Medidas** (registrar ou corrigir peso e cintura de qualquer dia) e a carga de qualquer exercício se escolhe numa lista. Em Perfil › **Equipamentos da academia** a pessoa marca o que a academia tem; ao salvar, o plano é remontado e a sequência de treinos continua de onde estava (mesma divisão).
- **Modo treino:** a tela da série cabe no celular sem rolar (nome, "Série 1 de 3 (8–12 repetições)" em destaque, `!` com a nota do primeiro treino do exercício, **Pular** e **Feito**). **Pular** manda o exercício para o fim da lista (na ordem em que foi pulado, guardada no celular) e as séries já feitas continuam valendo. Séries guardadas numa fila no celular e enviadas quando a internet volta; a mesma série enviada duas vezes é gravada uma vez; tela sempre acesa.
- **Dieta** (`lib/nutrition`): valores por 100 g da TACO 4 e medidas caseiras do IBGE (POF 2008-2009); leite e kefir do USDA (a TACO não tem). O app ajusta as porções do que a pessoa já come para bater calorias e proteína; a pessoa confirma antes de adotar. Dados e mapeamento em `scripts/data/` (`python scripts/data/build_foods.py` regenera `db/seed/data/*.json`).
- **Acompanhamento** (`lib/progress`): peso e cintura **uma vez por semana, no domingo** (card "Pesagem da semana" na Hoje, que continua aparecendo nos dias seguintes se o domingo for esquecido; a seção Medidas em Progresso corrige ou registra qualquer dia). Como uma pesagem por semana é mais ruidosa que a média de vários dias, um ajuste de calorias por peso só vale quando o mesmo movimento se repete em 2 domingos seguidos, e o primeiro só pode vir depois de 3 domingos de dados; na primeira abertura da semana o app monta o relatório da semana que passou, com no máximo um ajuste de calorias que só vale depois do toque em **Aplicar ajuste**. Interpretações minhas do escopo (exercícios principais, "cintura parada", "peso sem cair", adesão) estão comentadas no código.

## Entrar com a digital do celular

Além do e-mail e senha, a tela de login tem **Entrar com digital** (abaixo do botão Entrar). Funciona com passkey (WebAuthn), pelo plugin oficial `@better-auth/passkey` (mesma versão do Better Auth).

- **Ativar:** entre uma vez com e-mail e senha e vá em **Perfil › Desbloqueio por digital › Ativar digital neste celular**. O Android pede a digital. Na tela dá para ver os celulares cadastrados e **remover** um. Se pedir para entrar de novo com a senha, é a proteção de sessão antiga: entre com e-mail e senha e tente outra vez.
- **Primeiro toque sem ativar:** o navegador não revela se há uma digital cadastrada, então o app guarda no celular a marca de que ela foi ativada ali. Sem a marca, **Entrar com digital** mostra a caixa "Ative a digital primeiro" (com o caminho Perfil › Desbloqueio por digital) em vez da caixa "nenhuma chave de acesso disponível" do Android. "Já ativei, tentar assim mesmo" pede a digital ao celular mesmo sem a marca (digital sincronizada, ou dados do navegador limpos) e, se der certo, a marca volta.
- **O que precisa:** endereço HTTPS (o Vercel já é; `localhost` também vale), navegador com suporte (Chrome no Android) e uma digital ou bloqueio de tela configurado no celular. Onde não há suporte, o botão nem aparece.
- **O que fica no servidor:** só a chave pública (tabela `passkey`, migration `0009`). A digital em si nunca sai do celular. A chave pública **não** entra no backup em JSON.
- **O endereço importa:** a digital pertence ao site em que foi criada (o endereço de `BETTER_AUTH_URL`). No computador vale o `localhost`; em produção, o endereço do Vercel. Se o endereço mudar (domínio novo, ou um endereço de pré-visualização do Vercel), cadastre de novo. A senha continua sendo a reserva para perda ou troca de celular.
- **Segurança:** usuário bloqueado não entra por digital (a trava é a mesma da senha), há limite de tentativas e cada pessoa só enxerga e remove as próprias digitais. Depois de atualizar o código, rode `npm run db:migrate`.
- **Testes:** os e2e usam o leitor de digital virtual do Chromium (`tests/e2e/passkey.spec.ts`).

## Segurança

- Segredos fora do Git: `.env*` ignorado (só `.env.example`). O **gitleaks** roda no commit (husky; instale com `winget install Gitleaks.Gitleaks`) e no CI. Se um segredo vazar, troque a senha do banco no Neon e o `BETTER_AUTH_SECRET` na hora: apagar o commit não basta.
- Cada consulta a dados pessoais filtra pelo `user_id` da sessão, no servidor; há testes e2e com a pessoa B tentando ver e alterar dados da pessoa A por URL e por chamada direta às Server Actions.
- Todo dado que entra passa por Zod; consultas só pelo Drizzle; login com limite de tentativas; convites guardados só como hash.
- O service worker nunca guarda páginas nem dados de uma pessoa, e não toca em `/api`.

## Estrutura

`app/` rotas e telas (finas) · `components/` interface por área · `lib/` regras puras com testes · `server/` único lugar que acessa o banco, sempre com checagem de sessão · `db/` schema, migrations (`drizzle/`) e seeds · `scripts/` comandos (`create-admin`, `db:seed`, `backup`, `restore`) · `tests/e2e/` Playwright.
