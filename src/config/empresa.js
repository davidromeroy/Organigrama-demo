// Estructura de la empresa ficticia de la demo (Altamar Logística S.A.).
// El Presidente encabeza la caja Corporativo; cada línea de negocio es una
// caja propia con su cabeza (codigoPosicion) y una línea de reporte dibujada
// desde quien la dirige funcionalmente (reportaA).

export const POS_PRESIDENTE = "00001";
export const POS_GERENTE_GENERAL = "00002";

export const LINEAS = {
  TRANSPORTE: { id: "00020", order: 2, reportaA: POS_GERENTE_GENERAL },
  ALMACENAJE: { id: "00030", order: 3, reportaA: POS_GERENTE_GENERAL },
  ADUANAS: { id: "00040", order: 4, reportaA: POS_GERENTE_GENERAL },
  COMERCIAL: { id: "00050", order: 5, reportaA: POS_PRESIDENTE },
};

// Color de la línea de reporte según quién dirige la línea de negocio.
export const COLOR_REPORTE = {
  [POS_GERENTE_GENERAL]: "#E74C3C",
  [POS_PRESIDENTE]: "#27ae60",
};

export const API_URL_PERSONA = `${process.env.PUBLIC_URL}/data/persona.json`;
export const API_URL_CARGO = `${process.env.PUBLIC_URL}/data/cargo.json`;

// Posición del nodo: en Persona viene en codPosicion; en Cargo el id ya es la
// posición.
export function posicionDe(node) {
  return node ? String(node.codPosicion || node.id) : null;
}

export function esCupula(node) {
  const pos = posicionDe(node);
  return pos === POS_PRESIDENTE || pos === POS_GERENTE_GENERAL;
}

export function lineasDirigidasPor(posicion) {
  return Object.keys(LINEAS).filter((linea) => LINEAS[linea].reportaA === posicion);
}
