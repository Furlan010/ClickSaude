# Publicação na Vercel

Este projeto é estático (HTML, CSS e JavaScript puro). Não precisa de etapa de build nem de framework.

## Deploy

1. Importe o repositório/pasta do projeto na Vercel.
2. Framework Preset: **Other**.
3. Build Command: deixar vazio.
4. Output Directory: `.` (raiz do projeto).
5. Root Directory: diretório que contém `index.html`.
6. Publique.

Mantenha `assets/` junto com `index.html`, `styles.css`, `app.js`, `config.js` e `admin.html`.

Antes de receber dados reais, configure Supabase seguindo `SETUP.md`. Não publique chave `service_role` ou segredos no frontend.
