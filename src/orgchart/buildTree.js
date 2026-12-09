import { LINEAS, POS_PRESIDENTE, COLOR_REPORTE, posicionDe } from "../config/empresa";
import { calcularDescendenciaManual } from "../data/sanitize";

const GRP_CORPORATIVO = "GRP_CORPORATIVO";

export function obtenerAliasLinea(nombreOriginal) {
  return (nombreOriginal || "").toUpperCase().trim();
}

function lineaDe(node) {
  return (node.lineaNegocio || "").toUpperCase().trim();
}

// Elige el template de cada nodo según cuántos reportes tiene: Single (1
// directo), Group (varios, todos directos), Complex (tiene nietos). Exportada
// porque hay que RE-asignarla cuando se poda el árbol después de armarlo —
// si no, un nodo cuyos hijos se filtraron queda con tag de "tiene reportes" y
// Balkan dibuja un botón + que no expande nada.
//
// Los grupos y fantasmas se saltean: su template ya está fijado.
export function asignarTagsDePlantilla(finalArray, esCargo) {
  const FAMILIAS = /^(ficha|cargo|vacante)(Single|Group|Complex|Simple)$/;

  finalArray.forEach((node) => {
    if (node.tags && (node.tags.includes("group") || node.tags.includes("fantasma"))) return;
    if (!node.tags) node.tags = [];
    // Idempotente: se limpia el tag anterior para poder re-asignar sobre un
    // árbol ya procesado.
    node.tags = node.tags.filter((t) => !FAMILIAS.test(t));

    const directos = node._directos || 0;
    const total = node._total || 0;
    const esVacante = node.tags.includes("vacante");
    const familia = esVacante ? "vacante" : esCargo ? "cargo" : "ficha";

    if (directos > 0) {
      if (directos === total) node.tags.push(`${familia}${directos === 1 ? "Single" : "Group"}`);
      else node.tags.push(`${familia}Complex`);
    } else if (esVacante) {
      node.tags.push("vacanteSimple");
    }
  });
}

// Recursivo: agrega la descendencia de idOriginalPadre al mapa de render.
// idVisualPadre puede ser una copia visual con otro id (la cabeza de cada
// línea se dibuja como HEAD_LINEA_<caja>_<id> dentro de su caja).
function agregarDescendencia(idVisualPadre, idOriginalPadre, nodesToRender, sourceMap, filtro) {
  sourceMap.forEach((node) => {
    if (node.pid !== idOriginalPadre) return;
    if (filtro && !filtro(node)) return;
    if (nodesToRender.has(node.id)) return;

    const nodoHijo = Object.assign({}, node);
    if (idVisualPadre !== idOriginalPadre) nodoHijo.pid = idVisualPadre;
    nodesToRender.set(nodoHijo.id, nodoHijo);
    agregarDescendencia(nodoHijo.id, nodoHijo.id, nodesToRender, sourceMap, filtro);
  });
}

function encontrarPorPosicion(sourceMap, posicion) {
  for (const node of sourceMap.values()) {
    if (posicionDe(node) === posicion) return node;
  }
  return null;
}

/**
 * Arma el árbol de render a partir de los nodos ya sanitizados: la caja
 * Corporativo con el Presidente y su staff, una caja por línea de negocio con
 * su cabeza y su gente, y las líneas de reporte visual (slinks) desde quien
 * dirige cada línea. Puro: no toca el DOM ni el chart.
 *
 * Con una línea filtrada, Corporativo queda recortado a quien la dirige,
 * unido por su línea de reporte a la caja de la línea.
 *
 * @returns {{ finalArray: object[], nodosAExpandir: string[], slinks: object[], cabezaCorpId: string|null }}
 */
export function buildTree({ allNodes, lineaFiltro, corporativoExpandido, mode = "Persona" }) {
  const esCargo = mode === "Cargo";
  const filtro = (lineaFiltro || "TODOS").toUpperCase().trim();
  const esTodas = filtro === "TODOS";
  const lineaFiltrada = !esTodas && LINEAS[filtro] ? filtro : null;

  if (!allNodes || allNodes.length === 0) {
    return { finalArray: [], nodosAExpandir: [], slinks: [], cabezaCorpId: null };
  }

  const nodesToRender = new Map();
  const sourceMap = new Map();
  allNodes.forEach((n) => sourceMap.set(n.id, Object.assign({}, n)));

  // === 1. CORPORATIVO ===
  nodesToRender.set(GRP_CORPORATIVO, {
    id: GRP_CORPORATIVO,
    pid: null,
    nombre: "CORPORATIVO",
    cargoPuesto: "CORPORATIVO",
    title: "Holding",
    tags: ["group"],
    templateName: "group",
    order: 1,
  });

  const posCabezaCorp = lineaFiltrada ? LINEAS[lineaFiltrada].reportaA : POS_PRESIDENTE;
  const cabezaCorp = encontrarPorPosicion(sourceMap, posCabezaCorp);
  if (cabezaCorp) {
    nodesToRender.set(cabezaCorp.id, { ...cabezaCorp, stpid: GRP_CORPORATIVO, pid: null });

    // Con una línea filtrada, Corporativo muestra solo a quien la dirige.
    if (!lineaFiltrada) {
      const esCorporativo = (n) => lineaDe(n) === "CORPORATIVO";
      agregarDescendencia(cabezaCorp.id, cabezaCorp.id, nodesToRender, sourceMap, esCorporativo);
    }
  }

  if (filtro === "CORPORATIVO") {
    return finalizeTree(nodesToRender, filtro, corporativoExpandido, esCargo);
  }

  // === 2. LÍNEAS DE NEGOCIO (cuelgan de Corporativo) ===
  Object.entries(LINEAS).forEach(([nombreLinea, configLinea]) => {
    if (!corporativoExpandido) return;
    if (!esTodas && filtro !== nombreLinea) return;

    const grpId = `GRP_${nombreLinea}`;
    nodesToRender.set(grpId, {
      id: grpId,
      pid: GRP_CORPORATIVO,
      nombre: nombreLinea,
      cargoPuesto: nombreLinea,
      title: "Línea de Negocio",
      tags: ["group", `LINEA_${nombreLinea}`],
      templateName: "group",
      order: configLinea.order || 10,
    });

    const gerente = encontrarPorPosicion(sourceMap, configLinea.id);
    if (!gerente) return;

    const idCabeza = `HEAD_LINEA_${grpId}_${gerente.id}`;
    nodesToRender.set(idCabeza, {
      ...gerente,
      id: idCabeza,
      stpid: grpId,
      pid: null,
      displayNombre: `${gerente.nombre} (${nombreLinea})`,
    });

    const esDeLaLinea = (n) => lineaDe(n) === nombreLinea;
    agregarDescendencia(idCabeza, gerente.id, nodesToRender, sourceMap, esDeLaLinea);
  });

  return finalizeTree(nodesToRender, filtro, corporativoExpandido, esCargo);
}

/**
 * Cuenta personas reales dentro de `finalArray` y asigna `node.conteo` a
 * cada caja (tag "group"). Cuenta hacia la caja donde el nodo cuelga
 * VISUALMENTE (vía stpid, o caminando hacia arriba por pid hasta encontrar un
 * ancestro con stpid), no según su lineaNegocio.
 */
export function calcularConteoVisual(finalArray) {
  const finalById = new Map(finalArray.map((n) => [n.id, n]));
  const visualCounts = { CORPORATIVO: 0 };
  Object.keys(LINEAS).forEach((k) => {
    visualCounts[k] = 0;
  });

  finalArray.forEach((node) => {
    // Cargo compartido (GRPCARGO_*, ver api.js): un nodo representa a N
    // empleados reales (listaEmpleados) — cuenta como N pese al tag "group".
    const tieneListaEmpleados = Array.isArray(node.listaEmpleados) && node.listaEmpleados.length > 0;
    if (!tieneListaEmpleados && node.tags && (node.tags.includes("group") || node.tags.includes("fantasma"))) {
      return;
    }

    const cantidad = tieneListaEmpleados ? node.listaEmpleados.length : 1;

    const cajaVisual = (() => {
      if (node.stpid) return node.stpid.replace("GRP_", "");
      let actual = node;
      const visitados = new Set();
      while (actual && actual.pid && !visitados.has(actual.id)) {
        visitados.add(actual.id);
        const padre = finalById.get(actual.pid);
        if (!padre) break;
        if (padre.stpid) return padre.stpid.replace("GRP_", "");
        actual = padre;
      }
      return "CORPORATIVO";
    })();
    if (visualCounts[cajaVisual] !== undefined) visualCounts[cajaVisual] += cantidad;
  });

  finalArray.forEach((node) => {
    if (!node.tags || !node.tags.includes("group")) return;
    const clave = String(node.id).replace("GRP_", "");
    if (visualCounts[clave] !== undefined) node.conteo = String(visualCounts[clave]);
  });
}

function finalizeTree(nodesToRender, filtro, corporativoExpandido, esCargo) {
  const finalArray = Array.from(nodesToRender.values());

  // Contadores (_directos/_total) y conteo visual se calculan sobre el árbol
  // final.
  calcularDescendenciaManual(finalArray);
  calcularConteoVisual(finalArray);

  finalArray.forEach((node) => {
    if (!node.displayNombre) node.displayNombre = node.nombre || node.cargoPuesto || "";
  });

  asignarTagsDePlantilla(finalArray, esCargo);

  finalArray.forEach((node) => {
    delete node.state;
    node.expanded = false;
    // Balkan recuerda el estado collapsed por ID entre chart.load() — si
    // esto queda en null, cae al registro interno viejo aunque la data diga
    // otra cosa. Forzar collapsed:true explícito acá + chart.load([]) antes
    // de recargar en OrgChartCanvas.
    node.collapsed = true;
  });

  const nodosAExpandir = finalArray.filter((n) => String(n.id).startsWith("GRP_")).map((n) => n.id);

  if (filtro !== "TODOS" && filtro !== "CORPORATIVO") {
    // expand.nodes camina hacia ARRIBA desde cada id listado: hace visible a
    // la cabeza de la línea; sus reportes directos se agregan aparte.
    const cabezaLinea = finalArray.find((n) => String(n.id).startsWith(`HEAD_LINEA_GRP_${filtro}_`));
    if (cabezaLinea) {
      nodosAExpandir.push(cabezaLinea.id);
      cabezaLinea.expanded = true;
      finalArray
        .filter((n) => String(n.pid) === String(cabezaLinea.id))
        .forEach((hijo) => nodosAExpandir.push(hijo.id));
    }
  }

  // Líneas de reporte visual (quien dirige -> caja de la línea). Se inyectan
  // en el evento render del chart, nunca vía chart.config.slinks (crashea
  // antes de que existan todas las posiciones).
  const cabezaCorp = finalArray.find((n) => n.stpid === GRP_CORPORATIVO);
  const cabezaCorpId = cabezaCorp ? String(cabezaCorp.id) : null;
  const slinks = [];

  if (cabezaCorp) {
    if (corporativoExpandido && !nodosAExpandir.includes(cabezaCorp.id)) {
      nodosAExpandir.push(cabezaCorp.id);
    }

    const esUnaLinea = filtro !== "TODOS";
    Object.entries(LINEAS).forEach(([nombreLinea, { reportaA }]) => {
      const grpId = `GRP_${nombreLinea}`;
      if (!finalArray.some((n) => n.id === grpId)) return;

      const director = finalArray.find(
        (n) => posicionDe(n) === reportaA && !String(n.id).startsWith("HEAD_") && !String(n.id).startsWith("GRP_"),
      );
      if (!director) return;

      const cabeza = finalArray.find((n) => String(n.id).startsWith(`HEAD_LINEA_${grpId}_`));
      const link = { from: director.id, to: cabeza ? cabeza.id : grpId, fallbackTo: grpId, color: COLOR_REPORTE[reportaA] };
      if (esUnaLinea) link.straight = true;
      else if (reportaA === POS_PRESIDENTE) Object.assign(link, { laneOffset: 40, routeRight: true });
      else Object.assign(link, { laneOffset: 70, routeLeft: true });
      slinks.push(link);
    });
  }

  return { finalArray, nodosAExpandir, slinks, cabezaCorpId };
}
