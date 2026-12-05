# Arquitetura e ordem de construção

Plano técnico da fase 1 (MVP). O escopo, os requisitos (RF/RNF) e a projeção financeira estão em
[gestao-estoque-documentacao-projecao.md](gestao-estoque-documentacao-projecao.md). Quando os dois
divergirem no escopo, vale a documentação do produto; este arquivo diz **como** e **em que ordem**.

## Sumário

1. [Situação atual](#1-situação-atual)
2. [Visão da arquitetura](#2-visão-da-arquitetura)
3. [Estrutura de pastas](#3-estrutura-de-pastas)
4. [Acesso: estabelecimentos, perfis e suporte](#4-acesso-estabelecimentos-perfis-e-suporte)
5. [Modelo de dados](#5-modelo-de-dados)
6. [Fluxos principais](#6-fluxos-principais)
7. [Segurança, LGPD e requisitos não funcionais](#7-segurança-lgpd-e-requisitos-não-funcionais)
8. [Ambientes e publicação](#8-ambientes-e-publicação)
9. [Ordem de construção](#9-ordem-de-construção)
10. [Rastreabilidade dos requisitos](#10-rastreabilidade-dos-requisitos)
11. [Testes e critério de pronto](#11-testes-e-critério-de-pronto)
12. [Pontos a confirmar e riscos](#12-pontos-a-confirmar-e-riscos)

---

## 1. Situação atual

| Item | Situação |
|---|---|
| Estrutura de pastas e configuração | Pronta |
| Banco: tabelas, permissões, histórico imutável, saldo, aprovação, suporte | Migrations escritas e testadas em Postgres embarcado (PGlite). **Ainda não aplicadas num projeto Supabase real** |
| Bibliotecas base: permissões, formatação pt-BR, link wa.me, token de cotação, clientes Supabase | Prontas, com testes |
| Telas | Apenas páginas provisórias que indicam a etapa e os requisitos |
| PWA | Manifesto e ícones provisórios |
| Projetos Supabase, Vercel e Resend | A criar (Etapa 1) |

## 2. Visão da arquitetura

```mermaid
flowchart LR
  G["Gestor / Equipe<br/>(PWA)"] -->|HTTPS| N["Next.js na Vercel"]
  S["Suporte<br/>(desenvolvedores, 2º fator)"] -->|HTTPS| N
  F["Fornecedor<br/>(link com token)"] -->|HTTPS| N
  N -->|"sessão do usuário (RLS vale)"| DB[("Supabase<br/>Postgres + Auth")]
  N -->|"chave secreta: só link do fornecedor,<br/>convites e demonstração"| DB
  N --> R["Resend (e-mail)"]
  G -.->|"abre conversa"| W["WhatsApp (wa.me)"]
```

Princípios:

1. **O banco é a autoridade.** Permissão, isolamento entre clientes, saldo e histórico são garantidos
   no Postgres. A interface só reflete essas regras (RNF05).
2. **Um só código** para celular, tablet e notebook (RF01, RF04).
3. **Sem servidor próprio.** Serviços gerenciados cobrem login, banco, backup e hospedagem.
4. **Organização por assunto.** Cada módulo em `src/features` pode ser construído e revisado sozinho.

| Camada | Escolha | Origem da decisão |
|---|---|---|
| Interface e servidor | Next.js 16 (App Router), React 19, TypeScript | Documentação |
| Estilo e componentes | Tailwind CSS 4 e shadcn/ui | Confirmada em 04/12/2026 |
| Banco e login | Supabase (PostgreSQL, Auth, RLS) | Documentação |
| Hospedagem | Vercel | Documentação |
| E-mail | Resend | Documentação (sugestão) |
| Validação | Zod | Escolha técnica |
| Testes | Vitest, PGlite (banco) e Playwright (telas) | Escolha técnica |

## 3. Estrutura de pastas

```
├─ app/                      Rotas (só montam a tela a partir dos módulos)
│  ├─ (auth)/                login, recuperar-senha, redefinir-senha
│  ├─ (app)/                 área do estabelecimento
│  │  ├─ page.tsx            início
│  │  ├─ estoque/            lista, [produtoId], movimentar
│  │  ├─ produtos/  fornecedores/  alertas/  solicitacoes/
│  │  ├─ cotacoes/           lista e [cotacaoId] (comparativo)
│  │  ├─ pedidos/  historico/  financeiro/  usuarios/  demo/
│  ├─ (suporte)/suporte/     área dos desenvolvedores
│  ├─ cotacao/[token]/       pública: resposta do fornecedor
│  ├─ layout.tsx  manifest.ts  globals.css
├─ proxy.ts                  renova a sessão e barra visitantes (antigo middleware)
├─ src/
│  ├─ features/              auth, suporte, produtos, fornecedores, estoque, historico, alertas,
│  │                         solicitacoes, cotacoes, pedidos, painel, usuarios, demo
│  ├─ components/            componentes compartilhados; ui/ no padrão shadcn
│  └─ lib/                   supabase/, permissions/, format/, whatsapp/, email/, env.ts
├─ supabase/
│  ├─ migrations/            esquema, funções e triggers, permissões
│  ├─ tests/                 testes de permissão do banco
│  ├─ seed/                  dados da demonstração (Etapa 7)
│  └─ config.toml
├─ tests/e2e/                Playwright em celular, tablet e notebook
├─ public/icons/             ícones do PWA
├─ docs/                     este plano, documentação do produto, adr/, roteiro
└─ .github/workflows/ci.yml  lint, tipos, testes e build
```

Convenções:

- Nomes de domínio em português, iguais aos da documentação.
- Cada módulo usa `actions.ts` (gravação), `queries.ts` (leitura), `schemas.ts`, `components/` e
  `types.ts`, criados quando a etapa começa. Ver [src/features/README.md](../src/features/README.md).
- Mudança no banco é sempre uma **nova** migration. Migration já aplicada não se edita.

## 4. Acesso: estabelecimentos, perfis e suporte

### 4.1 Um login, um estabelecimento

Cada pessoa tem o próprio e-mail e senha, ligado a **um único** estabelecimento. Todos usam o mesmo
endereço; o sistema descobre o estabelecimento pelo login e abre o painel dele. Um restaurante tem
quantos usuários precisar (Gestor e Equipe). Não há cadastro aberto: usuários entram por convite.

```mermaid
flowchart TD
  L[Login] --> Q{Quem é?}
  Q -->|está em usuario, ativo| P{Perfil}
  Q -->|está em suporte_plataforma| M[Exige 2º fator] --> SU[Painel de suporte]
  Q -->|nenhum dos dois, ou desativado| X[Sem acesso]
  P -->|gestor| PG[Painel do estabelecimento]
  P -->|equipe| PE[Estoque e alertas, sem valores]
```

### 4.2 Perfis

| Ação | Gestor | Equipe | Fornecedor | Suporte (em sessão) |
|---|---|---|---|---|
| Consultar estoque e alertas | Sim | Sim | Não | Sim |
| Registrar entrada, saída e contagem | Sim | Sim | Não | Sim |
| Ver custos, preços e valor do estoque | Sim | Não | Não | Sim |
| Cadastrar produtos e fornecedores | Sim | Não | Não | Sim |
| Solicitar reposição | Sim | Sim | Não | Sim |
| Enviar cotação e comparar | Sim | Não | Não | Sim |
| **Aprovar pedido de compra** | Sim | Não | Não | **Não** |
| Ver histórico e painel financeiro | Sim | Não | Não | Sim |
| Gerenciar usuários | Sim | Não | Não | Sim |
| Responder cotação por link | Não | Não | Sim | Não |

### 4.3 Acesso de manutenção dos desenvolvedores

O objetivo é dar manutenção nos clientes com facilidade sem abrir mão do isolamento (RNF06).

1. O desenvolvedor entra com a própria conta, cadastrada em `suporte_plataforma`, com 2º fator.
2. O painel `/suporte` lista os estabelecimentos (só o nome e a situação).
3. Ao escolher um, informa o motivo. Isso abre uma `sessao_suporte` de **4 horas** para aquele cliente.
4. Dentro da sessão, vê e corrige os dados do cliente. Não aprova compras.
5. Tudo fica registrado: a sessão, o motivo e cada alteração (`via_suporte`). O gestor pode consultar.

Esse mesmo caminho atende o **cadastro assistido** da semana 1 da implantação.

Criar uma conta de suporte (feito uma vez, no editor SQL do Supabase, depois de criar o usuário no Auth):

```sql
insert into public.suporte_plataforma (usuario_id, nome)
values ('<id do usuário no Auth>', '<nome>');
```

Nunca compartilhar uma conta de suporte entre pessoas: o registro perde o sentido.

## 5. Modelo de dados

```mermaid
erDiagram
  estabelecimento ||--o{ usuario : tem
  estabelecimento ||--o{ produto : tem
  estabelecimento ||--o{ fornecedor : tem
  categoria ||--o{ produto : agrupa
  produto ||--o| produto_custo : "valor (só gestor)"
  produto ||--o{ produto_fornecedor : ""
  fornecedor ||--o{ produto_fornecedor : ""
  produto ||--o{ movimentacao : registra
  produto ||--o{ solicitacao_reposicao : ""
  cotacao ||--o{ item_cotacao : contem
  cotacao ||--o{ cotacao_fornecedor : "link por fornecedor"
  fornecedor ||--o{ cotacao_fornecedor : recebe
  cotacao_fornecedor ||--o| resposta_fornecedor : ""
  resposta_fornecedor ||--o{ item_resposta : ""
  item_cotacao ||--o{ item_resposta : ""
  cotacao ||--o{ pedido : origina
  pedido ||--o{ item_pedido : contem
  pedido ||--o| aprovacao : decidido
  pedido ||--o{ preco_pago : gera
  estabelecimento ||--o{ log_auditoria : ""
  estabelecimento ||--o{ sessao_suporte : ""
```

| Grupo | Tabelas | Quem lê |
|---|---|---|
| Acesso | `estabelecimento`, `usuario`, `convite_usuario` | Próprio usuário; Gestor |
| Suporte | `suporte_plataforma`, `sessao_suporte` | Suporte; Gestor vê as sessões da própria conta |
| Estoque | `categoria`, `produto`, `produto_em_alerta` (visão), `solicitacao_reposicao` | Gestor e Equipe |
| Valores | `produto_custo`, `fornecedor`, `produto_fornecedor`, `preco_pago` | Gestor |
| Compras | `cotacao`, `item_cotacao`, `cotacao_fornecedor`, `resposta_fornecedor`, `item_resposta`, `pedido`, `item_pedido`, `aprovacao` | Gestor |
| Histórico | `movimentacao`, `log_auditoria` | Gestor (Equipe apenas insere movimentação) |

Acréscimos em relação à lista de entidades da documentação: `solicitacao_reposicao` (RF16),
`convite_usuario` (RF23), `preco_pago` (RF10), `log_auditoria` (RF09), `produto_custo` (RF22),
`cotacao_fornecedor` (RF13, RF14), `suporte_plataforma` e `sessao_suporte`. "Perfil" é um tipo
(`gestor`, `equipe`), não uma tabela.

Regras garantidas pelo banco:

| Regra | Como |
|---|---|
| Um cliente não alcança dados de outro | RLS em todas as tabelas e chaves estrangeiras compostas com `estabelecimento_id` |
| Equipe não recebe valores em reais | Valores ficam em tabelas que só o Gestor lê |
| Saldo sempre bate com o histórico | `estoque_atual` não é editável; um trigger o atualiza a cada movimentação, com trava de linha |
| Estoque não fica negativo | O trigger recusa a saída |
| Histórico não se edita nem se apaga | Trigger bloqueia `UPDATE`, `DELETE` e `TRUNCATE` em `movimentacao`, `preco_pago`, `aprovacao` e `log_auditoria` |
| Só o Gestor do cliente aprova | Política e trigger em `aprovacao`; itens congelam após a decisão |
| Link do fornecedor vale 7 dias | `expira_em` definido pelo banco, sem permissão de alteração pela API |

**Estoque inicial:** o produto nasce com saldo zero. O estoque informado no cadastro (RF05) é gravado
como a primeira movimentação de entrada, para constar no histórico.

## 6. Fluxos principais

```mermaid
flowchart LR
  A[Saída ou contagem] --> B{"Saldo ≤ mínimo?"}
  B -->|sim| C[Alerta]
  C --> D[Equipe solicita reposição]
  C --> E[Gestor gera cotação]
  D --> E
  E --> F[Envio: link, e-mail, wa.me]
  F --> G[Fornecedor responde pelo link]
  G --> H[Comparativo]
  H --> I[Pedido e aprovação do gestor]
  I --> J[Recebimento]
  J --> K[Estoque, preço pago e painel atualizados]
```

| Fluxo | Passos técnicos |
|---|---|
| Movimentação | Server Action valida com Zod → `insert` em `movimentacao` com a sessão do usuário → trigger calcula o saldo → telas revalidadas |
| Contagem (RF03) | Função `registrar_contagem(produto, quantidade)`; o banco lança o ajuste pela diferença |
| Alerta (RF11) | Visão `produto_em_alerta`; contador visível na navegação |
| Geração de cotação (RF12) | A partir dos alertas, usando os vínculos produto-fornecedor; quantidades editáveis antes do envio |
| Envio (RF13) | Um token por fornecedor (`gerarTokenCotacao`); o banco guarda só o hash. O link vai por cópia, e-mail ou wa.me |
| Resposta (RF14) | `/cotacao/[token]` → servidor calcula o hash, confere validade e se já foi respondida, e devolve **somente os itens daquele fornecedor** → grava a resposta numa transação |
| Comparativo (RF15) | Por item: preço, prazo, frete e pedido mínimo; destaque para o menor preço; aviso quando o pedido mínimo não é atingido |
| Pedido e aprovação (RF16) | Um pedido por fornecedor escolhido; aprovação grava `aprovacao` e muda o status |
| Recebimento | Função `receber_pedido` (a criar na Etapa 5): movimentações de entrada, `preco_pago`, custo do produto e status, tudo ou nada |

## 7. Segurança, LGPD e requisitos não funcionais

| Requisito | Como será atendido |
|---|---|
| RNF01 navegadores e aparelhos | Playwright com Chrome, Safari móvel, tablet e notebook; conferência em aparelho real antes de entregar |
| RNF02 banco real | Todas as telas leem do Supabase; a demonstração usa dados fictícios gravados no banco |
| RNF03 ponta a ponta | O [roteiro da demonstração](roteiro-demonstracao.md) vira teste automatizado na Etapa 7 |
| RNF04 senhas e HTTPS | Supabase Auth guarda o hash; Vercel serve somente HTTPS |
| RNF05 permissão no servidor | RLS, permissões por coluna e triggers; `proxy.ts` é só a primeira barreira |
| RNF06 isolamento | Seção 5; testado em `supabase/tests` |
| RNF07 sigilo de preço | A rota pública consulta só a linha do token; fornecedor não tem conta nem acesso à API do banco |
| RNF08 backup | Backup diário do Supabase Pro; **testar uma restauração** antes dos pilotos |
| RNF09 3 s em 4G | Supabase e funções da Vercel em São Paulo; renderização no servidor; medir com Lighthouse |
| RNF10 pt-BR | `src/lib/format` |

Cuidados obrigatórios:

- `SUPABASE_SECRET_KEY` ignora a RLS. Só no servidor, por `src/lib/supabase/admin.ts`.
- Toda Server Action valida a entrada e age com a sessão do usuário, salvo os três casos da chave secreta.
- Rota pública: limitar tentativas por IP e não revelar se um token existiu.
- Toda tabela nova precisa de RLS e de `grant` explícito. O teste "toda tabela pública tem RLS ligada" cobre a primeira parte.
- **LGPD:** os termos de uso precisam informar que a equipe de suporte acessa os dados para
  implantação e manutenção, com registro. Dados pessoais armazenados: nome e e-mail de usuários e
  contatos de fornecedores.

## 8. Ambientes e publicação

| Ambiente | Banco | Aplicação | Dados |
|---|---|---|---|
| Desenvolvimento | Supabase local (exige Docker) ou projeto gratuito | `npm run dev` | De teste |
| Prévia | Projeto de desenvolvimento | Vercel Preview, por pull request | De teste |
| Demonstração | Projeto Supabase de demonstração | Deploy próprio na Vercel | Padaria fictícia |
| Produção | Supabase Pro | Vercel (branch `main`) | Clientes |

Prévias nunca apontam para o banco de produção. Produção e demonstração já estão no custo fixo da
projeção; o projeto de desenvolvimento pode ser local ou gratuito.

Fluxo de código: branch por tarefa → pull request → CI (lint, tipos, testes, build) → `main`.
Migrations vão com `supabase db push`, primeiro no desenvolvimento, depois demonstração e produção.

Configuração no painel do Supabase (o `config.toml` só vale localmente): região São Paulo, cadastro
aberto **desligado**, TOTP ligado, SMTP do Resend e URLs de redirecionamento.

## 9. Ordem de construção

As horas dividem as **310 h de desenvolvimento** da projeção. São uma estimativa deste plano, a ser
revista ao fim de cada etapa.

| Etapa | Entrega | Horas | Depende de | Janela proposta |
|---|---|---|---|---|
| 0 | Validação (60 h, fora das 310 h) | (60) | — | Mês 1 |
| 1 | Fundação | 16 | — | Mês 2 |
| 2 | Dados e acesso | 54 | 1 | Mês 2 |
| 3 | Cadastros e estoque | 70 | 2 | Meses 2 e 3 |
| 4 | Alertas e painel de estoque | 30 | 3 | Mês 3 |
| 5 | Cotação, aprovação e recebimento | 84 | 4 | Meses 3 e 4 |
| 6 | Financeiro e usuários | 36 | 5 | Mês 4 |
| 7 | Demonstração e entrega | 20 | 6 | Mês 4 |
| Piloto | 5 clientes, 30 dias | — | 7 | Meses 4 e 5 |

A projeção prevê os pilotos no mês 4. A janela acima pede cerca de 100 h de desenvolvimento por mês;
se a capacidade for menor, os pilotos atrasam ou os itens desejáveis (RF19, RF23, RF25) saem.

### Etapa 0: validação

- [ ] Entrevistas com padarias, restaurantes e cafeterias da região.
- [ ] Protótipo navegável das telas de estoque (celular) e comparativo (notebook).
- [ ] Planilha-modelo para o cadastro assistido.
- [ ] Confirmar os pontos da seção 12.

**Pronto quando:** 5 candidatos a piloto e o fluxo validado com pelo menos 3 deles.

### Etapa 1: fundação

- [x] Estrutura de pastas, configuração, CI e testes base.
- [x] Migrations iniciais.
- [ ] Criar projetos Supabase (desenvolvimento, demonstração, produção) e aplicar as migrations.
- [ ] Criar o projeto na Vercel e configurar as variáveis de `.env.example`.
- [ ] Conta no Resend e domínio verificado.
- [ ] Gerar os tipos TypeScript do banco (`supabase gen types`) e ligá-los aos clientes.
- [ ] Inicializar os componentes shadcn usados (campo, formulário, diálogo, tabela, aviso).

**Pronto quando:** a página de login abre por HTTPS numa prévia e a CI está verde.

### Etapa 2: dados e acesso

- [ ] Conferir as migrations no Supabase real e repetir os cenários de permissão nele.
- [ ] Login, saída, recuperação e redefinição de senha (RF20).
- [ ] Identificar estabelecimento e perfil no servidor; navegação responsiva por perfil (RF01, RF02, RF21, RF22).
- [ ] Bloqueio de rotas por perfil nos layouts.
- [ ] Segundo fator e painel de suporte: listar, abrir e encerrar sessão, criar estabelecimento.
- [ ] Convite do primeiro gestor pelo servidor.
- [ ] Faixa visível enquanto o suporte estiver dentro de um cliente.

**Pronto quando:** dois clientes de teste entram pelo mesmo endereço e cada um só vê os próprios dados;
o suporte só vê dados com sessão aberta.

### Etapa 3: cadastros e estoque

- [ ] Categorias, produtos e custo (RF05).
- [ ] Fornecedores (RF06) e vínculo produto-fornecedor (RF07).
- [ ] Estoque inicial como primeira movimentação.
- [ ] Lista de estoque e movimentação pelo celular: entrada, saída, ajuste (RF08).
- [ ] Contagem pelo celular (RF03).
- [ ] Tela de histórico: movimentações e alterações (RF09).
- [ ] Primeira versão do seed da padaria, para testar com dados realistas.

**Pronto quando:** uma equipe lança uma contagem completa pelo celular e o gestor vê quem fez o quê.

### Etapa 4: alertas e painel de estoque

- [ ] Lista de alertas e contador na navegação (RF11).
- [ ] Solicitação de reposição pela equipe e resposta do gestor (RF16, parte da equipe).
- [ ] Painel: valor total em estoque e itens em alerta (RF17).

**Pronto quando:** os passos 1 a 3 do roteiro funcionam.

### Etapa 5: cotação, aprovação e recebimento

- [ ] Migration: funções do link público (`obter_cotacao_publica`, `responder_cotacao_publica`),
      renovação de link, edição de cotação em rascunho, `receber_pedido` e cancelamento de pedido.
- [ ] Gerar cotação a partir dos alertas (RF12).
- [ ] Envio por link, e-mail e wa.me (RF13).
- [ ] Página do fornecedor, sem conta, pensada para celular (RF14, RNF07), com limite de tentativas.
- [ ] Comparativo por item (RF15).
- [ ] Pedido e aprovação (RF16).
- [ ] Recebimento e histórico de preços (RF10).

**Pronto quando:** os passos 5 a 8 do roteiro funcionam, e um link vencido ou já respondido é recusado.

### Etapa 6: financeiro e usuários

- [ ] Gasto por período e por categoria (RF18).
- [ ] Economia obtida com o menor orçamento (RF19, desejável).
- [ ] Convidar e desativar usuários (RF23, desejável).

**Pronto quando:** os números do painel conferem com `preco_pago` num conjunto de dados conhecido.

### Etapa 7: demonstração e entrega

- [ ] Seed completo da padaria fictícia (RF24).
- [ ] Botão de restauração (RF25), com migration que permita apagar histórico **apenas** de `eh_demo`.
- [ ] Ícones definitivos; testar instalação na tela inicial no Android e no iOS (RF04).
- [ ] Roteiro de 10 passos automatizado no Playwright.
- [ ] Medição em 4G (RNF09), teste de restauração de backup (RNF08) e revisão de segurança.
- [ ] Termos de uso e política de privacidade.

**Pronto quando:** os 22 requisitos essenciais funcionam no roteiro, no celular e no notebook.

### Piloto

Para cada cliente: diagnóstico (semana 0), cadastro assistido pelo painel de suporte (semana 1),
treinamento (semana 1), contato semanal (semanas 2 a 4) e revisão de 30 dias.

## 10. Rastreabilidade dos requisitos

| Requisitos | Etapa | Módulo ou local |
|---|---|---|
| RF01, RF02 | 2 em diante | `components/`, layouts |
| RF03, RF08 | 3 | `features/estoque` |
| RF04 | 1 e 7 | `app/manifest.ts` |
| RF05 | 3 | `features/produtos` |
| RF06, RF07 | 3 | `features/fornecedores`, `features/produtos` |
| RF09 | 3 | `features/historico` (garantia já no banco) |
| RF10 | 5 | `features/pedidos`, `features/historico` |
| RF11 | 4 | `features/alertas` |
| RF12 a RF15 | 5 | `features/cotacoes` |
| RF16 | 4 (pedir) e 5 (aprovar) | `features/solicitacoes`, `features/pedidos` |
| RF17 | 4 | `features/painel` |
| RF18, RF19 | 6 | `features/painel` |
| RF20 a RF22 | 2 | `features/auth` |
| RF23 | 6 | `features/usuarios` |
| RF24, RF25 | 7 | `features/demo`, `supabase/seed` |
| RF26 | Fase 2 | — |

## 11. Testes e critério de pronto

| Nível | O que cobre | Comando |
|---|---|---|
| Unidade | Regras puras: permissões, formatação, token, wa.me | `npm test` |
| Banco | Isolamento, perfis, saldo, histórico, aprovação, suporte | `npm test` |
| Telas | Fluxos em celular, tablet e notebook | `npm run test:e2e` (instalar antes: `npx playwright install`) |

O teste de banco usa um Postgres embarcado com uma imitação mínima do Supabase
(`supabase/tests/ambiente-supabase.sql`). Ele não substitui a conferência num projeto real.

Uma tarefa está pronta quando:

1. o requisito tem teste;
2. se tocou o banco, há teste do que cada perfil **não** consegue fazer;
3. a tela foi conferida no celular, no tablet e no notebook;
4. a CI está verde.

## 12. Pontos a confirmar e riscos

**Propostas deste plano que valem uma confirmação**

| Ponto | Proposta |
|---|---|
| Sessão de suporte | 4 horas, com motivo e 2º fator; suporte não aprova compras |
| Cálculo da economia (RF19) | Por item comprado: (média dos preços recebidos − preço escolhido) × quantidade |
| Custo do produto | Atualizado para o último preço pago no recebimento |
| Valor do estoque (RF17) | Soma de saldo × custo atual |
| Recebimento | Feito pelo Gestor; se a Equipe for receber, criar tela sem valores |
| Funcionamento offline | Fora da fase 1; o PWA é instalável, mas exige conexão |

**Riscos**

| Risco | Mitigação |
|---|---|
| Vazamento entre clientes | Regras no banco e testes a cada mudança |
| Conta de suporte comprometida alcança todos os clientes | 2º fator, sessão curta, uma conta por pessoa, revisão periódica do registro |
| E-mail de cotação cair no spam | Domínio verificado (SPF, DKIM, DMARC); link e wa.me como alternativa |
| Cadastro inicial demorado estourar as 6 h previstas | Planilha-modelo na Etapa 0; avaliar importação |
| Suporte acima de 1,5 h por cliente (premissa financeira) | Painel de suporte simples e registro do tempo por atendimento |
| Prazo dos pilotos no mês 4 | Cortar primeiro os desejáveis; revisar horas a cada etapa |

Decisões registradas em [adr/](adr/).
