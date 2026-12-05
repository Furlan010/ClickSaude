# ClickSaúde 2.0 — configuração e publicação

## O que já está no pacote

- Landing page responsiva com identidade visual renovada.
- Formulário SmartFlow em seis etapas.
- Envio de solicitações por função SQL do Supabase (não libera leitura pública dos dados).
- Chat com respostas automáticas informativas e opção de solicitar atendimento humano.
- Painel privado para consultar solicitações, atualizar status, ver conversas e responder visitantes.
- Vídeo local da recepcionista virtual e legenda VTT.

## 1. Criar o banco Supabase

1. Acesse https://supabase.com/ e crie um projeto.
2. No painel do projeto, abra **SQL Editor**.
3. Cole e execute todo o conteúdo de `supabase.sql`.
4. Em **Project Settings → API**, copie a **Project URL** e a chave pública **anon/publishable**. Não copie a `service_role`.
5. Abra `config.js` e preencha `supabaseUrl` e `supabaseAnonKey`.

Exemplo:

```js
window.CLICK_SAUDE_CONFIG = {
  supabaseUrl: "https://SEU-PROJETO.supabase.co",
  supabaseAnonKey: "SUA_CHAVE_PUBLICA_ANON",
  whatsappNumber: "5515999999999",
  clinicName: "ClickSaúde"
};
```

O número de WhatsApp é opcional e deve conter DDI + DDD + número, apenas dígitos.

## 2. Criar o usuário administrador

1. No Supabase, abra **Authentication → Users → Add user**.
2. Crie o e-mail e a senha que serão usados no painel.
3. Copie o UUID desse usuário.
4. No SQL Editor, execute substituindo o UUID:

```sql
insert into public.admin_users(user_id)
values ('COLE-AQUI-O-UUID-DO-USUARIO');
```

5. Publique o site e acesse `/admin.html` para entrar.

O painel também verifica a tabela `admin_users`. Criar uma conta no Auth, sozinho, não concede acesso administrativo.

## 3. Publicar

O projeto é estático: publique a pasta `click-saude` inteira em um host que sirva arquivos HTML/CSS/JS. Mantenha a estrutura `assets/` para que vídeo e legendas sejam encontrados. Não publique apenas o `index.html`.

Depois da publicação, teste:

- página inicial em celular e computador;
- vídeo e legendas;
- envio de uma solicitação de teste;
- recebimento da solicitação no `/admin.html`;
- abertura do chat, pedido de atendente e resposta pelo painel;
- atualização do status de uma solicitação.

## 4. Importante antes de anunciar

- O chat tem respostas automáticas informativas, não é um sistema de triagem clínica nem um canal de emergência.
- A solicitação não confirma consulta e não garante atestado, receita ou qualquer conduta.
- O site coleta dados pessoais e um relato que pode conter dados de saúde. Antes de produção, publique um Aviso de Privacidade revisado pelo responsável jurídico/encarregado LGPD, defina prazo de retenção, responsáveis pelo acesso e rotina de exclusão.
- Ative proteção anti-spam/rate limit no host (por exemplo, Turnstile/WAF) antes de campanhas pagas. O SQL não substitui controles anti-abuso.
- Configure e valide o domínio, HTTPS, políticas de autenticação e recuperação de senha.
- Não coloque chave `service_role`, senha, token administrativo ou segredo em `config.js`.
- O administrador deve usar senha exclusiva e autenticação multifator quando disponível.

## 5. Sobre a hospedagem

Você marcou “outro” e ainda não informou qual serviço. O pacote não está preso a Cloudflare ou Netlify; pode ser publicado em outro host estático. A configuração específica de domínio/roteamento dependerá do provedor escolhido.
