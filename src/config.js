// Endereço da API (back-end em Java). Defina na hora de gerar o site:  EXPO_PUBLIC_API_URL=https://api.suaLoja.com.br npm run build:web
// Em desenvolvimento: EXPO_PUBLIC_API_URL=http://localhost:8080 npm run web
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || "").replace(/\/+$/, "");
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(API_URL);   // só para testar na sua máquina
if (typeof __DEV__ !== "undefined" && !__DEV__ && API_URL && !API_URL.startsWith("https://") && !LOCAL) throw new Error("Em produção, EXPO_PUBLIC_API_URL precisa ser https://");

// Dados da empresa: aparecem no rodapé, nos Termos e na Política de Privacidade (exigência legal de identificação).
export const EMPRESA = {
  fantasia: "MjStore",
  razao: "",          // razão social, como no CNPJ
  cnpj: "",           // 00.000.000/0000-00
  endereco: "",       // rua, número, bairro, cidade/UF, CEP
  email: "",          // e-mail de atendimento (também recebe pedidos de privacidade)
  whats: "(11) 92580-5496",
  horario: "Segunda a sexta, das 9h às 18h",
  encarregado: "",    // nome ou e-mail do encarregado de dados (LGPD); se vazio, usa o e-mail acima
  vigencia: "",       // data em que os textos legais passam a valer, ex.: 01/12/2026
};
// Regras de troca. Decisões do dono da loja: confirme com ele (e com um advogado) antes de publicar.
export const TROCAS = {
  arrependimento: 7, defeito: 30, tamanho: 7, freteTrocaTamanho: "o cliente", reembolsoDias: 10,
  personalizadas: "",       // regra para camisas personalizadas (definir com orientação jurídica)
};
export const dado = (x) => x || "(preencher em src/config.js)";
export const WHATS_NUM = "55" + EMPRESA.whats.replace(/\D/g, "").replace(/^55/, "");
