# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Gestor** (dono ou gerente de padaria, restaurante ou cafeteria de giro rápido). Usa principalmente
  no notebook: acompanha valor do estoque e gastos, gera cotações, compara orçamentos e aprova compras.
- **Equipe** (funcionários da cozinha, estoque e balcão). Usa no celular, em pé e entre tarefas:
  consulta o estoque, lança entradas, saídas e contagens, e pede reposição. Não vê valores em reais.
- **Fornecedor**. Não tem conta: recebe um link de cotação (por link, e-mail ou WhatsApp) e responde
  preços pelo celular.
- **Suporte da plataforma** (desenvolvedores da KuraMizu). Acessa um cliente por sessão temporária,
  com motivo registrado, para implantação e manutenção.

Fase 1: 5 clientes piloto na região da República (São Paulo, SP).

## Product Purpose

Controlar o estoque e as compras de um estabelecimento de giro rápido sem planilha: cadastro,
movimentações rastreadas, alerta automático de estoque mínimo, cotação com fornecedores, aprovação do
gestor e painel de custos. Sucesso na fase 1: o sistema funcionando de verdade nos pilotos e pelo
menos 10 clientes pagantes até o 5º mês.

## Positioning

O alerta de estoque mínimo dispara sozinho e vira, em um clique, um pedido de orçamento para vários
fornecedores, que respondem por link sem criar conta. O gestor compara preço, prazo, frete e pedido
mínimo lado a lado e aprova. Ao receber a compra, estoque, histórico de preços e painel se atualizam
juntos. A implantação é presencial, com acompanhamento nos primeiros 30 dias.

## Operating Context

- Contagem e lançamentos no celular, no estoque ou na cozinha, muitas vezes com pressa.
- Decisões de compra no notebook, pelo gestor.
- Fornecedor abre o link da cotação no celular.
- Demonstração comercial de ~15 minutos numa padaria fictícia, primeiro pelo celular da equipe, depois
  pelo notebook do gestor (roteiro em `docs/roteiro-demonstracao.md`).
- Documentação do produto: `docs/gestao-estoque-documentacao-projecao.md`. Arquitetura:
  `docs/arquitetura-e-ordem-de-construcao.md`.

## Capabilities and Constraints

- 26 requisitos funcionais (22 essenciais para a demonstração); ver a documentação do produto.
- PWA responsivo e instalável; um só código para celular, tablet e notebook; tudo funciona por toque.
- Permissões validadas no servidor (RLS no Supabase); dados de cada cliente isolados.
- Preço de um fornecedor nunca é mostrado a outro fornecedor.
- Histórico de movimentações e alterações não pode ser editado nem apagado.
- Interface em português, valores em reais (R$) e datas no formato brasileiro.
- Telas principais em até 3 segundos em 4G.
- Stack: Next.js na Vercel, Supabase (Postgres, Auth, RLS), Resend.
- Fora da fase 1: catálogo de fornecedores, pedido em um clique, integração com PDV, previsão de
  demanda, importação de NF-e, API oficial do WhatsApp.

## Brand Commitments

- Nome do produto: **EstoqueGestor**, assinado como **"EstoqueGestor by KuraMizu"** (EstoqueGestor em destaque,
  KuraMizu discreto).
- Identidade visual herdada do site oficial kuramizu.com.
- Logo do EstoqueGestor: ainda não existe; usar marca provisória até o definitivo.
- Tom de voz: **profissional e neutro**, impessoal ("Item abaixo do estoque mínimo. Solicitar
  reposição."), sem gírias nem exclamações.

## Evidence on Hand

- Não há clientes, depoimentos ou métricas reais ainda. Não inventar números de clientes, economia ou
  depoimentos na interface.
- Dados de demonstração: padaria fictícia (a criar), marcada como demonstração.

## Product Principles

1. O alerta trabalha pelo gestor: o sistema avisa antes de faltar, e a próxima ação está a um toque.
2. Quem opera não vê dinheiro; quem decide vê tudo. O perfil define a tela, e o servidor garante.
3. Registro é registro: o histórico conta o que aconteceu, com quem e por quê, e não se reescreve.
4. Rápido no celular, claro no notebook: a mesma informação, com a densidade certa para cada uso.

## Accessibility & Inclusion

- Alvos de toque de pelo menos 44 px; nenhuma ação depende de mouse.
- Uso em pé, com pressa e em ambiente claro: contraste alto e números legíveis.
