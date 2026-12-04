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

## 1. Criar os três projetos

Você vai ter três projetos separados no Supabase. Não misture dados entre eles.

| Projeto | Nome sugerido | Para quê | Plano |
|---|---|---|---|
| Desenvolvimento | `kuramizu-dev` | Testes do dia a dia | Gratuito |
| Demonstração | `kuramizu-demo` | Reunião com clientes (padaria fictícia) | Pro (a projeção prevê US$ 35/mês somando o projeto de demonstração) |
| Produção | `kuramizu-prod` | Clientes reais | Pro |

**Passo a passo (repita para cada projeto):**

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

Depois de criar os três, anote o **Project ref** de cada um (aparece em *Project Settings →
General* e no endereço do navegador, algo como `abcdefghijklmnop`). Você vai precisar dele no passo 4.

---

## 2. Configurar a autenticação

Faça isso nos projetos **desenvolvimento, demonstração e produção**.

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

A conta de suporte exige um segundo fator (TOTP, app autenticador). A tela para cadastrar esse
fator será feita na Etapa 2 do sistema. Por ora, só ligue a opção:

1. **Authentication → Multi-Factor** (ou **MFA**).
2. Ligue **TOTP** em *Enroll* e em *Verify*.

### 2.4 Endereços de retorno

Os links de "esqueci a senha" e de convite voltam para o sistema. Eles precisam estar na lista.

1. **Authentication → URL Configuration**.
2. **Site URL:** o endereço principal do sistema.
   - Produção: `https://app.seudominio.com.br` (quando tiver o domínio).
   - Enquanto não tiver domínio, use o endereço da Vercel, por exemplo
     `https://kuramizu-gestao-estoque-kura-mizu.vercel.app`.
3. **Redirect URLs:** adicione, uma por linha:
   - `http://localhost:3000/redefinir-senha`
   - `https://<endereço-da-vercel>/redefinir-senha`
   - `https://app.seudominio.com.br/redefinir-senha` (quando existir)

**Como saber que deu certo:** os três endereços aparecem na lista de *Redirect URLs*.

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
   - **Sender name:** `Gestão de Estoque`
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

> **Atenção:** este banco ainda não foi testado num Supabase real. Os testes rodaram num Postgres
> embarcado que imita o Supabase. Se o `db push` der erro, **copie a mensagem inteira** e me envie.
> Não tente corrigir sozinho: pode ser só um detalhe de versão.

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

### 4.4 Repetir em demonstração e produção

Faça o mesmo `link` + `db push` nos outros dois projetos. Use o Project ref de cada um.
A produção só deve receber migrations depois que o desenvolvimento estiver validado.

---

## 5. Criar o primeiro cliente e o primeiro gestor

Hoje o sistema ainda não tem tela de cadastro (ela entra na Etapa 2). Até lá, o primeiro cliente é
criado à mão, no **SQL Editor** do projeto. Faça isso no projeto **desenvolvimento** para testar.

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

**Ainda não funciona no sistema:** o acesso de suporte só fica completo na Etapa 2, quando o
cadastro do segundo fator for feito pelo próprio sistema. Até lá, a conta existe no banco mas não
tem tela.

---

## 7. Ligar o sistema na Vercel

Quando o projeto de **produção** estiver pronto:

1. Na Vercel, abra o projeto `kuramizu-gestao-estoque`.
2. **Settings → Environment Variables.** Crie estas variáveis:

| Nome | Valor | Ambientes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL | Production, Preview |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key | Production, Preview |
| `SUPABASE_SECRET_KEY` | Secret key | Production, Preview |
| `RESEND_API_KEY` | Chave do Resend | Production, Preview |
| `EMAIL_REMETENTE` | `Gestão de Estoque <nao-responda@seudominio.com.br>` | Production, Preview |
| `NEXT_PUBLIC_APP_URL` | Endereço público do sistema | Production, Preview |

**Marque a variável `SUPABASE_SECRET_KEY` como *Sensitive*** (opção que aparece ao criar), para que
ela não possa ser lida depois no painel.

3. Depois de salvar, faça um **novo deploy** (Deployments → ⋯ → Redeploy). Variáveis só valem
   para deploys criados depois delas.

**Como saber que deu certo:** abrir o endereço da Vercel mostra a tela de login (ainda com
conteúdo provisório), e a página `/financeiro` redireciona para `/login` em vez de mostrar erro.

> **Preview e produção:** as prévias (cada pull request) usam as mesmas variáveis. Por isso, em
> *Preview* aponte para o projeto **desenvolvimento**, não para o de produção. Se preferir
> separar, crie a variável só para *Production*.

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
