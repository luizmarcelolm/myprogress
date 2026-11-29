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
