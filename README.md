# ClickSaúde — protótipo de site e painel administrativo

## Arquivos
- `index.html`: site público e formulário inicial demonstrativo.
- `admin.html`: login e painel administrativo demonstrativo.
- `styles.css`: identidade visual responsiva.
- `app.js`: menu, animações e validação do formulário.
- `admin.js`: autenticação simulada e registros fictícios do painel.

## Como abrir
1. Extraia o ZIP.
2. Abra a pasta no VS Code.
3. Abra `index.html` com Live Server (ou abra diretamente no navegador).
4. Acesse o painel pelo link “Acesso administrativo” no rodapé.

## Login de demonstração
- E-mail: `admin@clicksaude.demo`
- Senha: `ClickSaude2026!`

**Atenção:** esse login é apenas uma simulação no navegador. Não oferece segurança real. Os registros no painel são fictícios. O formulário não envia nem armazena dados. Não publique nem use para receber dados pessoais ou de saúde reais.

## Antes de produção
Será necessário integrar um backend seguro (por exemplo, API + banco de dados), autenticação robusta com MFA, perfis e permissões, criptografia em trânsito e em repouso, logs de auditoria, política de retenção e exclusão, consentimento e aviso de privacidade revisados, além de adequação à LGPD. Dados de saúde são dados pessoais sensíveis. O acesso a informações clínicas deve ser limitado a profissionais autorizados e à equipe estritamente necessária.

A avaliação clínica e a eventual emissão de atestado, receita ou relatório são decisões exclusivas do profissional habilitado, após avaliação individual. O site não promete nem pré-aprova documentação médica. Situações de urgência devem ser direcionadas a atendimento presencial; no Brasil, SAMU 192.

## Personalização
- Configure o número oficial do WhatsApp em `app.js` e remova o aviso demonstrativo apenas quando o canal estiver validado.
- Substitua imagens externas por imagens próprias/licenciadas antes de publicar.
- Inclua identificação jurídica, responsável técnico, registros profissionais e políticas verdadeiras da operação.
