# MjStore: site (Expo, build web)

Loja de camisas de futebol clássicas. O site é gerado com Expo (React Native Web) e conversa com o back-end em Java (`../backend`).

## Rodar na sua máquina
```bash
# 1) back-end (veja backend/README.md): precisa de CORS_ORIGINS=http://localhost:8081 e APP_URL=http://localhost:8081
# 2) site
npm install
EXPO_PUBLIC_API_URL=http://localhost:8080 npm run web      # http://localhost:8081
```

## Gerar o site para publicar
```bash
EXPO_PUBLIC_API_URL=https://api.suaLoja.com.br SITE_URL=https://www.suaLoja.com.br npm run build:web
```
Gera a pasta `dist/` (arquivos estáticos). O comando:
- recusa API que não seja `https://` (só `localhost` passa, para testes) e confere que o site embutiu mesmo a URL pedida;
- escreve os cabeçalhos de segurança em `dist/_headers` (inclui a política de conteúdo/CSP liberando só o seu site e a sua API);
- gera `robots.txt` e, se a API estiver no ar, `sitemap.xml` com todas as camisas (gere de novo depois de cadastrar produtos).

### Hospedagem
Qualquer hospedagem de arquivos estáticos com HTTPS (Cloudflare Pages, Netlify, Vercel...). Duas regras são obrigatórias:
1. **Qualquer endereço abre o `index.html`** (o site é uma página única com endereços reais como `/produto/3`). `dist/_redirects` já traz a regra para Cloudflare Pages e Netlify; em outras, configure o equivalente.
2. **Aplique os cabeçalhos de `dist/_headers`** (Cloudflare Pages e Netlify leem o arquivo sozinhos; em outras, copie-os para a configuração).

### Domínio
Use o site e a API **no mesmo domínio**, por exemplo `www.suaLoja.com.br` e `api.suaLoja.com.br`. É assim que o cookie de sessão (HttpOnly) funciona. Em domínios diferentes, o back precisa de `COOKIE_SAMESITE=None`. O back também precisa de `CORS_ORIGINS` e `APP_URL` com o endereço do site.

## Pagamento
Só Pix, direto na conta da loja: o pedido mostra o QR Code e o "copia e cola". Quem confirma o recebimento é o dono, no painel (aba Pedidos). Não há cartão nem gateway de pagamento.

## Endereços do site
`/` início · `/camisas?f=sel&k=...&q=...` catálogo (filtros na URL) · `/produto/{id}` · `/sacola` · `/pedido/{id}?token=...` (link dos e-mails; mostra o QR Code do Pix) · `/pedidos` · `/rastreio` · `/conta` · `/redefinir-senha?token=...` · `/legal/{privacidade|termos|trocas|empresa}` · `/admin?aba=...` (painel).
Sacola, pedidos, conta e painel saem com `noindex`.

## Dados da empresa e textos legais
Em `src/config.js` preencha `EMPRESA` (razão social, CNPJ, endereço, e-mail) e confirme `TROCAS` com o dono. Os textos de `src/legal.js` são um **modelo**: peça revisão a um advogado antes de publicar.

## Como o site guarda dados
- **Token de acesso:** só na memória da página. **Renovação da sessão:** cookie `HttpOnly` do back (o JavaScript não o lê).
- **Neste navegador (localStorage):** sacola, pedidos feitos sem conta (com a senha de acesso de cada pedido), escolha de privacidade. O botão "Apagar os dados deste navegador" em Minha conta limpa tudo.
- Estatísticas de uso só são enviadas se a pessoa permitir no aviso de privacidade.

## Limites desta versão
- O site é uma **página única** com endereços reais: o Google precisa executar o JavaScript para ver cada camisa. Gerar HTML pronto de cada camisa (renderização estática) é uma melhoria futura.
- Testado em navegador **simulado** (jsdom), com o back real e o e-mail e o ViaCEP simulados: 72 verificações de ponta a ponta (compra com Pix, cupom, painel com 2FA, conta, celular e computador). Também foi aberto no **Chromium real** (celular 390 px e computador 1280 px, com a CSP aplicada), sem erros. **Falta Safari, Firefox e aparelhos de verdade.**
- Expo SDK 52: atualizar antes de publicar (o `npm audit` aponta alertas na ferramenta de build, que roda só na sua máquina).

## Efeitos e acessibilidade
Os efeitos visuais (entrada de página, retorno ao tocar ou passar o mouse, contorno de foco pelo teclado) estão em `public/app.css`. O arquivo respeita "reduzir movimento" do aparelho. Botões e áreas de toque têm no mínimo 44 px, e os campos de texto têm 16 px (evita o zoom automático do Safari no iPhone).
