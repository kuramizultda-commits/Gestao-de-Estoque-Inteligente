# DESIGN.md: EstoqueGestor

Sistema visual da primeira versão. Fonte de verdade dos valores: `app/globals.css` (`@theme`).
Contexto de produto: [PRODUCT.md](PRODUCT.md).

## Mundo

Uma ferramenta de operação para cozinha e balcão, com a identidade de kuramizu.com: azul-marinho
profundo, azul "flow" e neutros quentes. O tom é profissional e neutro. A marca aparece nos detalhes
precisos, não em decoração.

**Metáfora central: o reservatório.** Todo produto é um nível de líquido com uma linha de mínimo. A
mesma barra aparece na lista de estoque, no lançamento (com a prévia do nível depois da
movimentação), nos alertas, na cotação e na tela de login. O logo provisório é a mesma ideia: uma
gota com nível de água e a linha do mínimo em branco.

## Cor

| Papel | Token | Uso |
|---|---|---|
| Moldura | `deep-950` `#0a102b`, `deep-900` `#111a40` | Barra lateral, cabeçalho do suporte, botão escuro, títulos |
| Ação | `flow-600` `#2366e2` | Botão principal, links (`flow-700`), foco (`flow-500`) |
| Nível | `flow-500` `#3784ef` | Preenchimento da barra acima do mínimo |
| Abaixo do mínimo | `amber-500` `#f99c00` no preenchimento, `amber-700` no texto | Sempre com ícone e texto, nunca só a cor |
| Erro | `pink-700` sobre `pink-50` | Mensagens de erro e ações destrutivas |
| Sucesso | `verde-600` | Confirmações (orçamento enviado, pedido recebido) |
| Chão | `mist-50` fundo, `white` painéis, `mist-200` divisórias | Neutros quentes, nunca cinza frio |
| Texto | `deep-950` títulos, `deep-900` corpo, `mist-600` secundário | O texto não usa a cor das séries |

Âmbar e rosa são reservados para estado; não servem de cor de categoria.

## Tipografia

- **Sora** (`font-display`): títulos de página, nomes em destaque e a marca. Peso 600, `tracking-tight`.
- **Figtree** (`font-sans`): todo o resto. Corpo em 15–16px; rótulos em `text-sm` peso 600.
- **Números:** a classe `numeros` liga os algarismos tabulares em quantidades, preços e totais,
  para que colunas alinhem e valores não "pulem" ao mudar.
- Unidades por extenso no plural quando cabem ("4 dúzias", "2 kg"); ver `unidadeNoPlural`.

## Forma e espaço

- Raios: `rounded-xl` em campos e botões, `rounded-2xl` em painéis, `rounded-3xl` nas folhas do celular.
- Painéis de uma camada: borda `mist-200`, `shadow-macia`, divisórias internas em vez de cartões
  dentro de cartões.
- Alvos de toque de pelo menos 44px (`min-h-11`); no lançamento de estoque, 64px (`size-16`).
- Celular: barra inferior com o botão **Movimentar** no centro e a folha "Mais". Tablet e
  notebook: barra lateral `deep-950`.

## Componentes

| Componente | Arquivo | Notas |
|---|---|---|
| `BarraNivel` | `src/components/nivel.tsx` | `role="meter"`; escala até `max(mínimo × 2, atual, previsto)`; marca do mínimo; mostra o nível previsto em fantasma |
| `SituacaoTexto` | `src/components/nivel.tsx` | Texto e ícone da situação, para não depender da cor |
| `Button`, `BotaoLink`, `estiloBotao` | `src/components/ui/button.tsx` | Variantes: principal, escuro, secundario, fantasma, perigo, perigoSutil |
| `Campo`, `Input`, `Select`, `Opcao` | `src/components/ui/campo.tsx` | Rótulo, dica e "opcional" padronizados |
| `Selo` | `src/components/ui/selo.tsx` | Tons: neutro, info, alerta, sucesso, erro, escuro |
| `CabecalhoPagina`, `Painel`, `Dado`, `EstadoVazio` | `src/components/pagina.tsx` | Estrutura de todas as telas |
| `FormularioAcao`, `BotaoEnviar` | `src/components/formulario.tsx` | Erro dentro do formulário, sucesso em aviso (sonner); não apaga o que foi digitado quando dá erro |
| `SeletorComBusca` | `src/components/seletor-com-busca.tsx` | Lista de caixas de marcar com busca (ignora acentos), filtro por grupo, "só marcados" e marcar/desmarcar visíveis; os itens escondidos continuam no formulário |
| `Marca`, `SimboloMarca` | `src/components/marca.tsx` | Logo provisório |

## Dados e gráficos

Rankings de gasto (por categoria e por fornecedor) são barras horizontais de um único tom
(`flow-500`), ordenadas do maior para o menor, com o valor escrito em texto. A estrutura é uma
tabela (`src/features/painel/ranking.tsx`), com legenda, valor e percentual para leitores de tela. Não há gráficos com eixo duplo nem paletas de várias cores.

## Movimento

Pouco e funcional. O nível muda de largura em 220ms com `--ease-saida`; folhas do celular sobem
com `subir`; carregamentos usam `esqueleto`. Tudo é desligado com `prefers-reduced-motion`.

## Regras de conteúdo

- Português do Brasil, valores em reais (`formatarMoeda`), datas no formato brasileiro.
- O perfil Equipe nunca vê valores em reais: a regra vale no banco e na tela.
- Mensagens dizem o que aconteceu e o que fazer ("Estoque insuficiente: o saldo é 2 kg.").
