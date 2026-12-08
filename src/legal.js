import { EMPRESA as E, TROCAS as T, dado } from "./config.js";

// MODELO de textos legais. Revise com um advogado antes de publicar. Os dados da loja vêm de src/config.js.
export const VERSAO_LEGAL = 1;
const ident = () => `${dado(E.razao)} (nome fantasia ${E.fantasia}), CNPJ ${dado(E.cnpj)}, com sede em ${dado(E.endereco)}`;
const contato = () => `${dado(E.email)} ou WhatsApp ${E.whats}`;
const dias = (n) => `${n} ${n === 1 ? "dia" : "dias"}`;
const reais = (n) => "R$ " + String(n).replace(".", ",");

export const DOCS_LISTA = [["trocas", "Trocas e devoluções"], ["privacidade", "Política de privacidade"], ["termos", "Termos de uso"], ["empresa", "Sobre a loja"]];

export function getDoc(key, opts = {}) {
  const FRETE_GRATIS = opts.freteGratis != null ? opts.freteGratis : 399;
  const vig = E.vigencia ? `Versão ${VERSAO_LEGAL}, em vigor desde ${E.vigencia}.` : `Versão ${VERSAO_LEGAL}.`;
  const D = {
    trocas: { titulo: "Trocas e devoluções", sub: vig, secoes: [
      { h: `Arrependimento: ${dias(T.arrependimento)}`, t: [
        `Compras feitas pela internet podem ser desfeitas em até ${dias(T.arrependimento)} corridos, contados do recebimento do produto, sem precisar dar motivo (Código de Defesa do Consumidor, art. 49).`,
        "Nesse caso devolvemos o valor pago, inclusive o frete da ida. Pedimos que o produto volte sem uso, com etiquetas e na embalagem, para que possa ser revendido.",
        "O custo do envio da devolução por arrependimento é da loja: peça a autorização de postagem antes de enviar." ] },
      { h: "Produto com defeito", t: [
        `Se a camisa chegar com defeito ou diferente do pedido, avise em até ${dias(T.defeito)} após o recebimento. Defeito que só aparece com o uso pode ser avisado em até ${dias(T.defeito)} depois de descoberto (CDC, art. 26).`,
        "Você escolhe entre trocar por outra igual, receber o dinheiro de volta ou abatimento no preço, conforme o CDC. O frete da devolução, nesse caso, é por nossa conta." ] },
      { h: "Troca de tamanho ou modelo", t: [
        `Você pode pedir troca de tamanho ou modelo em até ${dias(T.tamanho)} após o recebimento, com o produto sem uso e com etiquetas, sujeito à disponibilidade em estoque. O frete dessa troca é pago por ${T.freteTrocaTamanho}.` ] },
      { h: "Camisas personalizadas", t: [ dado(T.personalizadas) ] },
      { h: "Como pedir", t: [
        `Fale com a gente pelo WhatsApp ${E.whats} ou por ${dado(E.email)}, informando o número do pedido e o motivo. Atendimento: ${E.horario}.`,
        "Vamos responder com as instruções de envio. Guarde o comprovante de postagem." ] },
      { h: "Reembolso", t: [
        `Devolvemos o dinheiro em até ${dias(T.reembolsoDias)} úteis depois de recebermos e conferirmos o produto.`,
        "O reembolso é feito por Pix, para a conta de onde saiu o pagamento. Você pode precisar informar uma chave Pix para receber." ] },
    ] },

    privacidade: { titulo: "Política de privacidade", sub: vig + " Lei Geral de Proteção de Dados (Lei 13.709/2018).", secoes: [
      { h: "1. Quem é o responsável", t: [ `${ident()}. Contato para assuntos de privacidade: ${E.encarregado || contato()}.` ] },
      { h: "2. Quais dados tratamos", t: [
        "• Para comprar: nome, e-mail, telefone e endereço de entrega (CEP, rua, número, complemento, bairro, cidade e estado).",
        "• Do pedido: produtos, tamanhos, valores, forma de pagamento, situação do pedido e código de rastreio.",
        "• Conversas com a loja pelo WhatsApp ou e-mail.",
        "• Pagamento: é feito por Pix ou cartão de crédito na página segura da InfinitePay (CloudWalk), que processa o pagamento. Os dados do cartão são digitados lá e não passam pela loja. Recebemos da InfinitePay apenas a confirmação do pagamento (forma, valor, parcelas e número da transação)." ] },
      { h: "3. Para que usamos e por quê", t: [
        "• Processar, cobrar, separar e entregar o seu pedido, e avisar você sobre ele (execução do contrato, LGPD art. 7º, V).",
        "• Emitir documentos e cumprir obrigações fiscais e legais (obrigação legal, art. 7º, II).",
        "• Atender trocas, devoluções, garantia e dúvidas, e nos defender em disputas (exercício regular de direitos, art. 7º, VI).",
        "• Prevenir fraudes e dar segurança ao site (legítimo interesse, art. 7º, IX).",
        "• Estatísticas de uso do site: somente se você permitir (consentimento, art. 7º, I). Hoje o site não coleta estatísticas; se isso mudar, a opção continua desligada até você ativar." ] },
      { h: "4. Com quem compartilhamos", t: [
        "Só o necessário, com quem ajuda a concluir a sua compra:",
        "• Correios e transportadoras, que recebem nome, endereço e telefone para entregar.",
        "• Serviço de envio de e-mails, que entrega as confirmações do pedido.",
        "• ViaCEP, que recebe apenas o CEP digitado para preencher o endereço.",
        "• Provedor de hospedagem do site e do servidor.",
        "• Autoridades, quando a lei exigir.",
        "Não vendemos os seus dados. Alguns desses provedores podem processar dados fora do Brasil, nos termos do art. 33 da LGPD." ] },
      { h: "5. Cookies e o que fica no seu navegador", t: [
        "• Guardamos neste navegador a sacola, os pedidos feitos sem conta (com a senha de acesso de cada pedido) e a sua escolha sobre privacidade.",
        "• Se você entra na sua conta, usamos um único cookie de sessão, essencial para mantê-lo conectado. Ele é protegido (\"HttpOnly\": o JavaScript da página não consegue lê-lo) e vale só para o servidor da loja.",
        "• Não usamos cookies de publicidade nem de rastreamento de terceiros.",
        "Você pode apagar tudo em Minha conta > Apagar os dados deste navegador, ou pelas configurações do seu navegador." ] },
      { h: "6. Por quanto tempo guardamos", t: [
        "Pelo tempo necessário para cumprir o pedido, a garantia e as obrigações legais e fiscais (em regra, até 5 anos). Depois, eliminamos ou anonimizamos." ] },
      { h: "7. Seus direitos", t: [
        "Você pode pedir, a qualquer momento (LGPD, art. 18): confirmação de que tratamos seus dados; acesso; correção; anonimização, bloqueio ou eliminação do que for desnecessário; portabilidade; informação sobre com quem compartilhamos; e revogar o consentimento dado.",
        `Para exercer, escreva para ${E.encarregado || contato()}. Respondemos em prazo razoável. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (gov.br/anpd).` ] },
      { h: "8. Segurança", t: [ "Usamos conexão segura (HTTPS) e limitamos o acesso aos dados a quem precisa deles. Nenhum sistema é 100% imune; em caso de incidente com risco relevante, avisaremos você e a ANPD, como a lei manda." ] },
      { h: "9. Crianças e adolescentes", t: [ "A loja é voltada a maiores de 18 anos. Menores só devem comprar com a ajuda de um responsável." ] },
      { h: "10. Mudanças", t: [ "Podemos atualizar esta política. Quando mudar algo importante, avisaremos no site." ] },
    ] },

    termos: { titulo: "Termos de uso", sub: vig, secoes: [
      { h: "1. Quem somos", t: [ `A loja ${E.fantasia} é operada por ${ident()}. Contato: ${contato()}.` ] },
      { h: "2. Aceite", t: [ "Ao usar o site ou comprar nele, você concorda com estes Termos, com a Política de privacidade e com a Política de trocas. Você declara ser maior de 18 anos e informar dados verdadeiros." ] },
      { h: "3. Produtos e preços", t: [
        "Os preços estão em reais (R$). As imagens do site são ilustrativas e podem diferir do produto real. O estoque é limitado e pode mudar até a confirmação do pedido.",
        "Se houver erro evidente de preço ou de estoque, avisaremos você e poderemos cancelar o pedido, devolvendo tudo o que foi pago." ] },
      { h: "4. Pagamento", t: [
        "O pagamento é feito por Pix (com o desconto indicado no site) ou cartão de crédito em até 12x, na página segura da InfinitePay. O pedido é confirmado automaticamente quando o pagamento é aprovado.",
        "O pedido é confirmado quando a loja confere o recebimento do Pix, em horário de atendimento. Pedidos sem pagamento dentro do prazo mostrado na página do pedido são cancelados automaticamente." ] },
      { h: "5. Entrega", t: [
        `O frete é calculado pelo CEP de entrega e mostrado antes do pagamento. Pedidos a partir de ${reais(FRETE_GRATIS)} têm frete grátis na opção mais barata.`,
        "Os prazos são estimativas em dias úteis, contados da confirmação do pagamento. Confira o endereço: erro no endereço informado pode atrasar ou impedir a entrega." ] },
      { h: "6. Trocas e devoluções", t: [ "Seguem a Política de trocas e devoluções, sem prejuízo dos seus direitos previstos no Código de Defesa do Consumidor." ] },
      { h: "7. Marcas e imagens", t: [ "Nomes, escudos e marcas de clubes, seleções e fabricantes citados pertencem aos seus titulares. A loja não tem vínculo com eles, salvo indicação expressa. O conteúdo do app (textos, layout e imagens próprias) não pode ser copiado sem autorização." ] },
      { h: "8. Responsabilidade", t: [ "Empenhamo-nos para manter o site disponível e correto, mas ele pode ter indisponibilidades ou falhas. Isso não afasta a responsabilidade que a lei atribui ao fornecedor." ] },
      { h: "9. Lei e foro", t: [ "Valem as leis do Brasil. Em caso de conflito, você pode usar o foro do seu domicílio." ] },
      { h: "10. Atendimento", t: [ `${contato()}. ${E.horario}.` ] },
    ] },

    empresa: { titulo: "Sobre a loja", sub: "Dados do fornecedor", secoes: [
      { h: E.fantasia, t: [
        `Razão social: ${dado(E.razao)}`, `CNPJ: ${dado(E.cnpj)}`, `Endereço: ${dado(E.endereco)}`,
        `E-mail: ${dado(E.email)}`, `WhatsApp: ${E.whats}`, `Atendimento: ${E.horario}` ] },
    ] },
  };
  return D[key] || D.empresa;
}
