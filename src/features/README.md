# Módulos de domínio

Cada pasta cuida de um assunto. Os arquivos são criados quando a etapa do módulo começa:

| Arquivo | Conteúdo |
|---|---|
| `actions.ts` | Server Actions (gravação). Validam a entrada e usam o cliente do usuário logado. |
| `queries.ts` | Leituras feitas no servidor. |
| `schemas.ts` | Validação com Zod, compartilhada entre formulário e servidor. |
| `components/` | Componentes usados só por este módulo. |
| `types.ts` | Tipos do módulo. |

Regras: um módulo não importa arquivos internos de outro; o que for comum vai para `src/lib`
ou `src/components`. As rotas em `app/` só montam a tela a partir dos módulos.
