# Zaiko System: visão geral da primeira versão

Situação em 5 de dezembro de 2026. Este documento mostra o que já existe, o que cada tela faz,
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
| Testes e desenvolvimento | `https://zaikosystem-teste.vercel.app` (branch `VScode-Claude`, aberto sem login na Vercel) | `kuramizu-dev` |
| Clientes (produção) | `https://zaikosystem.vercel.app` | `kuramizu-prod` |

O endereço de clientes é o próprio nome do produto, sem hífen nem sobrenome, para ser fácil de
digitar e de achar numa busca. (`zaiko-system.vercel.app` já pertence a outra conta da Vercel.) Os
endereços antigos (`estoquegestor-kuramizu`, `estoquegestor-kuramizu-teste`, `sl-system-kuramizu`,
`sl-system-demo` e `kuramizu-gestao-estoque`) continuam respondendo.

A demonstração é a **Padaria Pão Dourado**, dentro do `kuramizu-dev`, com 13 produtos (4 em
alerta), fornecedores, cotações e compras dos últimos meses.

| Acesso | E-mail | Perfil |
|---|---|---|
| Marina | `gestor.demo@example.com` | Gestor |
| Rafael | `equipe.demo@example.com` | Equipe |

As senhas estão no `.env.local` (`DEMO_GESTOR_SENHA` e `DEMO_EQUIPE_SENHA`), fora do Git.

## Identidade visual

- **Nome:** Zaiko System by KuraMizu. Logo provisório: uma gota com nível de água e a linha do mínimo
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
| Estoque | `/estoque` | Todos | Lista com nível de cada produto, busca, filtro por situação, categoria e local | RF11 |
| Produto | `/estoque/[id]` | Todos | Nível, últimas movimentações e pedido de reposição | RF08, RF16 |
| Movimentar | `/estoque/movimentar` | Todos | Saída, entrada ou contagem com botões grandes; mostra o nível depois do lançamento e avisa se vai ficar abaixo do mínimo | RF03, RF08 |
| Alertas | `/alertas` | Todos | Produtos no mínimo ou abaixo, com quantidade sugerida e atalho para cotar. Para o gestor, também as cotações já respondidas que esperam pedido | RF11, RF12 |
| Solicitações | `/solicitacoes` | Todos | A equipe pede reposição; o gestor atende ou recusa | RF16 |
| Produtos | `/produtos`, `/produtos/novo`, `/produtos/[id]` | Gestor | Cadastro com unidade, categoria, local (estoque, prateleira...), mínimo, custo e fornecedores. Busca por nome; filtros por categoria, local, faixa de custo e situação; ordenação por nome, custo, valor em estoque ou saldo | RF05, RF07 |
| Categorias | `/produtos/categorias` | Gestor | Criar, renomear e excluir categorias; ver quantos produtos há em cada uma | RF05 |
| Fornecedores | `/fornecedores`, `/fornecedores/novo`, `/fornecedores/[id]` | Gestor | Contato (e-mail ou WhatsApp, pelo menos um), canal preferido, prazo, pedido mínimo e produtos fornecidos, escolhidos com busca e filtro por categoria | RF06, RF07 |
| Sem conexão | `/offline` | Todos | Aparece quando o app instalado abre sem internet | RF04 |
| Cotações | `/cotacoes`, `/cotacoes/nova` | Gestor | Monta a cotação com os itens em alerta e gera um link por fornecedor (link, e-mail ou WhatsApp) | RF12, RF13 |
| Comparativo | `/cotacoes/[id]` | Gestor | Preço por item, frete, prazo e pedido mínimo lado a lado; destaca o menor; gera os pedidos | RF15 |
| Resposta do fornecedor | `/cotacao/[token]` | Fornecedor | Página pública, sem conta, feita para celular; o fornecedor só vê os próprios preços | RF14, RNF07 |
| Pedidos | `/pedidos` | Gestor | Aprovar (com comparativo de preços da mesma cotação, das cotações anteriores e do último preço pago), recusar, enviar o pedido ao fornecedor, receber (dá entrada no estoque e registra quem recebeu) ou cancelar | RF15, RF16 |
| Histórico | `/historico` | Gestor | Movimentações, preços pagos e alterações; nada pode ser editado ou apagado | RF09, RF10 |
| Financeiro | `/financeiro` | Gestor | Gasto por período, por categoria e por fornecedor; valor em estoque por categoria; economia obtida com o menor orçamento | RF17, RF18, RF19 |
| Usuários | `/usuarios` | Gestor | Cria acesso com senha provisória, muda perfil, desativa; mostra as sessões de suporte | RF21, RF23 |
| Demonstração | `/demo` | Gestor da demo | Volta a padaria ao estado inicial | RF24, RF25 |
| Suporte | `/suporte` | Desenvolvedores | Segundo fator obrigatório, lista de clientes, sessão de suporte registrada, cadastro de novo cliente | Seção 4.3 da arquitetura |

No celular, a navegação fica numa barra inferior com o botão **Movimentar** no centro; no tablet e
no notebook, numa barra lateral azul-marinho.

## Requisitos

**Atendidos:** RF01 a RF12 e RF14 a RF25.

| ID | Situação | O que falta |
|---|---|---|
| RF13 (envio) | Parcial | Link e WhatsApp funcionam. O e-mail depende de `EMAIL_REMETENTE` com domínio verificado no Resend |
| RF26 (XML da NF-e) | Fase 2 | Não iniciado, como previsto |

Requisitos não funcionais: as permissões são validadas no banco (RLS e funções), não só escondendo
botões (RNF05); cada cliente só vê os próprios dados (RNF06); o preço de um fornecedor nunca chega a
outro (RNF07); interface em português, valores em reais e datas no formato brasileiro (RNF10). O
backup diário (RNF08) depende do plano Pro do Supabase. O tempo de carga em 4G (RNF09) ainda não
foi medido.

## Do orçamento ao pedido

1. O gestor cria a cotação e envia o link a cada fornecedor por WhatsApp, e-mail ou link copiado. O
   sistema guarda por qual canal cada link saiu.
2. O fornecedor responde pelo link, sem criar conta.
3. Chegou resposta: sobe um aviso na tela do gestor, e a cotação aparece em **Alertas** e com o selo
   "Gerar pedido" em **Cotações** até virar pedido.
4. No comparativo, o gestor escolhe o fornecedor de cada item e gera os pedidos.
5. Em **Pedidos**, cada pedido a aprovar mostra o preço escolhido contra os outros fornecedores da
   mesma cotação, as últimas cotações do mesmo produto e o último preço pago.
6. Aprovado, o pedido volta ao fornecedor **pelo mesmo canal da cotação**: no WhatsApp, abre a
   conversa com a mensagem do pedido pronta (itens, quantidades, preços, frete, total, prazo e
   número do pedido); por e-mail, sai pelo sistema quando o remetente estiver configurado ou abre o
   e-mail do gestor já preenchido. Também dá para copiar a mensagem. Fica registrado quando, por
   onde e por quem o pedido foi enviado.
7. Quando a mercadoria chega, "Registrar recebimento" dá entrada no estoque e grava quem recebeu.

## Regras de cadastro

Estas regras valem no banco, não só na tela: nenhum caminho consegue contorná-las.

- **Fornecedor precisa de contato:** e-mail ou WhatsApp, pelo menos um. O canal preferido precisa
  ter o contato correspondente (canal e-mail exige e-mail; canal WhatsApp exige WhatsApp).
- **Fornecedor ativo precisa de produto:** só fica ativo quem tem pelo menos 1 produto associado.
  Tirar o último produto de um fornecedor ativo, pela tela do fornecedor ou pela do produto, é
  bloqueado com uma mensagem que explica o que fazer.
- **Unidade escolhida numa lista** (un, kg, g, L, mL, dúzia, pacote, caixa, fardo, saco, lata,
  garrafa, bandeja), sem digitação livre.
- **Unidade travada:** depois que o produto foi movimentado, cotado ou comprado, a unidade não muda
  (o saldo e o histórico estão nela). A tela mostra a unidade com um cadeado.
- **Local do produto:** texto livre com sugestões (Estoque, Prateleira, Câmara fria, Freezer,
  Depósito) e os locais já usados no estabelecimento.

## O que foi verificado

- 82 testes automáticos passando, 57 deles sobre as regras do banco (quem vê o quê, saldo,
  aprovação, histórico imutável, contato e produtos do fornecedor, unidade travada, envio do
  pedido e quem recebeu); verificação de
  tipos, análise do código e build de produção sem erros.
- Busca e filtros de produtos, seleção de produtos no fornecedor, regras de contato e a página sem
  conexão testados num navegador real, no notebook e no celular.
- Roteiro completo num navegador real, sem erros no console:
  - equipe no celular: não aparece nenhum valor em reais, o aviso de "vai ficar abaixo do mínimo"
    aparece antes de salvar, a saída é registrada e `/financeiro` volta para o início;
  - três fornecedores respondem pelo link no celular; reabrir o link mostra "Orçamento já enviado";
  - comparativo, pedido, aprovação e recebimento, com o estoque atualizado no fim;
  - a demonstração foi restaurada ao estado inicial depois do teste.

## Próximos passos

Em ordem de prioridade.

1. **Conectar o GitHub à Vercel** (Settings → Git do projeto `zaiko-system`) e fazer o merge do
   PR #2 na `main`. Hoje a produção é publicada à mão a partir da branch `VScode-Claude`.
2. **Atualizar os endereços de retorno no Supabase** para os endereços novos, nos dois projetos
   ([guia](guia-supabase.md), seção 2).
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
6. **Lançamentos sem sinal** (fora da fase 1): hoje o app instalado mostra a página "Sem conexão".
   O próximo passo seria guardar os lançamentos feitos sem sinal e enviar depois. Importa para
   despensas e câmaras frias sem cobertura.
7. **Medir o desempenho em 4G** (RNF09) na prévia, com o celular de alguém da equipe.
8. **Plano Pro do Supabase** antes do primeiro cliente pagante, pelo backup diário.

## Decisões em aberto

- **Domínio próprio:** para aparecer bem no Google e passar mais confiança nos links enviados aos
  fornecedores, o ideal é registrar `zaikosystem.com.br` (ou `.com`) e apontar para a Vercel. Um
  endereço `.vercel.app` funciona, mas os buscadores dão menos peso a ele.
