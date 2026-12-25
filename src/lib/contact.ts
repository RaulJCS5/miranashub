export const contactEmail = "miranas@dosantos.org";
export const contactPath = "/contacta-nos/";
export const privacyPath = "/privacidade/";
export const contactEndpoint = "/api/contact";
export const turnstileAction = "miranas_contact";

export const contactSubjects = {
  geral: "Informações gerais",
  boneca: "Informações sobre uma boneca",
  personalizado: "Pedidos personalizados",
  outro: "Outros assuntos",
} as const;

export const contactLimits = {
  name: 100,
  email: 254,
  phone: 30,
  message: 3000,
  creation: 80,
  token: 2048,
  body: 16_384,
} as const;

export function contactForDoll(slug: string) {
  return `${contactPath}?${new URLSearchParams({ assunto: "boneca", criacao: slug })}`;
}
