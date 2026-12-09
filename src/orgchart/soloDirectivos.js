// Modo SOLO DIRECTIVOS: poda el árbol a los cargos de dirección.
//
// Es un filtro, no un modo de datos: se aplica después de `buildTree` y del
// foco, en Persona y en Cargo.
//
// El match es por palabra clave sobre el título del cargo. Los títulos que
// contienen la palabra pero no son de dirección van en EXCLUSIONES.
import { asignarTagsDePlantilla } from "./buildTree";

export const CARGOS_DIRECTIVOS = ["GERENTE", "PRESIDENTE", "AUDITOR INTERNO", "ASESOR LEGAL"];

// Títulos que contienen una palabra clave pero NO son cargos de dirección.
export const EXCLUSIONES = [/\bSUB\s?GERENTE\b/, /ASISTENTE\s+.*GERENTE/, /EN ENTRENAMIENTO/];

const norm = (v) => String(v || "").toUpperCase().trim();

export function esDirectivo(nodo) {
  // En Cargo el título está en `cargoPuesto`; en Persona, en `puesto`. Se
  // miran los dos para que la función sirva en cualquier vista.
  const titulo = norm(nodo && (nodo.cargoPuesto || nodo.puesto));
  if (!titulo) return false;
  if (EXCLUSIONES.some((re) => re.test(titulo))) return false;
  return CARGOS_DIRECTIVOS.some((clave) => titulo.includes(clave));
}

// Nodos estructurales: las cajas de línea de negocio y los fantasmas que
// sostienen el layout. Sin ellos los directivos quedarían sueltos fuera de sus
// cajas. Un `HEAD_LINEA_` sin tag `fantasma` es la tarjeta de una persona
// real (la cabeza de la línea), no estructura.
function esEstructural(nodo) {
  const id = String(nodo.id);
  const tags = nodo.tags || [];
  const esFantasmaDeLinea = id.startsWith("HEAD_LINEA_") && tags.includes("fantasma");
  return id.startsWith("GRP_") || esFantasmaDeLinea || tags.includes("group") || tags.includes("fantasma");
}

// Puro: devuelve un árbol nuevo. No muta, así que el toggle es reversible —
// `tree` está memoizado en App.jsx.
export function filtrarDirectivos(tree, esCargo = true) {
  if (!tree || !Array.isArray(tree.finalArray)) return tree;

  const todos = tree.finalArray;
  const porId = new Map(todos.map((n) => [String(n.id), n]));

  // Una caja o fantasma solo se conserva si tiene algún directivo debajo; si no,
  // quedaría una caja de línea de negocio vacía.
  const hijosDeOriginal = new Map();
  todos.forEach((n) => {
    const pid = n.pid == null ? "" : String(n.pid);
    if (!hijosDeOriginal.has(pid)) hijosDeOriginal.set(pid, []);
    hijosDeOriginal.get(pid).push(n);
  });
  const cacheDir = new Map();
  const tieneDirectivoDebajo = (nodo, vistos = new Set()) => {
    const clave = String(nodo.id);
    if (cacheDir.has(clave)) return cacheDir.get(clave);
    if (vistos.has(clave)) return false;
    vistos.add(clave);
    // Los nodos que cuelgan de la CAJA lo hacen por `stpid`, no por `pid`.
    const hijos = (hijosDeOriginal.get(clave) || []).concat(
      String(nodo.id).startsWith("GRP_") ? todos.filter((n) => String(n.stpid) === clave) : [],
    );
    const r = hijos.some((h) => esDirectivo(h) || tieneDirectivoDebajo(h, vistos));
    cacheDir.set(clave, r);
    return r;
  };

  const conservados = todos.filter(
    (n) => esDirectivo(n) || (esEstructural(n) && tieneDirectivoDebajo(n)),
  );
  if (conservados.length === todos.length) return tree;

  const idsConservados = new Set(conservados.map((n) => String(n.id)));

  // Ancestro conservado más cercano: si entre dos directivos hay un nivel
  // intermedio no directivo, sin reconectar los hijos quedarían huérfanos y
  // Balkan los dibujaría como raíces sueltas.
  const padreConservado = (nodo) => {
    const vistos = new Set();
    let actual = nodo;
    while (actual && actual.pid != null) {
      const pid = String(actual.pid);
      if (vistos.has(pid)) return null; // corta ciclos
      vistos.add(pid);
      if (idsConservados.has(pid)) return pid;
      actual = porId.get(pid);
      if (!actual) return null;
    }
    return null;
  };

  const finalArray = conservados.map((nodo) => {
    const copia = Object.assign({}, nodo);
    copia.tags = Array.isArray(nodo.tags) ? [...nodo.tags] : [];
    const pid = nodo.pid == null ? null : String(nodo.pid);
    if (pid != null && !idsConservados.has(pid)) copia.pid = padreConservado(nodo);
    return copia;
  });

  recalcularDescendencia(finalArray);
  recalcularConteoDeGrupos(finalArray);
  asignarTagsDePlantilla(finalArray, esCargo);

  return Object.assign({}, tree, { finalArray });
}

// _directos y _total sobre el árbol PODADO: los globos cuentan directivos, no
// la nómina completa. Decisión de negocio, a pedido.
function recalcularDescendencia(finalArray) {
  const hijosDe = new Map();
  finalArray.forEach((n) => {
    const pid = n.pid == null ? "" : String(n.pid);
    if (!hijosDe.has(pid)) hijosDe.set(pid, []);
    hijosDe.get(pid).push(n);
  });

  const cache = new Map();
  const total = (id, vistos = new Set()) => {
    const clave = String(id);
    if (cache.has(clave)) return cache.get(clave);
    if (vistos.has(clave)) return 0;
    vistos.add(clave);
    const suma = (hijosDe.get(clave) || []).reduce((acc, h) => acc + 1 + total(h.id, vistos), 0);
    cache.set(clave, suma);
    return suma;
  };

  finalArray.forEach((n) => {
    n._directos = (hijosDe.get(String(n.id)) || []).length;
    n._total = total(n.id);
  });
}

// El globo de cada caja de línea de negocio: cuántos directivos quedaron
// colgando de ella, directa o indirectamente.
function recalcularConteoDeGrupos(finalArray) {
  const porId = new Map(finalArray.map((n) => [String(n.id), n]));

  const cajaDe = (nodo) => {
    const vistos = new Set();
    let actual = nodo;
    while (actual && !vistos.has(String(actual.id))) {
      vistos.add(String(actual.id));
      if (actual.stpid) return String(actual.stpid);
      if (String(actual.id).startsWith("GRP_")) return String(actual.id);
      actual = actual.pid == null ? null : porId.get(String(actual.pid));
    }
    return null;
  };

  const cuenta = {};
  finalArray.forEach((n) => {
    // Las cajas y los fantasmas NUNCA se cuentan, sin importar su título: un
    // fantasma puede ser copia de un directivo y sumaría de más.
    if (esEstructural(n)) return;
    const caja = cajaDe(n);
    if (caja) cuenta[caja] = (cuenta[caja] || 0) + 1;
  });

  finalArray.forEach((n) => {
    if (!String(n.id).startsWith("GRP_")) return;
    n.conteo = String(cuenta[String(n.id)] || 0);
  });
}
