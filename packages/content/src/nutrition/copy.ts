/** Banco de micro-frases (Doc 01 §4, Doc 02 §6) y tarjetas educativas (Doc 06 §9). Textos propuestos: `pending` hasta que el responsable los apruebe. */
export interface MicroCopy { key: string; text: string; /** Frases permitidas bajo protección D10: neutrales, sin relación con recortes. */ neutral: boolean }
const m = (key: string, text: string, neutral: boolean): [string, MicroCopy] => [key, { key, text, neutral }];

/** Ninguna lleva cifras: la variante sin números es la misma frase (Doc 02 T21). */
export const MICROCOPY: Record<string, MicroCopy> = Object.fromEntries([
  m("save_unmodified", "Puedes dejar el plato como lo elegiste.", true),
  m("undo", "Puedes cambiar de idea; el plato volvió a la selección anterior.", true),
  m("unknown", "Podemos guardar lo que sabes y dejar lo demás sin completar.", true),
  m("size", "Elegiste el tamaño que más se parece a tu plato.", true),
  m("saved", "Guardado. Es información para ti, no una calificación.", true),
  m("eaten", "Guardado como comido. Un plato no define tu semana.", true),
  m("change_beverage", "La bebida también forma parte de lo que estás registrando.", false),
  m("change_side", "Este ajuste es una opción para hoy, no una regla para siempre.", false),
  m("add_component", "La combinación puede adaptarse a lo que buscas en esta comida.", false),
  m("remove_chifle", "Estás ajustando este plato a lo que prefieres hoy.", false),
  m("remove_pan", "Puedes elegir una combinación distinta sin convertirlo en una regla para siempre.", false),
  m("extra_albacora", "Puedes adaptar el plato sin cambiarlo por completo.", false),
  m("stevia", "Es una opción para esta bebida, no una obligación.", false),
  m("soup", "Sopa y segundo quedan en el mismo registro.", false),
]);

export interface EduCard { id: string; title: string; text: string; action: string }
export const EDU_CARDS: readonly EduCard[] = [
  { id: "components", title: "Tu plato tiene componentes", text: "El nombre del plato no cuenta toda la historia. El tamaño, la preparación y los acompañamientos cambian lo que contiene.", action: "Ver qué incluye esta referencia" },
  { id: "beverage", title: "La bebida también cuenta", text: "Para comparar estas dos comidas necesitamos incluir la bebida. Si no sabes cuánto tomaste, podemos dejarlo como dato desconocido.", action: "Elegir bebida o decir «no sé»" },
  { id: "adding", title: "Un cambio puede sumar", text: "Añadir un componente también puede ser una elección útil. Aquí puedes ver qué cambia al agregarlo, sin tener que quitar otra cosa automáticamente.", action: "Comparar o mantener" },
  { id: "rice_beans", title: "Arroz y menestra", text: "Podemos mirar las cantidades y el conjunto del plato sin convertir esta combinación en una prohibición.", action: "Explorar componentes" },
  { id: "reference", title: "Referencia, no medición", text: "Esta cifra corresponde a nuestra receta de referencia. La preparación de tu casa o del local puede ser diferente.", action: "Ver supuestos" },
  { id: "week", title: "Mirar la semana", text: "Podemos revisar qué te resultó práctico durante la semana, incluido el fin de semana. No necesitas haber registrado cada comida para conversar sobre eso.", action: "Abrir revisión" },
];

export const REFERENCE_LABEL = "Estimación de referencia; cambia según preparación y porción";
export const ALLERGEN_NOTE = "Ahú no certifica que un plato sea seguro frente a alergias o intolerancias: la composición real puede ser distinta.";
