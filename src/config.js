// CONFIGURAÇÃO DA LOJA. Nada aqui é secreto.
// Endereço da API (Render), sem barra no final. Com o domínio pronto: https://api.SEUDOMINIO.com.br
export const API_URL = "https://mjstore-api.onrender.com";
// Ofertas com prazo (função no Supabase): leitura pública; criar/encerrar exige o acesso do painel.
export const OFERTAS_URL = "https://afvachbppfngfoyjeoxk.supabase.co/functions/v1/ofertas";
export const EXTRAS_URL = "https://afvachbppfngfoyjeoxk.supabase.co/functions/v1/extras";

export const EMPRESA = {
  fantasia: "MjStore",
  razao: "", cnpj: "", endereco: "", email: "",
  whats: "(11) 92580-5496",
  horario: "Segunda a sexta, das 9h às 18h",
  encarregado: "", vigencia: "", instagram: "",
};
export const TROCAS = { arrependimento: 7, defeito: 30, tamanho: 7, freteTrocaTamanho: "o cliente", reembolsoDias: 10, personalizadas: "" };
export const dado = (x) => x || "(preencher em src/config.js)";
export const WHATS_NUM = "55" + EMPRESA.whats.replace(/\D/g, "").replace(/^55/, "");
export const PREVIA = typeof __PREVIA__ !== "undefined" && __PREVIA__;
