# Checklist para entregar a MjStore ao cliente (site, só web, pagamento só por Pix)

Legenda: [x] feito e testado · [~] código pronto, falta configurar, publicar ou verificar · [ ] a fazer · **(a verificar)\*** = depende de serviço externo ou de navegador real, e foi testado só contra simulação.

**Situação geral:** o **site (Expo, build web) está ligado ao back-end em Java** e o pagamento é **só Pix, direto na conta da loja** (QR Code e copia e cola). Não há cartão nem Mercado Pago. Testes: 52 no back (Postgres real) e **72 verificações de ponta a ponta** com o site num navegador simulado contra o back real (compra com Pix, cupom, painel com login em dois passos, conta, celular e computador). **Falta:** testar em Chrome, Safari e Firefox de verdade, pagar um Pix real de teste, usar as contas reais (e-mail), publicar com o domínio e atualizar o Expo SDK.

## Do cliente (dono da loja)
- [x] CNPJ: o dono já tem
- [ ] Confirmar a conta bancária da empresa e **escolher a chave Pix da loja** (de preferência a chave do CNPJ). Sem ela o site não aceita pedido
- [ ] Combinar a **rotina de conferir o Pix**: quem confere o extrato, em que horários, e em quanto tempo o cliente é avisado (a confirmação é manual)
- [ ] Fornecer fotos reais de cada camisa (o dono envia pelo painel, na aba Produtos)
- [ ] Confirmar nomes, descrições, preços, tamanhos e quantidade em estoque
- [ ] Confirmar o número de WhatsApp e os dados de contato
- [ ] Passar razão social, CNPJ e endereço da loja (vão no rodapé, nos termos e nos e-mails; preencher em `src/config.js`)
- [ ] Decidir sobre o uso de nomes e escudos de clubes e seleções. Isso pode exigir autorização das marcas, ou a loja usa nomes genéricos
- [~] Definir a política de trocas e devoluções (7 dias de arrependimento na compra online; reembolso por Pix). Texto-modelo pronto; o dono confirma e um advogado revisa
- [ ] Decidir sobre nota fiscal: com o CNPJ, falar com o contador (regime tributário, se precisa emitir, qual emissor usar). Não está incluída no back
- [ ] Escolher e registrar o **domínio** (ex.: `www.suaLoja.com.br` para o site e `api.suaLoja.com.br` para a API, no mesmo domínio) e definir os e-mails do domínio

## Segurança
- [x] Login real do admin com senha forte e verificação em dois passos (app autenticador + 8 códigos de recuperação), no site
- [x] Dados da loja (produtos, estoque, cupons, pedidos) em banco seguro, com acesso só pela API autenticada. Num banco Supabase, o RLS fica ligado em todas as tabelas e os papéis `anon` e `authenticated` ficam sem acesso (migração V4, testada)
- [ ] No Supabase, **desligar a Data API** do projeto (segunda camada) e **trocar a senha do banco** se ela já foi colada em chat, e-mail ou arquivo; a string de conexão só vai nas variáveis de ambiente da hospedagem
- [x] Limite de tentativas de login e de uso abusivo (por IP e rota, e bloqueio de conta)
- [x] Registro de quem alterou preço, estoque, cupom, configuração ou pedido (aba Histórico do painel), incluindo quem confirmou cada Pix
- [x] Sessão no navegador em **cookie HttpOnly**, com defesa contra CSRF; o token de acesso fica só na memória da página
- [x] CORS: a API só aceita chamadas do endereço do site em `CORS_ORIGINS`
- [x] O build do site recusa API que não seja `https://` e confere que embutiu a URL certa
- [~] HTTPS em tudo: o back recusa HTTP em produção; o certificado vem da hospedagem do site e da API
- [~] Cabeçalhos de segurança e CSP: gerados em `dist/_headers` (Cloudflare Pages e Netlify leem sozinhos). **Falta** conferir no navegador real **(a verificar)\***
- [~] Backup automático criptografado, com teste de restauração. Falta agendar em produção, copiar para fora do servidor e restaurar no ambiente real **(a verificar)\***
- [~] Bibliotecas: o back tem só 4 dependências (falta rodar `mvn -Pseguranca verify`). No site, o `npm audit` aponta 27 alertas: quase todos na ferramenta de build do Expo (rodam só na sua máquina). Um fica dentro do site: `decode-uri-component` (via `query-string`, travamento da aba de quem abrir um link malformado). A correção exige subir o Expo SDK

## Pagamentos
- [x] **Pix direto na conta da loja**: o pedido mostra o QR Code e o "copia e cola" (BR Code com o número do pedido como identificador); o back confere que o código é idêntico ao do código original
- [~] Dados do Pix (`PIX_CHAVE`, `PIX_NOME`, `PIX_CIDADE`): variáveis do servidor. Em produção o back **se recusa a iniciar** sem a chave
- [x] Confirmar o Pix **manualmente pelo painel** (testado): o dono confere o extrato e confirma; o cliente pode avisar "Já paguei" ou mandar o comprovante pelo WhatsApp, e o Resumo destaca os "Pix para conferir"
- [ ] **Ler o QR Code com o app de um banco de verdade e pagar um valor baixo** para validar o código ponta a ponta **(a verificar)\***
- [x] Baixa de estoque uma única vez ao confirmar; nunca fica negativo; conflito de estoque avisa a loja; cancelar devolve estoque e cupom
- [x] Pedidos sem pagamento expiram (48 h, ajustável no painel) e devolvem estoque e cupom
- [x] Cupons do painel valendo no pedido, com limite de usos
- [ ] (Futuro, opcional) Confirmação automática do Pix por API de um banco ou provedor, se o volume de pedidos crescer. Hoje dois pedidos do mesmo valor podem ser confundidos no extrato

## Pedidos e entrega
- [x] Frete pelo CEP: o site pede ao back (Melhor Envio com preço real; tabela por região como plano B) **(a verificar)\***
- [x] Pedidos com status (aguardando, pago, separado, enviado, entregue) e histórico, no site e no painel
- [x] Confirmação por e-mail, com link do pedido, fila e nova tentativa **(a verificar)\*** com o Resend real
- [x] Tela de rastreio com o código dos Correios; eventos reais só com contrato **(a verificar)\***
- [x] Conta do cliente com histórico de pedidos, endereços, trocar senha, baixar e excluir os dados

## Loja e painel
- [x] Cadastrar produtos (com fotos), preços, estoque, vitrines, cupons e configurações pelo painel
- [x] Alterações valendo para todos os clientes (tudo no banco central)
- [x] Painel: pedidos (confirmar Pix, separar, enviar com rastreio, cancelar), administradores, backups, solicitações de privacidade

## Textos legais
- [~] Política de privacidade e termos de uso (LGPD): texto-modelo, já ajustado para Pix e com a seção de cookies; falta preencher os dados da empresa e a **revisão do advogado**
- [x] Aviso de privacidade em faixa (não bloqueia o site); estatísticas só se a pessoa permitir; o back guarda o registro, exporta e exclui os dados
- [~] Política de cookies: o site usa só um cookie de sessão essencial (descrito na política); o advogado confirma
- [~] Política de trocas e dados da empresa visíveis no site (rodapé e página própria)
- [ ] Informações obrigatórias do e-commerce em lugar visível (razão social e CNPJ, endereço físico e eletrônico, preço total com frete, prazo de entrega, condições de pagamento e direito de arrependimento; Decreto 7.962/2013). Confirmar com o advogado

## Testes e publicação
- [x] Site com URLs reais: `/produto/3`, `/pedido/{id}`, filtros na URL, botão Voltar, link direto funcionando
- [x] Teste de ponta a ponta contra o back real (72 verificações), em navegador simulado, nos layouts de computador e de celular
- [x] Testado no **Chromium de verdade** (o motor do Chrome e do Edge), com a política de segurança (CSP) aplicada, em tamanho de **celular (390 px)** e de **computador (1280 px)**: loja, compra com Pix, página do pedido, conta e painel inteiro; sem erros no console, sem violação de CSP e sem rolagem lateral. O QR Code da tela foi decodificado e o checksum do Pix conferido
- [x] **Compra com toques reais** (não cliques de mouse) em **iPhone 13 e Pixel 7 emulados**: tocar na camisa, escolher o tamanho, sacola, pagar, QR Code lido e "Copiar código Pix". Campos de texto com 16 px (o Safari do iPhone não dá zoom ao digitar) e botões com pelo menos 44 px de altura
- [x] **Animações e retorno visual** (em `public/app.css`): entrada suave de cada página e do aviso de privacidade, botão que escurece ao passar o mouse e ao tocar, foco visível pelo teclado (Tab), botão desabilitado sem reação, e **nenhuma animação** se o aparelho estiver com "reduzir movimento". São efeitos discretos de propósito
- [ ] Testar em **Safari (iPhone e Mac) e Firefox de verdade** (neste ambiente só havia o motor do Chrome), e em **aparelhos reais**: toque, teclado do celular cobrindo campos, e a **câmera do celular lendo o QR Code** na tela do computador
- [ ] Testar a compra inteira com Pix, do carrinho à confirmação no painel, com o banco real
- [~] Trocar os desenhos das camisas por **fotos reais**: ferramenta pronta e testada (`tools/fotos_para_sql.py`, veja `tools/LEIA-ME-FOTOS.md`); falta o dono enviar as fotos, rodar os SQL no Supabase e conferir como ficam na vitrine e no produto
- [ ] Revisar acessibilidade (os campos agora têm rótulo para leitor de tela; falta passar um leitor e a checagem de contraste)
- [ ] Publicar o site (`dist/`) e a API na hospedagem, com HTTPS e o domínio da loja
- [ ] Monitoramento de erros no site (o back já tem o Sentry)
- [~] SEO: títulos por página, `noindex` nas páginas privadas, `robots.txt` e `sitemap.xml` no build. **Falta** HTML pronto de cada camisa (hoje o Google precisa executar o JavaScript), conferir no Search Console e rodar o Lighthouse

## Entrega e acordo
- [ ] Fechar contrato com escopo, prazo, valor e quem paga hospedagem, domínio e taxas
- [ ] Passar ao cliente o acesso a todas as contas, em nome dele
- [ ] Treinar o cliente no painel (principalmente **conferir e confirmar o Pix**) e entregar um manual curto
- [ ] Combinar o suporte depois da entrega

## Itens novos (não estavam na lista original)
- [ ] Hospedar o site e a API (**decidido: API no Render, plano Starter, cerca de US$ 7/mês**; site no Cloudflare Pages ou Vercel Pro) e usar o banco no Supabase; guardar `JWT_SECRET`, `APP_ENC_KEY` e `BACKUP_KEY` em cofre de senhas
- [ ] Criar a conta no Resend e verificar o domínio dos e-mails
- [ ] Criar o primeiro administrador (`criar-admin`)
- [ ] Atualizar o **Expo SDK** (está na 52): resolve os alertas do `npm audit` e permite a renderização estática (HTML pronto por camisa). Testar o build depois
- [ ] Estoque por tamanho (hoje é por modelo)
- [ ] Rodar `mvn test`, `mvn package` e `docker build` no back (não consegui rodar o Maven nem o Docker)
- [ ] Ajustar o prazo do frete do Melhor Envio: a documentação manda usar `custom_delivery_time` (hoje o back usa `delivery_range`/`delivery_time`)

**Saiu do projeto:** Mercado Pago, pagamento no cartão e parcelamento, webhook de pagamento e Pix automático pelo gateway.

## \* Itens "a verificar": o que testar em cada um
- **Pix de verdade:** ler o QR Code com o app de um banco, conferir valor, nome do recebedor e cidade, pagar um valor baixo, ver o dinheiro cair na conta e confirmar o pedido no painel. Testar também o "copia e cola".
- **E-mail (Resend):** domínio verificado; testar o pedido, o pagamento confirmado, o envio com rastreio e a redefinição de senha (o link abre `/redefinir-senha`).
- **Frete:** com `ME_TOKEN` e `CEP_ORIGEM`, conferir se PAC e SEDEX voltam com preço e prazo reais.
- **Rastreio (Correios):** com o contrato, conferir os eventos na página do pedido.
- **Navegador real:** a política de conteúdo (CSP) não bloqueia nada do site; o cookie de sessão é aceito (site e API no mesmo domínio); o preflight de CORS passa; o botão de enviar foto abre o seletor de arquivos.
- **Backup:** rodar um backup e restaurar num banco de teste (`restaurar-teste`). O `pg_dump` precisa ser de versão igual ou maior que a do banco.
- **Banco real:** subir o back no seu PostgreSQL e conferir que as migrações rodam e que o que já existia foi preservado.
