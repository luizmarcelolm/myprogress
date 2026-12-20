# App de Treino e Dieta — Escopo do Projeto

## 1. Visão geral

Um app web particular que guia o treino e a dieta dia a dia e se ajusta toda semana com base nos resultados medidos. Uso por no máximo duas pessoas (o dono e um amigo), cada uma com login e dados próprios.

**O problema que resolve:** num mês anterior, déficit grande e pouca proteína levaram à perda de 3 a 4 kg com perda de massa muscular e de força (o supino caiu de 20 kg por lado). O app existe para impedir isso, acompanhando peso, cintura e força toda semana, e corrigindo cedo.

**Princípios (valem para toda decisão de código e de tela):**

1. **Simples e intuitivo, com o mínimo de toques.** Se algo ficar difícil de usar, está errado.
2. **Foco no celular (Android), responsivo no notebook.** Instalável como PWA, botões grandes, legíveis com a mão suada na academia.
3. **Nada de dedução.** Toda regra de treino e de dieta vem de um estudo ou de uma tabela oficial, citados na seção 10. Mudar uma regra exige trocar a fonte.
4. **O app recomenda, o usuário confirma.** Mudanças de perfil ou de plano sempre pedem um toque de confirmação.
5. **Regras fixas no código, não IA.** Cálculos e textos do relatório saem de funções determinísticas e testadas.
6. **Qualidade, segurança e velocidade antes de implementar.** Toda funcionalidade é pensada nessas três coisas antes de ser escrita, e conferida nos checklists das seções 9.4 e 9.5 antes do commit.

**Fora do escopo:** pagamentos, planos de assinatura, painel de administração, chat com IA, integração com relógios ou balanças.

## 2. Stack técnica

Tudo roda em planos gratuitos, que sobram para dois usuários.

| Camada | Escolha | Por quê |
| --- | --- | --- |
| Front e back | Next.js (App Router) + TypeScript | Front e back no mesmo projeto; Server Actions e Route Handlers |
| Hospedagem | Vercel, plano Hobby (gratuito) | Deploy automático a cada push no GitHub |
| Banco | Neon (Postgres), plano gratuito | Persistente, integração direta com o Vercel; 1 GB por projeto |
| Acesso ao banco | Drizzle ORM + drizzle-kit (migrations) | Tipagem forte; permite trocar de Postgres no futuro sem reescrever |
| Login | Better Auth (e-mail e senha) | Biblioteca pronta, sessões seguras, nada feito do zero |
| Interface | Tailwind CSS + shadcn/ui | Componentes acessíveis e grandes para toque |
| Gráficos | Recharts | Peso, cintura e cargas ao longo do tempo |
| Validação | Zod | Todo dado que entra é validado no servidor |
| App instalável | PWA (manifest + service worker) | Ícone na tela inicial do Android, tela cheia |
| Testes | Vitest (regras) + Playwright (fluxos no celular) | Ver seção 9 |
| CI | GitHub Actions | Roda testes a cada push; bloqueia deploy se quebrar |

**Por que não SQLite puro:** no Vercel o sistema de arquivos é temporário, então um arquivo .db seria perdido.

**Segurança mínima obrigatória:**

- Toda tabela de dados do usuário tem `user_id`, e toda consulta no servidor filtra por ele. Um usuário nunca vê dados do outro.
- Senhas, `DATABASE_URL` e `BETTER_AUTH_SECRET` só em variáveis de ambiente do Vercel, nunca no código.
- Cadastro fechado: só cria conta quem recebe um link de convite do administrador (seção 3.8). A primeira conta, do dono, é criada por um comando (`npm run create-admin`) que pede e-mail e senha no terminal e grava com o papel de administrador.
- Nada de chave secreta no código do navegador.

**Variáveis de ambiente** (arquivo `.env.local` no computador e configurações do projeto no Vercel):

- `DATABASE_URL`: endereço do banco, copiado do Neon.
- `BETTER_AUTH_SECRET`: texto aleatório longo, gerado na Etapa 1.
- `BETTER_AUTH_URL`: `http://localhost:3000` no computador; o endereço do Vercel em produção.

Sem login com Google: e-mail e senha, e, se a pessoa quiser, a digital do celular (passkey; seções 3.1 e 3.7).

**Fotos dos exercícios:** [Free Exercise DB](https://github.com/yuhonas/free-exercise-db), domínio público, cerca de 870 exercícios com imagens JPEG e campo de equipamento. As imagens e o JSON ficam dentro do projeto (`/public/exercises`), sem depender de serviço externo. Os nomes e instruções são traduzidos para português uma vez, num arquivo de seed, só para os exercícios usados no catálogo do app.

**Organização do código (boas práticas obrigatórias)**

Cada parte do código tem uma responsabilidade só, e nenhum arquivo cresce sem limite.

| Pasta | Responsabilidade |
| --- | --- |
| `app/` | Rotas e telas. Cada página é fina: monta componentes e chama funções, sem regra de negócio. |
| `components/` | Interface, separada por área: `ui/` (shadcn), `workout/`, `meals/`, `progress/`, `admin/`. |
| `lib/training`, `lib/nutrition`, `lib/progress` | Regras puras (cálculos), sem banco e sem tela. |
| `server/` | Único lugar que acessa o banco: consultas e Server Actions por área (`server/workouts.ts`, `server/meals.ts`...), sempre com checagem de sessão. |
| `db/` | Schema do Drizzle e migrations. |
| `tests/e2e/` | Testes Playwright. Testes unitários ficam ao lado do arquivo testado (`*.test.ts`). |

Regras:

- Arquivo com mais de ~200 linhas ou função com mais de ~40 linhas → dividir.
- Uma responsabilidade por arquivo e por função; lógica repetida vira função em `lib/`.
- Tela nunca acessa o banco direto; regra de cálculo nunca fica dentro de componente.
- TypeScript em modo `strict`, sem `any`; ESLint e Prettier rodando no CI.
- Nomes claros em inglês no código; textos da tela em português.
- Commits pequenos, um por tarefa, com mensagem que diz o que mudou.

**Manutenção: registro de erros, backup e README**

1. **Registro de erros.** Erros do servidor são capturados num ponto central (`instrumentation.ts`, com `onRequestError` do Next.js); erros das telas, pelo `error.tsx` de cada área, que envia o erro ao servidor. Tudo vai para a tabela `error_log` e aparece na Administração. **Nunca** gravar senha, token, cookie, connection string nem dados de saúde no log. Para o usuário aparece só: "Algo deu errado. Tente de novo."
2. **Backup.**
   - Botão **Baixar backup** na Administração: gera um arquivo JSON com todas as tabelas (sem senhas nem sessões). Só o admin acessa.
   - Comando `npm run backup`: faz uma cópia completa do banco (`pg_dump`) no computador, usando a `DATABASE_URL` do `.env.local`. Arquivos de backup ficam na pasta `backups/`, que está no `.gitignore` e nunca vai para o GitHub.
   - Comando `npm run restore`: restaura um backup, pedindo confirmação antes.
   - O Neon gratuito também permite voltar o banco para qualquer ponto das últimas 6 horas, útil para desfazer um erro recente.
   - Rotina sugerida: baixar um backup por mês.
3. **README.md** na raiz, em português, curto e atualizado a cada etapa: o que é o app; como rodar no computador; variáveis de ambiente (nomes, sem valores); como criar o admin; como rodar os testes; como fazer deploy no Vercel; como fazer e restaurar backup; como ver e resolver erros.

## 3. Telas e navegação

Tema escuro, fonte grande, botões com no mínimo 48 px de altura. Barra fixa embaixo com quatro abas: **Hoje · Progresso · Plano · Perfil**.

**3.1 Login**
E-mail e senha. Não existe cadastro aberto: criar conta só pelo link de convite. Usuário bloqueado não consegue entrar. Abaixo do botão **Entrar**, um **ou** e o botão **Entrar com digital** (como em apps de Android): ele só aparece onde o navegador aceita passkey e só entra quem ativou a digital em Perfil › Desbloqueio por digital. Como o navegador não diz se existe uma digital cadastrada, o app guarda no próprio celular a marca de que a digital foi ativada ali. Sem essa marca, o toque no botão mostra uma caixa direta ("Ative a digital primeiro": entre com e-mail e senha e ative em Perfil › Desbloqueio por digital), em vez da caixa do Android "nenhuma chave de acesso disponível"; a caixa tem **Entendi** e **Já ativei, tentar assim mesmo** (para quem tem a digital sincronizada ou limpou os dados do navegador). A senha continua valendo sempre.

**3.2 Configuração inicial (uma vez, em passos curtos)**

1. Dados: sexo, idade, peso, altura, cintura, nível de atividade.
2. Restrições: marcar joelho, ombro, lombar (o dono marca joelho e ombro).
3. Rotina de treino: os dias da semana em que treina (toque em Seg … Dom; os dias não marcados são de descanso; de 2 a 6 dias) e minutos por treino. A quantidade de dias por semana do plano é o número de dias marcados. Os mesmos campos ficam no Perfil (Editar dados); mudar os dias remonta o plano. Perfis anteriores a essa escolha começam com dias a partir de segunda (2 = seg e qui; 3 = seg, qua e sex; 4 = seg, ter, qui e sex; 5 = seg a sex; 6 = seg a sáb).
4. Recomendação de perfil: o app calcula a relação cintura/altura e mostra, por exemplo: "Sua cintura está 8,5 cm acima do ideal (82,5 cm para 1,65 m). Recomendamos **Recomposição**." Botões: **Concordo** / **Prefiro outro**.
5. Equipamentos da academia: o app mostra os exercícios do plano, um por vez, com foto: "Tem esta máquina?" **Sim / Não**. Se não, mostra na hora o exercício substituto equivalente, com a foto dele e o aviso de que é uma substituição; só depois de **Continuar** vem a próxima máquina.
6. Dieta atual: para cada refeição (café, almoço, lanche, jantar), botões com os alimentos mais comuns e uma busca com sugestões da TACO. Quantidade com **– / +** em medida caseira ("1 unidade", "4 colheres de sopa").
7. Resumo: metas calculadas no topo e, abaixo, duas abas: **Treino** (a semana de treino) e **Refeições** (o cardápio sugerido e o que mudou em relação ao cardápio registrado). Na aba Refeições, dois botões: **Usar o cardápio sugerido** e **Manter o meu cardápio** (ou só **Começar**, se nada mudou).

**3.3 Hoje (tela principal)**

- Cabeçalho com dia da semana e data.
- **Dia de descanso** (dia da semana não marcado na rotina): a tela não mostra o card do treino nem as refeições, só o aviso "Hoje é dia de descanso.". Pesagem de domingo e relatório de segunda continuam aparecendo.
- Os cards ficam sempre abertos, sem seta para abrir e fechar. Amarelo = pendente, verde = concluído.
- Card "Pesagem da semana": peso e cintura juntos, **uma vez por semana, no domingo**, com botão **Salvar** (some depois de preenchido e só volta no domingo seguinte). Se o domingo foi esquecido, o card continua aparecendo nos dias seguintes ("Faltou a pesagem de domingo") até ser preenchido.
- Card do treino do dia (ex.: "Superior · 6 exercícios · ~60 min"), amarelo **Pendente**, com botão grande **Iniciar treino**. Se o treino anterior ficou pendente, é esse que aparece (**Continuar treino**). Depois de concluído, o card fica verde (**✓ Treino feito**), mostra o próximo treino da sequência e o botão **Refazer**: abre o mesmo treino de novo como uma sessão nova, sem apagar a anterior. Refazer não faz a sequência andar, a adesão semanal conta no máximo 1 treino por dia e a progressão de carga passa a usar a sessão mais recente.
- Lista das refeições do dia, cada uma com os alimentos e porções e o botão amarelo **Pendente**; um toque o troca por **✓ Comi** (verde). **Alterei** abre a edição de alimento ou quantidade e deixa só um selo "alterado": a refeição continua pendente até o toque em Pendente. **Desfazer** volta a Pendente e mantém o que foi alterado.
- Na segunda-feira, no topo: card do relatório semanal (seção 6).

**3.4 Modo treino (tela cheia, tela sempre acesa)**

- Foto do exercício, nome, série atual ("Série 2 de 3"), faixa de repetições ("8–12") e última carga usada.
- Carga e repetições já vêm preenchidas com as da última série feita (seção 4.5); ajusta com **– / +**. Quando vale mudar a carga, aparece só um aviso ("Você pode subir para 12 kg").
- Três botões de esforço: **Fácil · No ponto · Pesado**.
- A tela da série cabe no celular sem rolar: foto menor, nome, "Série 1 de 3 (8–12 repetições)" em destaque e o aviso do primeiro treino do exercício atrás de um botão `!`.
- Botão grande **Feito** → inicia o cronômetro de descanso, com vibração no fim. Botão **Pular descanso**.
- Botão **Pular** (aparece quando há outro exercício a fazer): vai para o próximo exercício e o pulado volta no fim da lista, na ordem em que foi pulado, com as séries já feitas mantidas. O treino só termina com todos os exercícios feitos.
- Depois da última série: "Próximo: [nome]" com foto.
- Barra de progresso do treino embaixo (exercícios concluídos / total).
- Ícone ⓘ abre as instruções do exercício. Botão **Trocar** escolhe um substituto (ex.: máquina ocupada).
- No fim: resumo (tempo total medido automaticamente, séries feitas, cargas que subiram). Botão **Concluir**.

**3.5 Progresso**
**Medidas**: o lugar para registrar ou corrigir peso e cintura de qualquer dia (até 1 ano atrás), com um único item "Medidas da semana" (Pendente ou ✓ Registrado, porque peso e cintura são medidos juntos no domingo) e a lista das últimas medidas. Sem texto explicativo: só a lista e o botão para mudar a altura em Editar dados. O formulário só aparece aberto enquanto falta peso ou cintura da semana; com tudo registrado, fica atrás do botão **Corrigir ou registrar outro dia** (ou de um toque num dia da lista). Altura não é medida de novo: só se muda em Editar dados. Gráficos: peso semanal (o do domingo), cintura semanal, carga dos exercícios principais. Lista dos relatórios semanais anteriores.

**3.6 Plano**
A semana de treino (dia → exercícios) e o cardápio-base com metas de calorias e proteína. Permite trocar um exercício ou alimento por um equivalente.

**3.7 Perfil**
Editar dados, restrições, dias e minutos de treino (o plano é remontado sem perder o histórico), **Desbloqueio por digital** (ativar a digital neste celular, ver os celulares cadastrados e remover, com confirmação), **Equipamentos da academia** (lista Tem / Não tem por aparelho; ao salvar, o plano é remontado e a sequência de treinos continua de onde estava), perfil (Recomposição / Ganho de massa), sair. Para o administrador, aparece também o item Administração (seção 3.8).

**3.8 Administração (dentro do Perfil, só para o administrador)**

- **Gerar convite:** cria um link de uso único que **expira em 24 horas**. Botões **Copiar link** e **Compartilhar** (abre o WhatsApp pelo compartilhamento do celular). Não envia e-mail.
- **Cadastro pelo convite:** a pessoa abre o link e informa nome, e-mail e senha. Link expirado, já usado ou cancelado mostra: "Convite inválido ou expirado. Peça um novo ao administrador."
- **Convites pendentes:** lista com o horário de expiração e botão **Cancelar**.
- **Usuários:** lista com nome, e-mail e data de cadastro; ações **Bloquear / Desbloquear** e **Excluir** (com confirmação; apaga todos os dados da pessoa). O administrador não pode bloquear nem excluir a si mesmo.
- Toda ação de administração é checada no servidor (papel `admin`), não só escondida na tela.

**Erros do sistema (na Administração):**

- Lista dos erros mais recentes primeiro: data e hora, tela ou ação onde aconteceu, mensagem e quantas vezes se repetiu.
- Um toque abre o detalhe técnico (para copiar e colar na IA na hora de corrigir).
- Botão **Marcar como resolvido**; filtro **Abertos / Resolvidos**.
- No Perfil, o item Administração mostra um contador de erros novos.
- Erros com mais de 90 dias são apagados sozinhos.

**Backup (na Administração):** botão **Baixar backup**, que gera um arquivo com todos os dados do app para guardar no computador. Ver seção 2, Manutenção.

## 4. Regras de treino

Cada músculo é treinado 2 vezes por semana, com 10 a 20 séries semanais, parando 1 a 3 repetições antes da falha. As regras abaixo são implementadas como funções puras em `lib/training/` e cobertas por testes.

**4.1 Divisão escolhida pelos dias disponíveis**

| Dias/semana | Divisão | Frequência por músculo |
| --- | --- | --- |
| 3 | Corpo inteiro A / B / A | 2x (alternando) |
| 4 | Superior / Inferior / Superior / Inferior | 2x |
| 5 | Superior / Inferior / Empurrar / Puxar / Pernas | 2x |

Com 60 min: 5 a 6 exercícios por treino, 2 a 3 séries cada. Mais tempo não aumenta séries acima de 20 por músculo na semana; o tempo extra vira caminhada ou mobilidade.

**4.2 Plano-modelo de 5 dias (perfil do dono: joelho e ombro poupados)**

| Dia | Exercícios (séries × repetições) |
| --- | --- |
| Seg · Superior | Supino com halteres 3×8–12 · Remada sentada máquina 3×8–12 · Puxada frontal 3×8–12 · Elevação lateral 3×12–15 · Rosca alternada 2×10–15 · Tríceps na polia 2×10–15 |
| Ter · Inferior | Elevação pélvica 3×8–12 · Mesa flexora 3×10–15 · Leg press com amplitude parcial 3×12–15 · Stiff com halteres 3×8–12 · Panturrilha em pé 3×10–15 |
| Qua · Empurrar | Supino máquina 3×8–12 · Supino inclinado com halteres 3×8–12 · Crucifixo máquina 3×10–15 · Elevação lateral 3×12–15 · Tríceps corda 3×10–15 |
| Qui · Puxar | Puxada frontal pegada neutra 3×8–12 · Remada unilateral com halter 3×8–12 · Face pull 3×12–15 · Rosca martelo 3×10–15 · Rosca na máquina 2×10–15 |
| Sex · Pernas | Elevação pélvica 3×8–12 · Flexora sentada 3×10–15 · Abdução de quadril 3×12–15 · Leg press com amplitude parcial 3×12–15 · Panturrilha sentada 3×10–15 |

**4.2b Plano-modelo de 5 dias para quem não marcou nenhuma restrição (PROPOSTA)**

A tabela 4.2 foi escrita para joelho e ombro poupados. Para quem não marca restrição o escopo não tinha modelo (marcar ou desmarcar restrições só filtra a tabela 4.2, que já é de carga baixa), então este foi acrescentado. Mantém a divisão, os 5 a 6 exercícios por treino e as séries × repetições da 4.2, e acrescenta o que as restrições deixavam de fora (supino com barra, agachamento livre, leg press com amplitude completa, cadeira extensora, desenvolvimento com halteres). Vale só para quem não marcou joelho, ombro nem lombar; quem marca qualquer restrição segue a 4.2. Os planos de 2, 3, 4 e 6 dias continuam derivados da 4.2.

| Dia | Exercícios (séries × repetições) |
| --- | --- |
| Seg · Superior | Supino reto com barra 3×8–12 · Supino inclinado com halteres 3×8–12 · Remada sentada máquina 3×8–12 · Puxada frontal 3×8–12 · Elevação lateral 3×12–15 · Tríceps na polia 2×10–15 |
| Ter · Inferior | Agachamento livre com barra 3×8–12 · Stiff com halteres 3×8–12 · Leg press 3×10–15 · Mesa flexora 3×10–15 · Panturrilha em pé 3×10–15 |
| Qua · Empurrar | Desenvolvimento com halteres 3×8–12 · Supino máquina 3×8–12 · Crucifixo máquina 3×10–15 · Elevação lateral 3×12–15 · Tríceps corda 3×10–15 |
| Qui · Puxar | Puxada frontal pegada neutra 3×8–12 · Remada unilateral com halter 3×8–12 · Face pull 3×12–15 · Rosca martelo 3×10–15 · Rosca na máquina 2×10–15 |
| Sex · Pernas | Elevação pélvica 3×8–12 · Cadeira extensora 3×10–15 · Flexora sentada 3×10–15 · Abdução de quadril 3×12–15 · Panturrilha sentada 3×10–15 |

Séries diretas por semana: peito 12, costas 12, ombros 12, quadríceps 9, posteriores 9, glúteos 6, panturrilha 6, bíceps 5, tríceps 5 (bíceps e tríceps recebem o resto das puxadas e dos supinos). Em relação à 4.2, o quadríceps passa de 6 para 9.

O que as fontes (10.4) sustentam: treinar cada músculo 2 vezes por semana; 10 a 20 séries semanais por músculo; tipo de equipamento (barra, halteres ou máquina) sem efeito consistente sobre o ganho; exercícios compostos bastam para a maioria dos casos; evitar exercícios redundantes. O que elas **não** definem é a lista exata de exercícios: essa escolha é uma proposta, na ordem supino com barra e depois com halteres, como o instrutor do dono faz, e deve ser revista por quem acompanha o treino. Os exercícios novos têm marcação de articulação: agachamento livre, leg press completo e cadeira extensora são de joelho médio ou alto; supino com barra e desenvolvimento, de ombro médio; por isso nunca entram para quem marca a articulação (4.3).

**4.3 Restrições**

- **Joelho:** priorizar exercícios de quadril e posteriores (elevação pélvica, stiff, flexora). Leg press só com amplitude parcial e faixa 12–15. Excluir: agachamento livre profundo, afundo, salto, corrida, cadeira extensora pesada.
- **Ombro:** pegada neutra e halteres ou máquina no lugar de barra no supino. Excluir: desenvolvimento por trás da nuca, remada alta, paralelas. Incluir face pull.
- **Dor articular na série** (não confundir com ardência muscular): o app sugere baixar a carga ou trocar pelo substituto. Dor que persiste com carga leve: orientar procurar ortopedista.
- Cada exercício do catálogo tem tags `knee_load` e `shoulder_load` (baixa/média/alta). Com restrição marcada, só entram exercícios de carga baixa naquela articulação.

**4.4 Substitutos**
Cada exercício do catálogo tem uma lista ordenada de substitutos que treinam o mesmo músculo com o mesmo padrão de movimento. Se a academia não tiver o equipamento, entra o primeiro substituto disponível, mantendo séries e repetições. Nunca se corta músculo nem volume.

**4.5 Esforço e progressão dupla**

- Depois de cada série o usuário marca: **Fácil** (sobravam 4+ repetições), **No ponto** (sobravam 1–3), **Pesado** (chegou à falha). Escala baseada em repetições na reserva (RIR).
- **O app avisa, a pessoa muda** (escolha do dono): toda série abre com o peso e as repetições da última série feita daquele exercício, seja a anterior do mesmo treino ou a última do último treino concluído. As regras abaixo nunca mudam esses números sozinhas; só mostram um aviso de subir ou baixar a carga. O aviso some se a pessoa já mudou a carga no treino; o de subir também some depois de uma série marcada Pesado.
- **Primeiro treino de cada exercício:** a carga é de calibração. O app pede uma carga que dê para fazer o topo da faixa com folga, e avisa já na série seguinte: Fácil → subir um degrau; Pesado → descer um degrau.
- **Subir carga:** fez o topo da faixa em todas as séries, sem marcar Pesado → no próximo treino, avisa para subir um degrau.
- **Manter:** está dentro da faixa → mantém, sem aviso.
- **Baixar carga:** ficou abaixo do mínimo da faixa em 2 séries ou mais → avisa para descer um degrau (cerca de 10%).
- **Degraus de carga:** halteres +1 a 2 kg; barra +2 kg no total; máquina +1 placa (o usuário informa o peso da placa uma vez).
- Ao retomar um exercício após queda de força (caso do supino), começar cerca de 30% abaixo da última carga boa e subir pela regra normal.

**4.6 Descanso**
2 min nos exercícios compostos (supinos, remadas, puxadas, leg press, elevação pélvica, stiff). 90 s nos isolados (roscas, tríceps, elevação lateral, flexora, panturrilha). O cronômetro começa ao tocar **Feito** e vibra no fim.

**4.7 Treino perdido**
Não se pula treino: se o treino do dia não foi concluído, ele continua sendo o "treino de hoje" no próximo dia de treino, e a sequência anda a partir dele. Quando o plano é remontado com a mesma divisão (ex.: mudança de equipamento), os treinos já feitos continuam valendo para a sequência. Pular um exercício dentro do treino (aparelho ocupado) não pula o treino: o exercício volta no fim da lista.

**4.8 Cardio**
Opcional: caminhada na esteira inclinada, cerca de 15 min, depois da musculação, 2 a 3 vezes por semana. Sem corrida (protege o joelho e interfere menos no ganho de massa).

**4.9 Ciclo**
Os mesmos exercícios por 6 a 8 semanas, para medir a progressão. No fim do ciclo, o app sugere variações equivalentes, mantendo o histórico.

## 5. Regras de dieta

O cardápio parte do que a pessoa já come e só mexe nas porções necessárias para bater as metas de calorias e proteína. Funções puras em `lib/nutrition/`, todas testadas.

**5.1 Metas**

1. **Gasto em repouso (TMB), fórmula de Mifflin-St Jeor:**
   - Homem: 10 × peso (kg) + 6,25 × altura (cm) − 5 × idade + 5
   - Mulher: 10 × peso (kg) + 6,25 × altura (cm) − 5 × idade − 161
2. **Gasto total** = TMB × fator de atividade: 1,2 (sedentário) · 1,375 (leve) · 1,55 (moderado, ex.: trabalho sentado + 5 treinos) · 1,725 (alto).
3. **Calorias-alvo por perfil:**
   - Recomposição: gasto total − 10%. Ritmo-alvo de perda: até 0,5% do peso por semana.
   - Ganho de massa: gasto total + 5 a 10%. Ritmo-alvo de ganho: 0,25 a 0,5% do peso por semana.
   - Piso de segurança: nunca abaixo da TMB.
4. **Proteína:** 1,6 g por kg de peso por dia, distribuída em pelo menos 4 refeições (cerca de 0,4 g/kg em cada).
5. **Gordura:** mínimo de 20% das calorias. **Carboidrato:** o restante.

**Exemplo do dono** (homem, 42 anos, 65 kg, 1,65 m, fator 1,55): TMB ≈ 1.476 kcal, gasto ≈ 2.288 kcal, alvo de recomposição ≈ 2.060 kcal, proteína ≈ 104 g/dia (cerca de 26 g por refeição).

**5.2 Base de alimentos**

- Valores nutricionais por 100 g: **Tabela TACO**, 4ª edição (NEPA/Unicamp).
- Peso das medidas caseiras (colher de sopa, concha, unidade, fatia, copo): **Tabela de Medidas Referidas para os Alimentos Consumidos no Brasil** (IBGE, POF 2008–2009).
- Seed inicial com cerca de 80 alimentos do dia a dia (ovo, pão de forma, pão francês, arroz, feijão, frango, carne bovina, peixe, atum, leite, iogurte natural, kefir, queijo branco, frutas, legumes, café etc.), cada um com suas medidas caseiras em gramas. Busca por nome nos demais itens da TACO.
- Cada alimento é marcado como `protein_source` quando tem 10 g ou mais de proteína por porção comum.

**5.3 Como o cardápio é montado**

1. **Registro do dia atual:** o usuário monta suas refeições com os alimentos e medidas caseiras que já usa.
2. **Cálculo:** medida caseira → gramas (IBGE) → calorias e proteína (TACO). Soma por refeição e por dia.
3. **Comparação:** dia atual × metas. Tolerância: calorias ±5%; proteína no máximo 5 g abaixo da meta.
4. **Ajuste, nesta ordem:**
   1. Falta proteína → aumentar porções de fontes de proteína que a pessoa **já come**, começando pela refeição com menos proteína (ex.: 1 → 2 ovos; filé maior). Limites por refeição para não ficar irreal (ex.: até 3 ovos, até 200 g de carne).
   2. Ainda falta → sugerir **um** acréscimo de uma lista curta (iogurte natural, kefir, leite, queijo branco, atum, ovo), na refeição mais pobre em proteína.
   3. Sobram ou faltam calorias → ajustar porções de carboidrato (arroz, pão, fruta) em passos de medida caseira inteira.
5. **Resultado:** o cardápio-base, com uma lista curta do que mudou ("+1 ovo no café da manhã", "+1 iogurte no lanche").

**5.4 Trocas**
Cada refeição aceita trocar um alimento por outro do mesmo grupo (proteína, carboidrato, fruta, laticínio) com calorias equivalentes; o app recalcula a porção em medida caseira.

**5.5 Registro diário**
Um toque em **Pendente** marca a refeição como comida (**✓ Comi**). **Alterei** permite trocar alimento ou porção e o app recalcula o dia, mas não marca a refeição como comida: só o toque em Pendente marca. A adesão semanal (% de refeições marcadas como comidas) entra no relatório. As refeições só aparecem nos dias de treino, então as refeições esperadas na semana são 4 × dias de treino (seg a sex = 20).

## 6. Acompanhamento semanal e relatório

Toda segunda de manhã o app compara a semana que passou com a anterior, olhando peso, cintura e força, faz no máximo um ajuste de calorias e mostra um relatório curto. Funções puras em `lib/progress/`, testadas.

**6.1 Medições**

- **Peso e cintura:** uma vez por semana, **no domingo de manhã**, juntos. Peso depois do banheiro e antes de comer; cintura na altura do umbigo, no fim de uma expiração normal, com a mesma fita. O domingo é o último dia da semana que o relatório de segunda analisa. Foi uma escolha do dono: pesar todo dia não era viável.
- **Força:** calculada sozinha a partir dos treinos. Para cada exercício principal (supinos, remadas, puxadas, leg press, elevação pélvica), a melhor série da semana vira uma força estimada pela fórmula de Epley: carga × (1 + repetições ÷ 30).

**6.2 Cálculos**

- Peso da semana (a pesagem de domingo) e variação percentual em relação ao domingo anterior. Se houver mais de uma pesagem na semana, vale a última.
- Variação da cintura em relação à semana anterior e às duas semanas anteriores.
- Tendência da força: quantos exercícios principais subiram, mantiveram ou caíram.
- Adesão: % das refeições marcadas como cumpridas (de 4 × dias de treino da semana) e % dos treinos concluídos.
- **Dados insuficientes:** sem a pesagem de domingo na semana → não ajusta nada, só avisa.
- **Uma pesagem é ruidosa:** o peso oscila de um dia para o outro, e antes a média de vários dias suavizava isso. Por isso, toda regra de ajuste que depende do peso (6.3 itens 2, 4 e 5; 6.4 itens 1 e 2) só vale se o mesmo movimento se repetir em **2 domingos seguidos**. Se aparecer só em um, o relatório avisa que o ajuste espera o próximo domingo e não muda as calorias. O primeiro ajuste por peso só pode vir depois de 3 domingos de dados. É uma convenção prática, como as janelas de 2 semanas do resto do capítulo; fica em `lib/progress/adjust-rules.ts`.

**6.3 Regras de ajuste, perfil Recomposição** (a primeira que se aplicar vence; uma mudança por semana)

1. **Força caindo:** 2 ou mais exercícios principais com força estimada menor por 2 semanas seguidas → +150 kcal, mesmo que a balança esteja indo bem.
2. **Perdendo rápido demais:** peso caiu mais de 0,5% (domingo contra domingo), em 2 domingos seguidos → +150 kcal.
3. **Adesão baixa:** menos de 70% das refeições cumpridas → não corta calorias; o relatório diz que o foco é seguir o plano.
4. **Cintura parada:** variação de 0,5 cm ou menos por 2 semanas seguidas e peso sem cair (nos 2 domingos seguidos) → −150 kcal (respeitando o piso da TMB).
5. **Peso subindo:** peso subiu mais de 0,25% em 2 domingos seguidos → −100 kcal.
6. **Nenhuma das anteriores:** mantém.

**6.4 Regras de ajuste, perfil Ganho de massa**

1. Ganho abaixo de 0,1% por 2 semanas seguidas → +150 kcal.
2. Ganho acima de 0,5% em 2 domingos seguidos → −100 kcal.
3. Cintura subiu mais de 1 cm em 2 semanas → −100 kcal.
4. Senão, mantém.

O ajuste de calorias vira mudanças de porção pelo mesmo algoritmo da seção 5.3; a proteína só muda se o peso mudar.

**6.5 Troca de perfil sugerida**

- Relação cintura/altura de 0,50 ou menos por 2 semanas seguidas, no perfil Recomposição → sugere **Ganho de massa**.
- Relação acima de 0,53 no perfil Ganho de massa → sugere voltar à **Recomposição**.
- Sempre com confirmação: **Concordo / Agora não**.

**6.6 Relatório de segunda**
Texto curto montado por modelos fixos (sem IA), com cinco linhas no máximo. Exemplo:

> Peso: 65,4 kg (−0,3 kg, −0,5%). Cintura: 90 cm (−1 cm). Força: supino e remada subiram. Adesão: 85% das refeições, 5 de 5 treinos. Ajuste: nenhum. Continue assim. Exercícios: continue com o mesmo treino.

Outro exemplo, quando a força cai:

> Força: 3 exercícios caíram pela 2ª semana. Ajuste: +150 kcal (+1 ovo no café, +2 colheres de arroz no almoço).

A linha **Exercícios** vem só da força: sem queda por 2 semanas seguidas → "continue com o mesmo treino"; com queda por 2 semanas → "sua força caiu. Mantenha o treino e veja o ajuste da dieta" (sem ajuste de calorias na semana, diz só "Mantenha o mesmo treino"). Sem treinos para comparar, a linha não aparece.

Os relatórios ficam salvos e aparecem em Progresso.

## 7. Modelo de dados

Tabelas de catálogo são compartilhadas (sem `user_id`); todas as tabelas com dados pessoais têm `user_id` obrigatório e índice nele. Esquema em `db/schema.ts` (Drizzle).

| Tabela | Tipo | Campos principais |
| --- | --- | --- |
| user, session, account | Login (Better Auth) | Gerenciadas pela biblioteca |
| passkey | Login (plugin `@better-auth/passkey`) | user_id, credential_id, public_key, counter, device_type, backed_up, transports, aaguid, name, created_at. Uma linha por celular com a digital ativada; só a chave pública fica no banco. Índices: user_id e credential_id (único) |
| profile | Pessoal | user_id, sex, birth_date, height_cm, activity_factor, goal (recomposition / muscle_gain), training_days, minutes_per_session, restrictions (knee, shoulder, lower_back), plate_weight_kg |
| exercise | Catálogo | id, slug, name_pt, instructions_pt, image_paths, primary_muscle, secondary_muscles, equipment, is_compound, knee_load, shoulder_load, rest_seconds |
| exercise_substitute | Catálogo | exercise_id, substitute_id, priority |
| user_equipment | Pessoal | user_id, equipment, available |
| training_plan | Pessoal | user_id, split, start_date, active |
| plan_day | Pessoal | plan_id, order, name (ex.: Superior) |
| plan_exercise | Pessoal | plan_day_id, exercise_id, order, sets, rep_min, rep_max |
| workout_session | Pessoal | user_id, plan_day_id, started_at, finished_at, duration_s |
| set_log | Pessoal | session_id, exercise_id, set_number, weight_kg, reps, effort (easy / on_point / hard) |
| food | Catálogo | id, name, taco_code, kcal_100g, protein_100g, carb_100g, fat_100g, group, protein_source |
| household_measure | Catálogo | food_id, label (ex.: colher de sopa), grams |
| meal_template | Pessoal | user_id, meal (breakfast / lunch / snack / dinner), version |
| meal_item | Pessoal | meal_template_id, food_id, measure_id, quantity |
| meal_log | Pessoal | user_id, date, meal, status (done = comida; changed = alimentos alterados, ainda não comida; skipped), items_override |
| progress_photo | Pessoal | id, user_id, month (AAAA-MM), taken_on, mime, data (bytea). Uma foto por usuário por mês; enviar de novo no mesmo mês substitui. Índice único (`user_id`, `month`) |
| body_measurement | Pessoal | user_id, date, weight_kg, waist_cm (opcional) |
| nutrition_target | Pessoal | user_id, valid_from, kcal, protein_g, fat_g, carb_g, reason |
| weekly_report | Pessoal | user_id, week_start, avg_weight, weight_change_pct, waist_change_cm, strength_trend, adherence_meals, adherence_workouts, adjustment_kcal, text |

**Convites e papéis:** a tabela `user` ganha os campos `role` (admin / user) e `status` (active / blocked). Nova tabela `invite`: id, token_hash, created_by, created_at, expires_at (created_at + 24 h), used_at, used_by, revoked_at. O token só existe no link; no banco fica apenas o hash.

**Índices obrigatórios** (criados na migration de cada tabela):

| Tabela | Índice |
| --- | --- |
| Todas as pessoais | `user_id` |
| body_measurement | único (`user_id`, `date`) |
| meal_log | único (`user_id`, `date`, `meal`) |
| workout_session | (`user_id`, `started_at`) |
| set_log | (`session_id`) e (`exercise_id`) |
| weekly_report | único (`user_id`, `week_start`) |
| nutrition_target | (`user_id`, `valid_from`) |
| plan_exercise | (`plan_day_id`, `order`) |
| invite | único (`token_hash`) |
| food | busca por nome sem acento (extensão `unaccent` + `pg_trgm`) |

**Registro de erros:** tabela `error_log` (somente sistema/admin): id, created_at, last_seen_at, count, level (error / warning), source (server / client), route, message, stack (cortado em 4 KB), user_id (opcional), resolved_at. Índice em (`resolved_at`, `last_seen_at`). Erros iguais (mesma mensagem e rota) somam no `count` em vez de criar linhas novas.

Datas gravadas em UTC e exibidas no fuso America/Sao_Paulo. A "semana" vai de segunda a domingo.

## 8. Etapas de criação do app

O app é construído em sete etapas, nesta ordem. Em cada etapa, a IA escreve o código e os testes juntos, roda tudo e só passa para a próxima quando os testes estão verdes, os checklists de segurança (9.4) e de velocidade (9.5) foram cumpridos e o app funciona no Vercel. Os testes de etapas anteriores continuam rodando sempre, para garantir que nada quebrou.

**Etapa 1 — Base e login**

- [ ] Projeto Next.js + TypeScript + Tailwind + shadcn/ui, tema escuro.
- [ ] Neon + Drizzle conectados; primeira migration.
- [ ] Better Auth com e-mail e senha; comando `create-admin`; área de Administração com convites e usuários (seção 3.8).
- [ ] Barra inferior com as 4 abas (telas vazias).
- [ ] Vitest, Playwright e GitHub Actions configurados; deploy no Vercel.

*Testes desta etapa:* Playwright — criar conta por link de convite, entrar e sair; cadastro sem convite, com convite expirado (mais de 24 h), já usado ou cancelado é recusado; usuário bloqueado não entra; só o administrador vê e acessa a Administração. CI rodando no GitHub Actions.

*Pronto quando:* dá para criar conta, entrar e sair no celular; o CI roda.

**Etapa 2 — Perfil e metas**

- [ ] Configuração inicial passos 1 a 4 (dados, restrições, rotina, recomendação de perfil).
- [ ] `lib/nutrition`: TMB, gasto total, calorias-alvo, proteína; `lib/progress`: relação cintura/altura.
- [ ] Tela Perfil para editar os dados.

*Testes desta etapa:* Vitest — TMB, gasto, calorias-alvo, proteína e relação cintura/altura com os valores do dono (seção 9.1). Playwright — passos 1 a 4 da configuração.

*Pronto quando:* o dono vê "Recomposição, ≈2.060 kcal, ≈104 g de proteína".

**Etapa 3 — Catálogo de exercícios e plano de treino**

- [ ] Script de seed que importa os exercícios escolhidos do Free Exercise DB, copia as imagens para `/public/exercises` e grava nome e instruções em português.
- [ ] Tags de articulação, substitutos e descanso por exercício.
- [ ] Passo 5 da configuração (equipamentos, com substituição na hora).
- [ ] Geração do plano pela seção 4 (divisão por dias, restrições, substitutos) e tela Plano.

*Testes desta etapa:* Vitest — restrição de joelho e ombro exclui exercícios de carga alta; equipamento ausente vira substituto com as mesmas séries; divisão correta para 3, 4 e 5 dias.

*Pronto quando:* o plano de 5 dias aparece com fotos, sem exercícios proibidos para joelho e ombro.

**Etapa 4 — Modo treino guiado**

- [ ] Tela Hoje com o treino do dia e o treino perdido levado adiante.
- [ ] Modo treino completo da seção 3.4 (Feito, esforço, cronômetro com vibração, próximo exercício, barra de progresso, Trocar).
- [ ] Progressão dupla da seção 4.5 preenchendo a carga sugerida.
- [ ] Tela sempre acesa (Wake Lock API).

*Testes desta etapa:* Vitest — regras de progressão e calibração do primeiro treino; treino não concluído continua no próximo dia. Playwright — fazer um treino inteiro no modo guiado em tela de celular.

*Pronto quando:* um treino inteiro é feito no celular, e o treino seguinte já vem com as cargas ajustadas.

**Etapa 5 — Dieta**

- [ ] Seed da TACO (cerca de 80 alimentos) e das medidas do IBGE.
- [ ] Passo 6 da configuração (registrar o dia atual).
- [ ] Algoritmo de ajuste da seção 5.3 e tela do cardápio com "o que mudou".
- [ ] Refeições na tela Hoje com ✓ Comi / Alterei; trocas por equivalente.

*Testes desta etapa:* Vitest — medida caseira → gramas → kcal e proteína; ajuste do cardápio aumenta primeiro o que a pessoa já come e respeita os limites. Playwright — registrar o café atual e marcar refeições.

*Pronto quando:* o café atual do dono (1 ovo, 1 pão de forma, 1 fruta, café com leite) é registrado e o app sugere as mudanças para bater 104 g de proteína.

**Etapa 6 — Acompanhamento e relatório**

- [ ] Registro semanal (domingo) de peso e cintura.
- [ ] Regras das seções 6.2 a 6.5, rodando na primeira abertura de segunda-feira.
- [ ] Relatório semanal e gráficos em Progresso.

*Testes desta etapa:* Vitest — todas as regras de ajuste e relatório da seção 9.1 (perda rápida, força caindo, poucos dados, adesão baixa, piso da TMB, troca de perfil).

*Pronto quando:* com dados de teste de 3 semanas, o relatório e o ajuste saem como previsto nas regras.

**Etapa 7 — PWA e acabamento**

- [ ] Manifest, ícone, service worker; instalável no Android.
- [ ] Revisão de usabilidade no celular (tamanho de botões, contraste, número de toques).
- [ ] Convidar o segundo usuário pelo link e testar o isolamento de dados.
- [ ] Registro de erros e tela de Erros do sistema na Administração.
- [ ] Backup: botão Baixar backup e comandos `backup` e `restore`.
- [ ] README.md completo (a cada etapa, a IA já atualiza a parte daquela etapa).

*Testes desta etapa:* Playwright — usuário B não vê nem altera dados do usuário A (por URL e por chamada direta); suíte completa de todas as etapas passando.

*Pronto quando:* o app abre pelo ícone em tela cheia e o amigo usa sem ver nada do dono.

## 9. Testes automatizados e CI

Toda alteração roda os testes; se algum falhar, o deploy em produção não acontece.

**9.1 Testes de regras (Vitest)** — obrigatórios para tudo em `lib/`. Casos mínimos:

- TMB do dono = 1.476 kcal (±1); gasto com fator 1,55 = 2.288; alvo de recomposição = 2.060; proteína = 104 g.
- Relação cintura/altura 91/165 = 0,55 → recomenda Recomposição; 82/165 → sugere Ganho de massa.
- Progressão: 3 séries no topo da faixa sem "Pesado" → avisa para subir um degrau; 2 séries abaixo do mínimo → avisa para descer; dentro da faixa → sem aviso. A série abre sempre com o último peso e repetições feitos.
- Primeiro treino: "Fácil" na série 1 → série 2 repete os números e avisa para subir a carga.
- Restrição de joelho → nenhum exercício com `knee_load = high` no plano.
- Equipamento ausente → entra o substituto, com o mesmo número de séries.
- Treino não concluído → continua sendo o treino do próximo dia de treino.
- Medida caseira → gramas → kcal e proteína batem com a TACO.
- Ajuste do cardápio: aumenta primeiro alimentos que a pessoa já come; respeita limites por refeição.
- Relatório: perda de 0,8% em 2 domingos seguidos → +150 kcal, e em um só → espera o próximo; força caindo 2 semanas → +150 kcal mesmo com peso bom; sem pesagem de domingo → sem ajuste; adesão de 60% → não corta calorias; calorias nunca abaixo da TMB.

**9.2 Testes de ponta a ponta (Playwright, viewport de celular)**

- Criar conta por convite, entrar, sair; convite expirado, usado, cancelado ou inexistente é recusado; usuário bloqueado não entra (nem com a digital); usuário comum não acessa a Administração.
- Ativar a digital no Perfil e entrar com ela; remover a digital; a pessoa B não vê nem remove a digital da pessoa A (leitor de digital virtual do Chromium).
- Fazer a configuração inicial completa.
- Fazer um treino inteiro no modo guiado.
- Marcar refeições e registrar peso.
- Usuário B não consegue ver nem alterar dados do usuário A (tentando por URL e por chamada direta ao servidor).

**9.3 GitHub Actions**
A cada push e pull request: instalar, `lint`, `typecheck`, Vitest, build e Playwright contra um branch de banco de teste no Neon. Deploy de produção no Vercel só a partir da branch `main` com todos os passos verdes.

**9.4 Verificação de segurança (em toda etapa)**

Nenhuma etapa está pronta sem passar por este checklist. A IA verifica cada item, corrige o que falhar e só então faz o commit.

1. **Segredos fora do GitHub:** desde o primeiro commit, `.gitignore` inclui `.env*` (só `.env.example`, sem valores, vai para o repositório). O **gitleaks** roda antes de cada commit (husky) e no CI, e bloqueia qualquer senha, chave ou connection string.
2. **Se um segredo vazar num commit:** trocar na hora a senha do banco no Neon e o `BETTER_AUTH_SECRET`. Apagar o commit não basta, porque o histórico fica.
3. **Isolamento de dados:** toda Server Action e Route Handler verifica a sessão e filtra por `user_id` no servidor. Existe teste tentando ler e alterar dados de outro usuário.
4. **Entrada validada:** todo dado que chega ao servidor passa por Zod. Consultas só pelo Drizzle, nunca SQL montado com texto.
5. **Login:** senhas com hash (Better Auth), limite de tentativas no login e no cadastro, cookies `httpOnly` e `secure`. **Digital (passkey):** a chave privada nunca sai do celular e o servidor guarda só a chave pública; a verificação da digital (ou do bloqueio de tela) é sempre exigida; a conta bloqueada não abre sessão por digital (a mesma trava da senha) e há limite de tentativas nas chamadas de login por digital; só o dono vê e remove as próprias digitais; a mensagem de erro é uma só, sem revelar se a conta existe ou está bloqueada. A digital pertence ao endereço do site (`BETTER_AUTH_URL`): se o endereço mudar, é preciso cadastrar de novo.
6. **Convites:** token aleatório longo, guardado só como hash, uso único, 24 horas.
7. **Administração:** toda ação de admin checa `role = admin` no servidor.
8. **Cabeçalhos de segurança** no `next.config`: Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy.
9. **Erros:** o usuário nunca vê detalhes internos (stack trace, SQL, nomes de tabela).
10. **Dependências:** `npm audit --audit-level=high` no CI e Dependabot ligado no GitHub.

No fim de cada etapa, pedir à IA: "Revise a segurança desta etapa pelo checklist 9.4 e corrija tudo antes do commit."

**9.5 Verificação de velocidade e usabilidade (em toda etapa)**

Metas, medidas num celular Android em 4G:

| O quê | Meta |
| --- | --- |
| Abrir a tela Hoje | menos de 1,5 s |
| Resposta a um toque (Feito, ✓ Comi, Salvar peso) | imediata, menos de 100 ms |
| Consulta ao banco | menos de 100 ms |
| Lighthouse mobile (desempenho e acessibilidade) | 90 ou mais |

Como chegar lá:

1. **Mesma região:** banco no Neon em São Paulo (AWS sa-east-1) e funções do Vercel na mesma região (`gru1`).
2. **Driver certo:** `@neondatabase/serverless` com a connection string de pooling. O banco gratuito dorme após 5 min parado; a primeira consulta depois disso demora um pouco mais, e isso é aceitável.
3. **Uma ida ao servidor por tela:** a tela Hoje busca peso, treino e refeições numa única chamada. Nada de consulta dentro de laço (N+1); buscar só as colunas usadas.
4. **Índices** da seção 7 em todas as tabelas. Antes do commit, conferir com `EXPLAIN` as consultas das telas principais.
5. **Pouco JavaScript no celular:** Server Components por padrão; código no navegador só onde há interação (modo treino, botões).
6. **Resposta otimista:** ao tocar Feito, ✓ Comi ou Salvar, a tela muda na hora e grava em segundo plano.
7. **Internet ruim na academia:** as séries do treino ficam numa fila no celular e são enviadas quando a conexão volta. Nada se perde.
8. **Imagens leves:** fotos dos exercícios convertidas para WebP e reduzidas no seed, carregadas com `next/image`; a foto do próximo exercício é pré-carregada.
9. **Usabilidade:** cada ação comum em no máximo 2 toques, botões de 48 px ou mais, contraste alto, sem rolagem lateral.

No fim de cada etapa, pedir à IA: "Confira a velocidade e a usabilidade desta etapa pelo checklist 9.5."

## 10. Instruções para a IA e referências

**10.1 Arquivo CLAUDE.md** — criar na raiz do projeto (o Cursor também lê; pode copiar para `.cursorrules`). Colar este documento inteiro em `docs/escopo.md` e o bloco abaixo em `CLAUDE.md`:

```markdown
# App de Treino e Dieta

App particular (2 usuários no máximo). Escopo completo em docs/escopo.md — siga-o à risca.

## Regras inegociáveis
- Não invente regras de treino ou dieta. Todo número vem de docs/escopo.md (seções 4, 5 e 6).
  Se algo não estiver definido lá, PERGUNTE antes de implementar.
- Stack fixa: Next.js (App Router) + TypeScript, Neon Postgres, Drizzle, Better Auth,
  Tailwind + shadcn/ui, Vitest, Playwright. Não troque nem adicione bibliotecas sem perguntar.
- Nada de pagamentos, planos ou recursos comerciais.
- Toda consulta a dados pessoais filtra por user_id da sessão, no servidor.
- Segredos só em variáveis de ambiente. Nunca commitar .env; gitleaks bloqueia commits com segredos.
- Antes de implementar, pense em qualidade, segurança e velocidade. Ao fim de cada etapa, cumpra os checklists 9.4 (segurança) e 9.5 (velocidade e usabilidade) antes do commit.
- Toda tabela nova vem com os índices da seção 7.
- Siga a organização de pastas da seção 2: uma responsabilidade por arquivo, nada de arquivo gigante
  (mais de ~200 linhas → dividir). Tela não acessa banco; regra de cálculo só em lib/.
- Ao fim de cada etapa, atualize o README.md. Erros vão para error_log, sem dados sensíveis.
- Cadastro só por convite (link de uso único, expira em 24 h). Administração só para role=admin, checada no servidor.
- Regras de cálculo ficam em lib/ como funções puras, sem acesso a banco, com testes Vitest.
- Mobile first: botões grandes, tema escuro, mínimo de toques. Teste em viewport de celular.
- Trabalhe uma etapa por vez (seção 8). Escreva os testes junto com o código.
  Ao terminar: rode lint, typecheck, testes e build.
- Textos da interface em português do Brasil.
```

**10.2 Como pedir para a IA, etapa por etapa:** "Leia CLAUDE.md e docs/escopo.md. Implemente a Etapa N, com os testes desta etapa. Não comece a etapa seguinte."

**10.3 Transparência sobre as regras**
Os valores de frequência, volume, repetições, esforço, descanso, proteína, fórmula de calorias e ritmo de perda vêm dos estudos abaixo. Já os passos de 100 a 150 kcal, o prazo de 2 semanas e o corte de 70% de adesão são convenções práticas conservadoras, usadas por treinadores para aplicar esses estudos; ficam isolados em `lib/progress/config.ts` para ajuste fácil.

**10.4 Referências**

*Treino*

- Schoenfeld, Ogborn e Krieger (2016). Frequência de treino e hipertrofia — meta-análise. *Sports Medicine*. → 2x por semana por músculo.
- Schoenfeld, Ogborn e Krieger (2017). Dose-resposta entre volume semanal e hipertrofia. *Journal of Sports Sciences*. → 10+ séries semanais.
- Schoenfeld, Grgic, Ogborn e Krieger (2017). Cargas baixas × altas — meta-análise. *Journal of Strength and Conditioning Research*. → hipertrofia parecida numa faixa ampla de repetições, perto da falha.
- Refalo et al. (2023). Proximidade da falha e hipertrofia — meta-análise. *Sports Medicine*. → parar 1–3 repetições antes da falha.
- Zourdos et al. (2016). Escala de esforço por repetições na reserva (RIR). *Journal of Strength and Conditioning Research*. → botões Fácil / No ponto / Pesado.
- Schoenfeld et al. (2016). Intervalos de descanso mais longos em homens treinados. *Journal of Strength and Conditioning Research*; e Singer et al. (2024), meta-análise bayesiana sobre descanso, *Frontiers in Sports and Active Living*. → 90 s a 2 min.
- Wilson et al. (2012). Treino concorrente — meta-análise. *Journal of Strength and Conditioning Research*. → corrida interfere mais que outros tipos de cardio.
- Epley (1985). Fórmula de força estimada.
- American College of Sports Medicine (2026). Position Stand: Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews (137 revisões sistemáticas). *Medicine & Science in Sports & Exercise*, 58(4), 851-872. → 2 ou mais dias por semana por grupo muscular; falha muscular, tipo de equipamento e periodização complexa sem efeito consistente. *(Lido pelo resumo; o texto completo não foi acessado.)*
- Schoenfeld et al. (2022). Revisão sistemática dos efeitos de diferentes volumes de treino na hipertrofia (PubMed 35291645). → faixa de 12 a 20 séries semanais por músculo como referência. *(Lido pelo resumo.)*
- Gentil, Fisher e Steele (2016). Efeitos agudos e adaptações crônicas de exercícios de uma e de várias articulações. *Sports Medicine*. → exercícios de várias articulações bastam para a maioria dos casos.
- Kassiano et al. (2022). Variar exercícios de resistência dá mais hipertrofia e força? Revisão sistemática. *Journal of Strength and Conditioning Research*. → exercícios redundantes e rodízio excessivo podem atrapalhar.

*Dieta e acompanhamento*

- Mifflin, St Jeor et al. (1990). Equação de gasto em repouso. *American Journal of Clinical Nutrition*.
- Morton et al. (2018). Proteína e ganho de massa — meta-análise. *British Journal of Sports Medicine*. → 1,6 g/kg/dia.
- Schoenfeld e Aragon (2018). Quanta proteína por refeição. *Journal of the International Society of Sports Nutrition*. → ~0,4 g/kg em 4+ refeições.
- Helms, Aragon e Fitschen (2014). Recomendações de nutrição para preservar músculo no déficit. *Journal of the International Society of Sports Nutrition*. → perda lenta preserva massa.
- Iraki et al. (2019). Nutrição na fase de ganho de massa. *Sports*. → ganho de 0,25–0,5% por semana.
- Ashwell, Gunn e Gibson (2012). Relação cintura/altura como marcador de risco — meta-análise. *Obesity Reviews*. → meta de 0,5.
- NEPA/Unicamp (2011). Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição.
- IBGE (2011). Pesquisa de Orçamentos Familiares 2008–2009: Tabela de Medidas Referidas para os Alimentos Consumidos no Brasil.

*Ferramentas*

- [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) — exercícios e imagens em domínio público.
- [Neon — limites do plano gratuito](https://neon.com/faqs/free-plan-limits-and-quotas)
