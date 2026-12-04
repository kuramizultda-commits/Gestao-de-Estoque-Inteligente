# Gestão de Estoque Inteligente — Documentação e Projeção Financeira

2026-12-03 · @KuraMizu

## Visão geral

A fase 1 entrega um sistema web que roda em qualquer aparelho e cobre a operação real de estoque e compras de um estabelecimento de giro rápido: cadastro, movimentações rastreadas, alerta de estoque mínimo, cotação com fornecedores, aprovação do gestor e painel de custos.

**Objetivo da fase 1:** colocar o sistema funcionando de verdade em 5 clientes piloto da região da República (SP) e converter pelo menos 10 clientes pagantes até o 5º mês do projeto.

**Fora do escopo da fase 1:** rede de fornecedores com catálogo próprio, pedido em um clique, integração com PDV e previsão de demanda. Esses itens ficam para as fases seguintes do roadmap.

**Decisões assumidas** (podem ser revistas):

- **Plataforma:** aplicação web responsiva instalável (PWA), um só código para notebook, tablet e celular.
- **Cotação na fase 1:** envio por link e e-mail, e por WhatsApp através do link de conversa (wa.me), sem custo de API. O envio automático pela API oficial do WhatsApp entra na fase 2.
- **Importação de NF-e (XML):** fase 2.
- **Acompanhamento:** a equipe faz a implantação presencial e acompanha cada cliente nos primeiros 30 dias, com suporte mensal depois disso.

## Requisitos funcionais

São 26 requisitos; os 22 marcados como **Essencial** precisam estar funcionando na demonstração.

| ID | Requisito | Perfil | Prioridade |
|---|---|---|---|
| RF01 | Layout responsivo para notebook, tablet e celular, com a mesma informação em todas as telas | Todos | Essencial |
| RF02 | Todas as ações funcionam com toque, sem depender do mouse | Todos | Essencial |
| RF03 | Contagem e lançamento de estoque pelo celular | Equipe | Essencial |
| RF04 | Acesso pelo navegador, instalável na tela inicial (PWA) | Todos | Essencial |
| RF05 | Cadastro de produtos: nome, unidade, categoria, estoque atual, estoque mínimo e custo | Gestor | Essencial |
| RF06 | Cadastro de fornecedores: contato, canal preferido, prazo de entrega e pedido mínimo | Gestor | Essencial |
| RF07 | Vínculo de cada produto a um ou mais fornecedores | Gestor | Essencial |
| RF08 | Registro de entrada, saída e ajuste, com data, responsável e motivo | Equipe e Gestor | Essencial |
| RF09 | Histórico de alterações que não pode ser editado nem apagado | Gestor | Essencial |
| RF10 | Histórico de preços pagos por produto e fornecedor | Gestor | Essencial |
| RF11 | Alerta automático quando o produto chega ao estoque mínimo | Todos | Essencial |
| RF12 | Geração do pedido de orçamento com a lista de itens em alerta | Gestor | Essencial |
| RF13 | Envio da cotação por link, e-mail ou WhatsApp (wa.me) | Gestor | Essencial |
| RF14 | Fornecedor responde a cotação pelo link, sem criar conta | Fornecedor | Essencial |
| RF15 | Comparativo de orçamentos por item: preço, prazo, frete e pedido mínimo | Gestor | Essencial |
| RF16 | Aprovação do pedido pelo gestor; a equipe pode apenas solicitar | Gestor | Essencial |
| RF17 | Painel: valor total em estoque e itens em alerta | Gestor | Essencial |
| RF18 | Painel: gasto por período e por categoria | Gestor | Essencial |
| RF19 | Painel: economia obtida com o menor orçamento | Gestor | Desejável |
| RF20 | Login com e-mail e senha, e recuperação de senha | Todos | Essencial |
| RF21 | Perfil Gestor com acesso total | Gestor | Essencial |
| RF22 | Perfil Equipe sem valores financeiros e sem aprovação | Equipe | Essencial |
| RF23 | Gestor convida e desativa usuários da equipe | Gestor | Desejável |
| RF24 | Ambiente de demonstração com dados de uma padaria fictícia | Demonstração | Essencial |
| RF25 | Botão para voltar a demonstração ao estado inicial | Demonstração | Desejável |
| RF26 | Importação do XML da NF-e para lançar compra e preço | Gestor | Fase 2 |

## Requisitos não funcionais

| ID | Requisito |
|---|---|
| RNF01 | Funciona nos navegadores atuais (Chrome, Safari, Edge) e é testado em celular, tablet e notebook antes de cada entrega |
| RNF02 | Dados gravados em banco real; nenhuma tela usa dados fixos ou simulados nas funções principais |
| RNF03 | Fluxo completo funcionando de ponta a ponta: cadastro, movimentação, alerta, cotação, aprovação e painel |
| RNF04 | Senhas armazenadas com criptografia; acesso sempre por HTTPS |
| RNF05 | Permissões validadas no servidor, não apenas escondendo botões na tela |
| RNF06 | Dados de cada cliente isolados dos demais clientes |
| RNF07 | Preço de um fornecedor nunca é mostrado a outro fornecedor (sigilo comercial e LGPD) |
| RNF08 | Backup diário automático do banco de dados |
| RNF09 | Telas principais carregam em até 3 segundos em conexão 4G |
| RNF10 | Interface em português, valores em reais e datas no formato brasileiro |

## Perfis e permissões

O Gestor vê e decide tudo; a Equipe opera o estoque sem ver valores financeiros. O Fornecedor não tem conta: acessa só o link da cotação que recebeu.

| Ação | Gestor | Equipe | Fornecedor |
|---|---|---|---|
| Consultar estoque e itens em alerta | Sim | Sim | Não |
| Registrar entrada, saída e contagem | Sim | Sim | Não |
| Ver custos, preços e valor do estoque | Sim | Não | Não |
| Cadastrar produtos e fornecedores | Sim | Não | Não |
| Solicitar reposição de um item | Sim | Sim | Não |
| Enviar cotação e comparar orçamentos | Sim | Não | Não |
| Aprovar pedido de compra | Sim | Não | Não |
| Ver histórico e painel financeiro | Sim | Não | Não |
| Gerenciar usuários | Sim | Não | Não |
| Responder cotação recebida por link | Não | Não | Sim |

## Fluxo principal

> [Gráfico/diagrama interativo — disponível no documento original no Claude Docs]

O sistema dispara o alerta sozinho quando o item chega ao mínimo; a partir daí só o gestor gera, compara e aprova a compra. Ao lançar a entrada, o estoque, o histórico de preços e o painel se atualizam juntos.

## Arquitetura e tecnologia

A recomendação é usar serviços gerenciados, que cobrem login, banco, backup e hospedagem sem servidor próprio. Assim a equipe concentra o tempo no produto e o custo fixo começa baixo.

| Camada | Tecnologia sugerida | Por quê |
|---|---|---|
| Interface | Next.js (React) como PWA responsivo | Um código para todos os aparelhos, instalável na tela inicial |
| Hospedagem | Vercel | Publicação automática, HTTPS e boa velocidade no Brasil |
| Banco e login | Supabase (PostgreSQL + Auth) | Login pronto, backup diário e regras de acesso por linha, que isolam cada cliente e aplicam as permissões no servidor |
| E-mail | Serviço transacional (ex.: Resend) | Envio de cotações, convites e recuperação de senha |
| WhatsApp | Fase 1: link wa.me. Fase 2: API oficial (WhatsApp Cloud API) | Fase 1 sem custo; fase 2 com envio automático |

Entidades principais do banco: estabelecimento, usuário, perfil, produto, categoria, fornecedor, produto-fornecedor, movimentação, cotação, item da cotação, resposta do fornecedor, pedido e aprovação.

## Roteiro da demonstração

A reunião mostra o fluxo inteiro em cerca de 15 minutos, numa padaria fictícia, primeiro pelo celular da equipe e depois pelo notebook do gestor.

1. **Login como Equipe (celular):** mostrar a lista de estoque e os itens em alerta, sem nenhum valor em reais.
2. **Registrar uma saída:** lançar o uso de farinha; o item cai abaixo do mínimo e o alerta aparece na hora.
3. **Solicitar reposição:** a equipe pede a compra, mas não consegue aprovar.
4. **Login como Gestor (notebook):** mostrar o painel com valor do estoque, gasto do mês e itens em alerta.
5. **Gerar a cotação:** um clique monta o pedido de orçamento e envia a 3 fornecedores.
6. **Responder como fornecedor:** abrir o link da cotação no celular e preencher o preço, sem criar conta.
7. **Comparar e aprovar:** o comparativo destaca o menor preço e o prazo; o gestor aprova.
8. **Receber a compra:** a entrada atualiza o estoque e grava o preço pago no histórico.
9. **Fechar no painel:** mostrar o histórico de movimentações e a economia gerada.
10. **Restaurar a demonstração:** um botão volta tudo ao estado inicial para a próxima reunião.

## Implantação e acompanhamento

Cada cliente novo recebe cerca de 13 horas de acompanhamento nos primeiros 30 dias, com duas visitas presenciais. Depois disso, o suporte mensal estimado é de 1,5 hora por cliente.

| Etapa | Quando | O que acontece | Horas da equipe |
|---|---|---|---|
| Diagnóstico | Semana 0 | Visita: entender compras, fornecedores e itens críticos | 1,5 h (presencial) |
| Cadastro assistido | Semana 1 | A equipe cadastra produtos, fornecedores e estoque inicial a partir de planilha, notas ou fotos | 6 h (remoto) |
| Treinamento | Semana 1 | Visita: treinar gestor e equipe no celular e no notebook | 2 h (presencial) |
| Acompanhamento | Semanas 2 a 4 | Contato semanal de 30 min; ajuste de estoques mínimos e fornecedores | 1,5 h (remoto) |
| Revisão de 30 dias | Semana 4 | Relatório de tempo e economia do mês; decisão de seguir no plano pago | 2 h (remoto) |
| Suporte contínuo | A partir do 2º mês | Dúvidas pelo WhatsApp, ajustes e pequenas correções | 1,5 h/mês |

O deslocamento estimado é de 2 visitas por cliente; na região da República as visitas podem ser feitas a pé ou de metrô.

## Projeção financeira: premissas

A projeção cobre 18 meses e conta **todo** o custo, inclusive as horas dos sócios em desenvolvimento, venda, implantação e acompanhamento, valoradas como se fossem pagas. Mudando qualquer premissa abaixo, os números mudam junto.

| Premissa | Valor usado | Base |
|---|---|---|
| Dólar | R$ 5,60 | Projeção do Focus para o fim de 2026 ([Times Brasil](https://timesbrasil.com.br/brasil/economia-brasileira/dolar-no-fim-de-2026-passa-de-r-555-para-r-560-projeta-focus/)) |
| Hora de desenvolvimento | R$ 60/h | Premissa interna (custo de oportunidade dos sócios) |
| Hora de implantação, suporte e venda | R$ 40/h | Premissa interna |
| Mensalidade média | R$ 179 | Mistura de 40% no plano Essencial (R$ 149) e 60% no Profissional (R$ 199) |
| Taxa de implantação | R$ 590, pagamento único | Cobre as 13 h de acompanhamento inicial |
| Pilotos | 5 clientes no mês 4, 30 dias grátis; 4 viram pagantes | Meta da fase de validação |
| Cancelamento | 3% dos clientes por mês, a partir do mês 7 | Premissa conservadora para pequeno varejo |
| Impostos | 6% sobre a receita | Simples Nacional, Anexo III, que exige folha e pró-labore de pelo menos 28% da receita; abaixo disso a alíquota inicial sobe para 15,5% ([Agilize](https://agilize.com.br/artigos/simples-nacional-para-software)) |
| Taxa de cobrança | 3% sobre a receita | Pix, boleto e cartão via gateway |
| WhatsApp (API oficial, fase 2) | R$ 2 por cliente/mês, a partir do mês 7 | Cerca de 50 mensagens de utilidade por cliente a R$ 0,035 cada ([ChatMaxima](https://chatmaxima.com/pt-br/whatsapp-api-pricing/brazil/)) |
| Deslocamento | R$ 15 por visita | Ida e volta de metrô na região central |

## Investimento inicial e custos fixos

Até o fim do MVP (mês 5), o projeto consome **R$ 29.340**, dos quais R$ 22.440 são horas de desenvolvimento e validação. Depois do lançamento, o custo fixo se estabiliza em **R$ 4.218 por mês**.

**Investimento dos meses 1 a 5 (cenário base)**

| Item | Valor |
|---|---|
| Validação: 60 h de entrevistas e protótipo + visitas | R$ 3.900 |
| Desenvolvimento do MVP: 310 h | R$ 18.540 |
| Implantação dos 5 pilotos e do primeiro cliente | R$ 3.300 |
| Prospecção comercial: 20 h/mês nos meses 4 e 5 | R$ 1.600 |
| Infraestrutura, ferramentas, marketing e contador | R$ 1.866 |
| Impostos sobre a primeira receita | R$ 134 |
| **Total** | **R$ 29.340** |

**Custos fixos mensais após o lançamento**

| Item | Custo | Desde o mês |
|---|---|---|
| Supabase Pro (banco, login e backup) + projeto de demonstração: US$ 35 ([Supabase](https://supabase.com/pricing)) | R$ 196 | 3 |
| Vercel Pro, 1 assento: US$ 20 ([Vercel](https://vercel.com/pricing)) | R$ 112 | 3 |
| Serviço de e-mail transacional: US$ 20 | R$ 112 | 9 |
| Banco maior, acima de 30 clientes: US$ 15 | R$ 84 | 12 |
| Domínio e ferramentas de trabalho | R$ 64 | 3 |
| Contador (rateio) | R$ 150 | 5 |
| Marketing local e material impresso | R$ 300 | 4 |
| Prospecção comercial: 20 h × R$ 40 | R$ 800 | 4 |
| Evolução e manutenção do sistema: 40 h × R$ 60 (50 h nos meses 6 a 9, para a fase 2) | R$ 2.400 | 10 |
| **Total em regime** | **R$ 4.218** |  |

Os serviços de nuvem somam R$ 504, cerca de 12% do custo fixo; o peso está nas horas de evolução do sistema e de venda.

## Custo e margem por cliente

Cada cliente pagante deixa **R$ 100,89 por mês** de margem (56% da mensalidade) depois de impostos e do suporte. A implantação com acompanhamento empata: a taxa de R$ 590 cobre o custo das 13 horas.

**Mensalidade (por cliente, por mês)**

| Item | Valor |
|---|---|
| Mensalidade média | R$ 179,00 |
| Impostos (6%) e taxa de cobrança (3%) | − R$ 16,11 |
| Suporte contínuo: 1,5 h × R$ 40 | − R$ 60,00 |
| Mensagens de WhatsApp (fase 2) | − R$ 2,00 |
| **Margem de contribuição** | **R$ 100,89** |

**Implantação e acompanhamento dos primeiros 30 dias (por cliente, uma vez)**

| Item | Valor |
|---|---|
| Taxa de implantação | R$ 590,00 |
| Horas de acompanhamento: 13 h × R$ 40 | − R$ 520,00 |
| Deslocamento: 2 visitas | − R$ 30,00 |
| Impostos e taxa de cobrança (9%) | − R$ 53,10 |
| **Resultado** | **− R$ 13,10** |

Nos 5 pilotos, que não pagam implantação, o custo de R$ 550 por cliente é investimento de validação.

**Indicadores do cliente**

- **Tempo médio de permanência:** cerca de 33 meses, com 3% de cancelamento ao mês.
- **Valor do cliente ao longo da vida (margem):** cerca de R$ 3.360.
- **Custo para conquistar um cliente:** cerca de R$ 183 (R$ 800 de prospecção + R$ 300 de marketing, divididos por 6 clientes novos ao mês). Ele se paga em 2 meses de mensalidade.
- **Maior custo variável:** o suporte, que consome R$ 60 de cada R$ 179. Reduzir o suporte para 1 h por mês eleva a margem para R$ 120,89.

## Projeção de 18 meses (cenário base)

> [Gráfico/diagrama interativo — disponível no documento original no Claude Docs]

O saldo acumulado chega ao ponto mais baixo no mês 12 e começa a se recuperar no mês 13, quando o lucro mensal fica positivo. Em 18 meses, a receita soma R$ 127.275 e o custo total R$ 161.620; desenvolvimento (R$ 56.040) e implantação com acompanhamento (R$ 42.350) são os dois maiores custos.

## Ponto de equilíbrio e cenários

O negócio se paga no mês a mês a partir de **42 clientes ativos** (R$ 4.218 de custo fixo ÷ R$ 100,89 de margem por cliente). No cenário base isso acontece no **mês 13**.

| Cenário | Clientes novos por mês (em regime) | Clientes no mês 18 | Primeiro mês com lucro | Saldo acumulado no mês 18, custo total | Saldo acumulado no mês 18, só dinheiro desembolsado |
|---|---|---|---|---|---|
| Conservador | 3 | 33 | Não atinge em 18 meses | − R$ 57.918 | + R$ 43.598 |
| Base | 6 | 64 | Mês 13 | − R$ 34.342 | + R$ 98.029 |
| Otimista (metas do roadmap) | 10 a 12 | 118 | Mês 9 | + R$ 15.135 (retorno no mês 17) | + R$ 206.759 |

A última coluna considera que os sócios fazem o desenvolvimento, a venda, a implantação e o suporte sem retirada. Nesse caso, o dinheiro que sai do bolso no pior mês é de cerca de R$ 1.500, mas o trabalho não remunerado dos sócios vale cerca de R$ 42 mil no ponto mais baixo do cenário base.

**O que mais muda o ponto de equilíbrio**

| Mudança | Margem por cliente | Clientes para empatar |
|---|---|---|
| Cenário base (R$ 179, suporte de 1,5 h) | R$ 100,89 | 42 |
| Mensalidade média de R$ 199 | R$ 119,09 | 36 |
| Suporte de 1 h por cliente | R$ 120,89 | 35 |
| Mensalidade média de R$ 149 | R$ 73,59 | 58 |

Recomendações para a reunião: apresentar o cenário base; mostrar que o acompanhamento é o diferencial, mas que o suporte precisa ficar em até 1,5 h por cliente; e evitar mensalidade abaixo de R$ 179, porque abaixo disso o equilíbrio passa de 50 clientes.

**Fontes**

- [Supabase: preços](https://supabase.com/pricing)
- [Vercel: preços](https://vercel.com/pricing)
- [ChatMaxima: preço da API do WhatsApp no Brasil](https://chatmaxima.com/pt-br/whatsapp-api-pricing/brazil/)
- [Times Brasil: Focus projeta dólar a R$ 5,60 no fim de 2026](https://timesbrasil.com.br/brasil/economia-brasileira/dolar-no-fim-de-2026-passa-de-r-555-para-r-560-projeta-focus/)
- [Agilize: Simples Nacional para software](https://agilize.com.br/artigos/simples-nacional-para-software)
