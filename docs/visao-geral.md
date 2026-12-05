# SL System: visão geral da primeira versão

Situação em 4 de dezembro de 2026. Este documento mostra o que já existe, o que cada tela faz,
quais requisitos estão atendidos e o que falta. Use-o para decidir a ordem dos próximos ajustes.

## Em uma frase

Todas as telas da demonstração estão construídas e ligadas ao banco real do projeto de
desenvolvimento. O fluxo completo foi testado de ponta a ponta: alerta de estoque, cotação com três
fornecedores, comparativo, pedido, aprovação e recebimento. A interface é uma primeira versão,
feita para ser refinada a partir do uso.

## Como acessar

| Onde | Endereço | Banco |
|---|---|---|
| Na sua máquina | `npm run dev` → `http://localhost:3000` | `kuramizu-dev` |
| Prévia na Vercel | gerada a cada push numa branch (pede login na Vercel) | `kuramizu-dev` |
| Produção | `https://sl-system-kuramizu.vercel.app` | `kuramizu-prod` (ainda sem as tabelas) |

A demonstração é a **Padaria Pão Dourado**, dentro do `kuramizu-dev`, com 13 produtos (4 em
alerta), fornecedores, cotações e compras dos últimos meses.

| Acesso | E-mail | Perfil |
|---|---|---|
| Marina | `gestor.demo@example.com` | Gestor |
| Rafael | `equipe.demo@example.com` | Equipe |

As senhas estão no `.env.local` (`DEMO_GESTOR_SENHA` e `DEMO_EQUIPE_SENHA`), fora do Git.

## Identidade visual

- **Nome:** SL System by KuraMizu. Logo provisório: uma gota com nível de água e a linha do mínimo
  (`src/components/marca.tsx`, `app/icon.svg`).
- **Cores:** as do kuramizu.com. Azul-marinho profundo (`#0a102b`) na moldura, azul "flow"
  (`#3784ef`) nas ações e nos níveis, neutros quentes de fundo, âmbar só para "abaixo do mínimo".
- **Fontes:** Sora nos títulos, Figtree no texto, com números tabulares em quantidades e valores.
- **Ideia central:** cada produto aparece como um reservatório, uma barra de nível com a marca do
  mínimo. O olho encontra o que está acabando sem ler números.
- Detalhes em [DESIGN.md](../DESIGN.md).

## Telas

| Tela | Endereço | Quem usa | O que faz | Requisitos |
|---|---|---|---|---|
| Entrar | `/login` | Todos | E-mail e senha; ao lado, níveis de exemplo | RF20 |
| Recuperar e redefinir senha | `/recuperar-senha`, `/redefinir-senha` | Todos | Link por e-mail e nova senha | RF20 |
| Início (gestor) | `/` | Gestor | Valor em estoque, compras do mês, itens em alerta, pedidos a aprovar, solicitações da equipe e cotações em andamento | RF11, RF17 |
| Início (equipe) | `/` | Equipe | Itens em alerta e atalhos de lançamento, sem valores em reais | RF11, RF22 |
| Estoque | `/estoque` | Todos | Lista com nível de cada produto, busca e filtro por situação | RF11 |
| Produto | `/estoque/[id]` | Todos | Nível, últimas movimentações e pedido de reposição | RF08, RF16 |
| Movimentar | `/estoque/movimentar` | Todos | Saída, entrada ou contagem com botões grandes; mostra o nível depois do lançamento e avisa se vai ficar abaixo do mínimo | RF03, RF08 |
| Alertas | `/alertas` | Todos | Produtos no mínimo ou abaixo, com quantidade sugerida e atalho para cotar | RF11, RF12 |
| Solicitações | `/solicitacoes` | Todos | A equipe pede reposição; o gestor atende ou recusa | RF16 |
| Produtos | `/produtos`, `/produtos/novo`, `/produtos/[id]` | Gestor | Cadastro com unidade, categoria, mínimo, custo e fornecedores | RF05, RF07 |
| Fornecedores | `/fornecedores`, `/fornecedores/novo`, `/fornecedores/[id]` | Gestor | Contato, canal preferido, prazo e pedido mínimo | RF06 |
| Cotações | `/cotacoes`, `/cotacoes/nova` | Gestor | Monta a cotação com os itens em alerta e gera um link por fornecedor (link, e-mail ou WhatsApp) | RF12, RF13 |
| Comparativo | `/cotacoes/[id]` | Gestor | Preço por item, frete, prazo e pedido mínimo lado a lado; destaca o menor; gera os pedidos | RF15 |
| Resposta do fornecedor | `/cotacao/[token]` | Fornecedor | Página pública, sem conta, feita para celular; o fornecedor só vê os próprios preços | RF14, RNF07 |
| Pedidos | `/pedidos` | Gestor | Aprovar, recusar, receber (dá entrada no estoque) ou cancelar | RF16 |
| Histórico | `/historico` | Gestor | Movimentações, preços pagos e alterações; nada pode ser editado ou apagado | RF09, RF10 |
| Financeiro | `/financeiro` | Gestor | Gasto por período, por categoria e por fornecedor; valor em estoque por categoria; economia obtida com o menor orçamento | RF17, RF18, RF19 |
| Usuários | `/usuarios` | Gestor | Cria acesso com senha provisória, muda perfil, desativa; mostra as sessões de suporte | RF21, RF23 |
| Demonstração | `/demo` | Gestor da demo | Volta a padaria ao estado inicial | RF24, RF25 |
| Suporte | `/suporte` | Desenvolvedores | Segundo fator obrigatório, lista de clientes, sessão de suporte registrada, cadastro de novo cliente | Seção 4.3 da arquitetura |

No celular, a navegação fica numa barra inferior com o botão **Movimentar** no centro; no tablet e
no notebook, numa barra lateral azul-marinho.

## Requisitos

**Atendidos:** RF01, RF02, RF03, RF05 a RF25.

| ID | Situação | O que falta |
|---|---|---|
| RF04 (PWA) | Parcial | Instalável pelo manifesto, com ícone e cor; ainda sem funcionamento offline |
| RF13 (envio) | Parcial | Link e WhatsApp funcionam. O e-mail depende de `EMAIL_REMETENTE` com domínio verificado no Resend |
| RF26 (XML da NF-e) | Fase 2 | Não iniciado, como previsto |

Requisitos não funcionais: as permissões são validadas no banco (RLS e funções), não só escondendo
botões (RNF05); cada cliente só vê os próprios dados (RNF06); o preço de um fornecedor nunca chega a
outro (RNF07); interface em português, valores em reais e datas no formato brasileiro (RNF10). O
backup diário (RNF08) depende do plano Pro do Supabase. O tempo de carga em 4G (RNF09) ainda não
foi medido.

## O que foi verificado

- 56 testes automáticos passando, 39 deles sobre as regras do banco (quem vê o quê, saldo,
  aprovação, histórico imutável); verificação de tipos, análise do código e build de produção sem erros.
- Roteiro completo num navegador real, sem erros no console:
  - equipe no celular: não aparece nenhum valor em reais, o aviso de "vai ficar abaixo do mínimo"
    aparece antes de salvar, a saída é registrada e `/financeiro` volta para o início;
  - três fornecedores respondem pelo link no celular; reabrir o link mostra "Orçamento já enviado";
  - comparativo, pedido, aprovação e recebimento, com o estoque atualizado no fim;
  - a demonstração foi restaurada ao estado inicial depois do teste.

## Próximos passos

Em ordem de prioridade.

1. **Publicar a versão nova na Vercel.** O projeto já se chama `sl-system` e tem as variáveis.
   Falta enviar o código: commit e push desta branch e conectar o repositório ao projeto na Vercel
   (Settings → Git). Cada push vira uma prévia ligada ao `kuramizu-dev`.
2. **Preparar a produção.** Aplicar as migrations no `kuramizu-prod` ([guia](guia-supabase.md),
   seção 4.4), configurar autenticação e endereços de retorno (seção 2), criar sua conta de
   suporte (seção 6) e só então publicar em produção.
3. **E-mail.** Verificar o domínio no Resend e criar `EMAIL_REMETENTE` na Vercel; configurar o SMTP
   no Supabase para os e-mails de senha.
4. **Revisar com quem vai usar.** Passar o [roteiro de aceite](roteiro-demonstracao.md) com a
   Marina e o Rafael da demonstração e anotar o que confunde. Os pontos que mais merecem atenção:
   - os textos e motivos prontos da tela Movimentar (são os de uma padaria; outros negócios podem
     precisar de outros);
   - a quantidade sugerida para reposição (hoje: completa até o dobro do mínimo);
   - o que o gestor quer ver primeiro no Início.
5. **Logo definitivo.** O símbolo atual é provisório; quando o definitivo existir, trocar
   `src/components/marca.tsx`, `app/icon.svg` e os ícones em `public/icons/`.
6. **Funcionamento offline** (RF04): guardar lançamentos feitos sem sinal e enviar depois. Importa
   para despensas e câmaras frias sem cobertura.
7. **Medir o desempenho em 4G** (RNF09) na prévia, com o celular de alguém da equipe.
8. **Plano Pro do Supabase** antes do primeiro cliente pagante, pelo backup diário.

## Decisões em aberto

- **Domínio próprio:** `sl-system.vercel.app` pertence a outra conta da Vercel; hoje o endereço é
  `sl-system-kuramizu.vercel.app`. Com um domínio próprio (por exemplo `app.slsystem.com.br`), os
  links enviados aos fornecedores ficam mais confiáveis.
- **Prévias protegidas:** as prévias pedem login na Vercel. Para mostrar a demonstração a um
  cliente sem conta na Vercel, ou se publica a demonstração em produção, ou se gera um link de
  compartilhamento.
