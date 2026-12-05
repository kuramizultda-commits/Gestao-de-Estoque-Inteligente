# ADR 0002: Um login por estabelecimento e acesso de suporte

- **Data:** 04/12/2026
- **Status:** aceita (detalhes da sessão de suporte a confirmar)

## Contexto

Cada restaurante entra com o próprio login e chega ao próprio painel. Os desenvolvedores precisam
acessar os dados dos clientes com facilidade para dar manutenção.

## Decisão

- Um banco para todos os clientes, separados por `estabelecimento_id` e RLS.
- Cada usuário pertence a um único estabelecimento.
- Desenvolvedores ficam em `suporte_plataforma`, fora dos estabelecimentos. Para ver os dados de um
  cliente, abrem uma sessão com motivo, válida por 4 horas, usando segundo fator.
- Suporte não aprova compras. Acessos e alterações ficam registrados e visíveis ao gestor.

## Alternativas descartadas

- **Suporte vendo tudo o tempo todo:** uma conta vazada ou um filtro esquecido exporia todos os clientes.
- **Usar a senha do cliente ou a chave secreta no dia a dia:** sem registro de quem fez o quê.
- **Um banco por cliente:** custo e manutenção incompatíveis com a projeção.

## Consequências

Quem precisar atuar em mais de um estabelecimento (por exemplo, dono de duas lojas) precisará de um
login por loja. Mudar isso depois exige uma tabela de vínculo e ajuste das funções do schema `app`.
Os termos de uso devem informar o acesso de suporte (LGPD).
