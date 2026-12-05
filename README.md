# MjStore - site

Loja de camisas de futebol retro. React + Vite. Fala com a API do MjStore (Render) e paga por Pix.

## Onde mexer
- `src/config.js`: endereco da API e dados da empresa (rodape, Termos e Privacidade).
- `src/styles.css`: cores e visual.
- `src/pages/`: uma pagina por arquivo.
- `vercel.json`: seguranca. Se trocar o endereco da API, troque tambem em `img-src` e `connect-src`.

## Comandos
- `npm install` e `npm run dev`: abre em http://localhost:5173
- `npm run build`: gera a pasta `dist` (a Vercel faz isso sozinha a cada push na main)
- `npm run build:previa`: gera um unico HTML com API simulada, so para navegar e testar

## Vercel
Framework: Vite. Build: `npm run build`. Saida: `dist`. Nao precisa de variaveis de ambiente.

## Pendencias antes de vender
- Painel de administracao real (hoje existe apenas a simulacao da previa).
- Preencher `EMPRESA` em `src/config.js`.
- Revisao juridica dos textos legais.
