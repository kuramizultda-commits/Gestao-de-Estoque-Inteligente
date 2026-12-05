Written for: você, que vai criar e configurar os projetos no Supabase.

# Guia: integração com o Supabase

Este guia leva do zero até o banco pronto para o sistema. Siga na ordem. Cada passo diz **o que
fazer**, **onde fazer** e **como saber que deu certo**.

> **Regra de ouro:** a chave **secreta** (`service_role` ou "secret key") nunca vai para o
> navegador, nunca vai para o GitHub e nunca vai para o chat. Ela fica só no painel da Vercel e no
> arquivo `.env.local` da sua máquina.

## Sumário

1. [Criar os três projetos](#1-criar-os-três-projetos)
2. [Configurar a autenticação](#2-configurar-a-autenticação)
3. [Pegar as chaves de acesso](#3-pegar-as-chaves-de-acesso)
4. [Aplicar o banco (migrations)](#4-aplicar-o-banco-migrations)
5. [Criar o primeiro cliente e o primeiro gestor](#5-criar-o-primeiro-cliente-e-o-primeiro-gestor)
6. [Criar a conta de suporte](#6-criar-a-conta-de-suporte)
7. [Ligar o sistema na Vercel](#7-ligar-o-sistema-na-vercel)
8. [Backup](#8-backup)
9. [Checklist final](#9-checklist-final)
10. [Problemas comuns](#10-problemas-comuns)

---

## 1. Criar os projetos

São dois projetos separados no Supabase. Não misture dados entre eles.

| Projeto | Nome | Para quê | Plano |
|---|---|---|---|
| Desenvolvimento | `kuramizu-dev` (ref `jsjmxdsvbsjlwsdkjkjp`) | Testes do dia a dia, prévias da Vercel e a **demonstração** | Gratuito |
| Produção | `kuramizu-prod` (ref `robmzoyztrcztqzjtkeo`) | Clientes reais | Gratuito hoje; Pro antes do primeiro cliente pagante (backup diário, RNF08) |

A demonstração não tem projeto próprio: ela é um estabelecimento marcado como `eh_demo` dentro do
`kuramizu-dev` (a "Padaria Pão Dourado"). A função `app.semear_demonstracao` cria os dados e o botão
**Restaurar demonstração** (tela `/demo`) volta tudo ao estado inicial. Se um dia a demonstração
precisar ficar isolada, crie um terceiro projeto e repita este guia nele.

Os dois projetos já existem, em São Paulo. O passo a passo abaixo serve para recriar um deles.

**Passo a passo:**

1. Acesse [supabase.com/dashboard](https://supabase.com/dashboard) e entre com sua conta.
2. Clique em **New project**.
3. Organização: escolha a organização da KuraMizu (crie uma se não existir).
4. **Name:** o nome sugerido acima.
5. **Database Password:** clique em *Generate a password* e **salve num gerenciador de senhas**.
   Ela não aparece de novo.
6. **Region:** escolha **South America (São Paulo)**. Isso reduz a latência para o cliente
   (RNF09). Não dá para mudar depois sem recriar o projeto.
7. Clique em **Create new project** e espere alguns minutos.

**Como saber que deu certo:** o painel abre com o menu lateral (Table Editor, SQL Editor etc.) e
o status "Healthy" no topo.

Depois de criar, anote o **Project ref** de cada um (aparece em *Project Settings →
General* e no endereço do navegador, algo como `abcdefghijklmnop`). Você vai precisar dele no passo 4.

---

## 2. Configurar a autenticação

Faça isso nos dois projetos, **desenvolvimento e produção**.

### 2.1 Desligar o cadastro aberto

Ninguém se cadastra sozinho: os usuários entram por convite (ADR 0002).

1. Menu **Authentication → Sign In / Providers** (ou **Providers**, dependendo da versão).
2. Em **Email**, deixe o provedor **ligado**.
3. Desligue **Allow new users to sign up**.

**Como saber que deu certo:** a opção está desligada e o provedor Email está ativo.

### 2.2 Senha mínima

1. **Authentication → Sign In / Providers → Email** (ou **Password Requirements**).
2. Defina **Minimum password length: 8**.

### 2.3 Verificação em duas etapas (para o suporte)

A conta de suporte exige um segundo fator (TOTP, app autenticador). O cadastro do fator é feito na
própria tela `/suporte`, no primeiro acesso. No Supabase, só ligue a opção:

1. **Authentication → Multi-Factor** (ou **MFA**).
2. Ligue **TOTP** em *Enroll* e em *Verify*.

### 2.4 Endereços de retorno

Os links de "esqueci a senha" e de convite voltam para o sistema. Eles precisam estar na lista.

1. **Authentication → URL Configuration**.
2. **Site URL:** o endereço principal do sistema.
   - Produção: `https://app.seudominio.com.br` (quando tiver o domínio).
   - Enquanto não tiver domínio, use o endereço da Vercel: `https://estoquegestor-kuramizu.vercel.app`
     no projeto de produção e `https://estoquegestor-kuramizu-teste.vercel.app` no de desenvolvimento.
3. **Redirect URLs:** o link de "esqueci a senha" volta para `/auth/callback`. Adicione, uma por
   linha:
   - `http://localhost:3000/auth/callback`
   - `https://estoquegestor-kuramizu.vercel.app/auth/callback` (produção)
   - `https://estoquegestor-kuramizu-teste.vercel.app/auth/callback` (testes; só no projeto de desenvolvimento)
   - `https://*-kura-mizu.vercel.app/auth/callback` (prévias da Vercel; só no projeto de desenvolvimento)
   - `https://app.seudominio.com.br/auth/callback` (quando existir)

**Como saber que deu certo:** os endereços aparecem na lista de *Redirect URLs* e o e-mail de
recuperação leva para a tela "Nova senha".

### 2.5 E-mail (Resend)

Sem isso, o Supabase envia e-mails pelo servidor padrão dele, que tem limite baixo e cai no spam.

1. **Project Settings → Authentication** (ou **Auth → SMTP Settings**), seção **SMTP Settings**.
2. Ligue **Enable Custom SMTP** e preencha, com os dados do Resend (o passo a passo do Resend está
   na seção 2.6):
   - **Host:** `smtp.resend.com`
   - **Port:** `465`
   - **Username:** `resend`
   - **Password:** a chave de API do Resend
   - **Sender email:** um endereço do domínio verificado no Resend, por exemplo
     `nao-responda@seudominio.com.br`
   - **Sender name:** `EstoqueGestor`
3. Salve.

### 2.6 Resend: o que você precisa fazer lá

1. Crie uma conta em [resend.com](https://resend.com).
2. **Domains → Add Domain:** informe o domínio que você usa. O Resend mostra registros DNS
   (SPF, DKIM e DMARC). Cadastre-os no seu provedor de domínio e clique em **Verify**.
   Sem isso, os e-mails vão para o spam.
3. **API Keys → Create API Key:** permissão *Sending access*. Copie a chave (ela aparece uma vez).

**Como saber que deu certo:** o domínio aparece como *Verified* no Resend.

---

## 3. Pegar as chaves de acesso

1. Abra o projeto, depois **Project Settings → API Keys** (ou **API**, em versões antigas).
2. Você vai ver dois valores:

| Nome no painel | Vai para a variável | Pode ir ao navegador? |
|---|---|---|
| **Project URL** | `NEXT_PUBLIC_SUPABASE_URL` | Sim |
| **Publishable key** (`sb_publishable_...`) | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sim |
| **Secret key** (`sb_secret_...`) | `SUPABASE_SECRET_KEY` | **Não** |

Se o seu painel mostrar as chaves antigas (`anon` e `service_role`), use a `anon` para a
publishable e a `service_role` para a secreta. O funcionamento é o mesmo.

### 3.1 Na sua máquina (desenvolvimento)

1. Na pasta do projeto, copie o modelo:
   ```bash
   cp .env.example .env.local
   ```
2. Abra `.env.local` e preencha com os valores do projeto **desenvolvimento**.
3. Não renomeie nem commite esse arquivo. O `.gitignore` já o protege.

---

## 4. Aplicar o banco (migrations)

As migrations estão em `supabase/migrations/`. Elas criam as tabelas, as regras de acesso e o
histórico imutável. Rode-as primeiro no projeto de **desenvolvimento**.

### 4.1 Instalar e conectar o CLI

Na pasta do projeto, no terminal:

```bash
npx supabase@latest login
npx supabase@latest link --project-ref <Project ref do desenvolvimento>
```

- O `login` abre o navegador para você autorizar.
- O `link` pede a senha do banco (a que você salvou no passo 1).

### 4.2 Aplicar

```bash
npx supabase@latest db push
```

O CLI lista as migrations pendentes e pede confirmação. Confirme.

**Como saber que deu certo:** no final aparece algo como "Finished supabase db push". Depois, no
painel, **Table Editor** mostra as tabelas (`estabelecimento`, `usuario`, `produto`, etc.).

> **Situação em dezembro de 2026:** as quatro migrations estão aplicadas nos dois projetos, com o
> histórico registrado em `supabase_migrations.schema_migrations`; o próximo `db push` só envia as
> novas. O `kuramizu-prod` ainda não tem nenhum usuário. Se o `db push` der erro, **copie a
> mensagem inteira** e envie para quem desenvolve; não tente corrigir sozinho.

### 4.3 Conferir se as regras estão ativas

No **SQL Editor**, rode:

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;
```

**Resultado esperado:** todas as linhas com `rowsecurity = true`.

Se alguma tabela aparecer com `false`, pare e me avise.

### 4.4 Repetir na produção

Faça o mesmo `link` + `db push` no `kuramizu-prod`. A produção só recebe migrations depois que o
desenvolvimento estiver validado. **Não rode `app.semear_demonstracao` na produção**: a padaria
fictícia vive só no desenvolvimento.

---

## 5. Criar o primeiro cliente e o primeiro gestor

**Caminho normal:** entre com a conta de suporte (seção 6), abra `/suporte` e use **Novo
cliente**. A tela cria o estabelecimento e o login do gestor, e mostra uma senha provisória uma
única vez. Depois disso, o próprio gestor cria os acessos da equipe na tela **Usuários**.

**Caminho manual** (só se a tela de suporte não estiver disponível), no **SQL Editor**:

### 5.1 Criar o usuário de login

1. **Authentication → Users → Add user → Create new user**.
2. E-mail e senha temporária.
3. Marque **Auto Confirm User** (o e-mail não precisa de confirmação).
4. Copie o **UID** do usuário criado (uma sequência tipo `a1b2c3d4-...`).

### 5.2 Criar o estabelecimento e vincular o gestor

No **SQL Editor**, rode (substitua os valores entre `< >`):

```sql
-- 1. O estabelecimento (o cliente)
insert into public.estabelecimento (nome)
values ('Padaria Exemplo')
returning id;
-- Copie o id que aparecer.

-- 2. O gestor, ligado a esse estabelecimento
insert into public.usuario (id, estabelecimento_id, nome, perfil)
values (
  '<UID copiado no passo 5.1>',
  '<id do estabelecimento>',
  'Nome do gestor',
  'gestor'
);
```

**Como saber que deu certo:** `select * from public.usuario;` mostra a linha com o perfil `gestor`.

Para criar a **equipe**, repita o passo 5.1 com outro e-mail e insira na tabela `usuario` com
`perfil = 'equipe'`.

> Usuário sem linha na tabela `usuario` **não entra** no sistema, mesmo tendo login. É proposital.

---

## 6. Criar a conta de suporte

A conta de suporte é a **sua** (dos desenvolvedores). Ela enxerga os clientes só com sessão aberta
e segundo fator. Crie **uma conta por pessoa**; nunca compartilhe.

1. **Authentication → Users → Add user → Create new user** com o seu e-mail. Auto Confirm: sim.
2. Copie o UID.
3. No **SQL Editor**:

```sql
insert into public.suporte_plataforma (usuario_id, nome)
values ('<UID do suporte>', 'Seu nome');
```

**Como saber que deu certo:** a linha aparece em `select * from public.suporte_plataforma;`.

**Primeiro acesso:** entre no sistema com esse e-mail. Você cai em `/suporte`, que pede para
cadastrar o app autenticador (Google Authenticator, Authy ou 1Password): leia o QR code e digite o
código de 6 dígitos. Nos acessos seguintes, a tela só pede o código. Com o segundo fator validado,
você vê a lista de clientes e pode abrir uma sessão de suporte, que fica registrada e aparece para
o gestor do cliente na tela **Usuários**. O suporte nunca aprova pedidos.

---

## 7. Ligar o sistema na Vercel

O projeto na Vercel se chama **`estoquegestor`** e responde em dois endereços:

| Endereço | Para quem | Publica | Banco |
|---|---|---|---|
| `https://estoquegestor-kuramizu.vercel.app` | Clientes | Deploy de produção | `kuramizu-prod` |
| `https://estoquegestor-kuramizu-teste.vercel.app` | Testes e desenvolvimento | Branch `VScode-Claude` | `kuramizu-dev` |

A Vercel não aceita ponto no nome de um endereço `.vercel.app`; por isso o hífen. Os endereços
antigos (`sl-system-kuramizu`, `sl-system-demo`, `kuramizu-gestao-estoque`) continuam ligados.

As variáveis ficam em **Settings → Environment Variables**:

| Nome | Production (`kuramizu-prod`) | Preview (`kuramizu-dev`) |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | configurada | configurada |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | configurada | configurada |
| `SUPABASE_SECRET_KEY` (Sensitive) | configurada | configurada |
| `RESEND_API_KEY` (Sensitive) | configurada | configurada |
| `EMAIL_REMETENTE` | **falta**: `EstoqueGestor <nao-responda@seudominio.com.br>`, com domínio verificado no Resend | **falta** |
| `NEXT_PUBLIC_APP_URL` | `https://estoquegestor-kuramizu.vercel.app` | não precisa: o sistema usa o endereço da própria prévia |

Sem `EMAIL_REMETENTE`, o botão "Enviar por e-mail" da cotação avisa que o e-mail não está
configurado; link e WhatsApp continuam funcionando.

As funções do servidor rodam em São Paulo (`gru1`), perto do banco.

**Publicação automática:** conecte o repositório em **Settings → Git** do projeto `estoquegestor`.
Depois disso, cada push numa branch gera uma prévia e cada merge na `main` publica em produção.

**Marque a variável `SUPABASE_SECRET_KEY` como *Sensitive*** (opção que aparece ao criar), para que
ela não possa ser lida depois no painel.

3. Depois de salvar, faça um **novo deploy** (Deployments → ⋯ → Redeploy). Variáveis só valem
   para deploys criados depois delas.

**Como saber que deu certo:** abrir o endereço da Vercel mostra a tela de login do EstoqueGestor, e a
página `/financeiro` redireciona para `/login` em vez de mostrar erro.

> **Preview e produção:** as prévias (cada branch ou pull request) usam o projeto
> **desenvolvimento**, com a padaria de demonstração. As prévias abrem sem login na Vercel; o
> endereço fixo para testes é `https://estoquegestor-kuramizu-teste.vercel.app`.

---

## 8. Backup

O Supabase Pro faz backup diário automático (RNF08). Verifique:

1. **Project Settings → Add-ons** ou **Database → Backups**: confira que o backup diário está ativo.
2. Antes do primeiro piloto, **teste uma restauração** num projeto descartável. Backup que nunca
   foi restaurado não é garantia.

---

## 9. Checklist final

Marque conforme concluir.

**Projetos**
- [ ] `kuramizu-dev`, `kuramizu-demo` e `kuramizu-prod` criados em São Paulo.
- [ ] Senhas do banco guardadas num gerenciador.

**Autenticação (nos três)**
- [ ] Cadastro aberto desligado.
- [ ] Senha mínima de 8 caracteres.
- [ ] TOTP ligado.
- [ ] Site URL e Redirect URLs configurados.
- [ ] SMTP do Resend configurado.

**Resend**
- [ ] Domínio verificado (SPF, DKIM, DMARC).
- [ ] Chave de API criada com permissão de envio.

**Banco**
- [ ] `db push` aplicado no desenvolvimento, sem erro.
- [ ] Todas as tabelas com RLS ligado (passo 4.3).
- [ ] `db push` aplicado em demonstração e produção.

**Vercel**
- [ ] Variáveis do passo 7 cadastradas.
- [ ] Redeploy feito após cadastrar as variáveis.

**Backup**
- [ ] Backup diário ativo em produção.

---

## 10. Problemas comuns

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| `db push` pede senha e não aceita | Senha digitada errada ou sem a senha do banco | Redefina em *Project Settings → Database → Reset database password* e use a nova |
| Erro `permission denied for schema auth` | Migration rodada com o usuário errado | Use sempre o `db push` do CLI, não cole SQL no editor |
| Usuário faz login e cai numa tela vazia ou no login de novo | Falta a linha em `usuario` | Rode o passo 5.2 |
| "Supabase não configurado" na Vercel | Variáveis não cadastradas, ou deploy feito antes | Passo 7, depois redeploy |
| E-mail de recuperação não chega | SMTP não configurado, ou domínio não verificado | Passos 2.5 e 2.6 |
| E-mail chega no spam | Registros DNS do Resend incompletos | Confira SPF, DKIM e DMARC no Resend |
| Link de redefinição abre erro de URL | Redirect URL não cadastrada | Passo 2.4 |

---

**Quando terminar, me envie** (nesta ordem):

1. O **Project ref** dos três projetos. Não é segredo.
2. A **mensagem completa** de qualquer erro do `db push` ou do passo 4.3.
3. A confirmação de que as variáveis da Vercel foram cadastradas (sem enviar os valores).

**Não me envie** a senha do banco, a secret key nem a chave do Resend pelo chat. Cadastre-as direto
na Vercel e no `.env.local`. Se precisar que eu as configure, me avise antes para combinarmos a forma
segura.
