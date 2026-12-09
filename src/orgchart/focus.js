import { calcularConteoVisual } from "./buildTree";
import { LINEAS, POS_PRESIDENTE, COLOR_REPORTE, posicionDe, esCupula, lineasDirigidasPor } from "../config/empresa";

/**
 * Construye el árbol de Modo Foco: nodo objetivo + su ascendencia (hasta la
 * raíz) + su descendencia completa + las cajas de grupo necesarias para
 * mantener la estructura visual. Opera sobre `finalArray` (el árbol YA
 * construido por buildTree), no sobre los datos crudos.
 *
 * No fuerza a Corporativo a aparecer si no es ancestro real del nodo
 * enfocado: GRP_CORPORATIVO queda excluido del backfill de cajas, porque el
 * pid de las líneas de negocio hacia GRP_CORPORATIVO es solo metadata de
 * layout, no jerarquía real de mando.
 */
export function buildFocusTree(finalArray, targetNodeId, headsExpandidos = []) {
  const headsSet = new Set(headsExpandidos);
  const sourceMap = new Map(finalArray.map((n) => [n.id, { ...n }]));
  const targetNode = sourceMap.get(targetNodeId);
  if (!targetNode) return null;

  const nodosDelFoco = new Map();
  nodosDelFoco.set(targetNodeId, { ...targetNode });

  function agregarAscendencia(nodeId) {
    const node = sourceMap.get(nodeId);
    if (!node) return;
    if (!nodosDelFoco.has(node.id)) nodosDelFoco.set(node.id, { ...node });
    if (node.pid) agregarAscendencia(node.pid);
  }
  agregarAscendencia(targetNodeId);

  // La cúpula (Presidente y Gerente General) es la única cabeza cuyas líneas
  // de negocio cuelgan como cajas y no como hijos jerárquicos: su tarjeta
  // controla a la vez sus reportes directos y esas cajas.
  const esHeadCupula = (node) =>
    Boolean(node) && esCupula(node) && !String(node.id).startsWith("HEAD_") && !(node.tags || []).includes("fantasma");

  function agregarDescendenciaFoco(nodeId) {
    sourceMap.forEach((node) => {
      if ((node.pid === nodeId || node.stpid === nodeId) && !nodosDelFoco.has(node.id)) {
        nodosDelFoco.set(node.id, { ...node });
        agregarDescendenciaFoco(node.id);
      }
      // Puente hacia la copia visual de la persona como cabeza de su línea
      // (HEAD_LINEA_<caja>_<id>).
      if (
        String(node.id).endsWith(`_${nodeId}`) &&
        !nodosDelFoco.has(node.id) &&
        String(node.id).startsWith("HEAD_") &&
        !(node.tags || []).includes("fantasma")
      ) {
        nodosDelFoco.set(node.id, { ...node });
        agregarDescendenciaFoco(node.id);
      }
    });
  }
  agregarDescendenciaFoco(targetNodeId);

  // Asegurar cajas/grupos (stpid y pid) hasta que no falte ninguna, excepto
  // GRP_CORPORATIVO, que para las líneas de negocio es solo layout.
  function asegurarCajasYGrupos() {
    let agregados = false;
    Array.from(nodosDelFoco.values()).forEach((node) => {
      if (node.stpid && !nodosDelFoco.has(node.stpid)) {
        const grupo = sourceMap.get(node.stpid);
        if (grupo) {
          nodosDelFoco.set(grupo.id, { ...grupo });
          agregados = true;
        }
      }
      if (node.pid && node.pid !== "GRP_CORPORATIVO" && !nodosDelFoco.has(node.pid)) {
        const padre = sourceMap.get(node.pid);
        if (padre) {
          nodosDelFoco.set(padre.id, { ...padre });
          agregados = true;
        }
      }
    });
    return agregados;
  }
  while (asegurarCajasYGrupos()) {
    // sigue hasta que una pasada completa no agregue nada nuevo
  }

  // Si el foco cae dentro de una línea de negocio, se muestra Corporativo con
  // solo quien la dirige, unido por su línea de reporte — igual que la vista
  // filtrada por esa línea. La caja de la línea quedó con pid
  // GRP_CORPORATIVO colgando (no se backfillea arriba): esa es la marca.
  let slinks = [];
  const grupoRaiz = Array.from(nodosDelFoco.values()).find((n) => n.pid === "GRP_CORPORATIVO");
  if (grupoRaiz) {
    const configLinea = LINEAS[grupoRaiz.id.replace("GRP_", "")];
    const corpGroup = sourceMap.get("GRP_CORPORATIVO");
    const director =
      configLinea &&
      Array.from(sourceMap.values()).find((n) => posicionDe(n) === configLinea.reportaA && esHeadCupula(n));
    if (corpGroup && director) {
      // Corporativo y su director AL PRINCIPIO del Map: Balkan arma el
      // agrupamiento visual (stpid) en el orden en que procesa config.nodes.
      const entradasPrevias = Array.from(nodosDelFoco.entries());
      nodosDelFoco.clear();
      nodosDelFoco.set(corpGroup.id, { ...corpGroup, pid: null });
      nodosDelFoco.set(director.id, { ...director, pid: null, stpid: corpGroup.id });
      entradasPrevias.forEach(([id, node]) => nodosDelFoco.set(id, node));

      const headNode = Array.from(nodosDelFoco.values()).find((n) =>
        String(n.id).startsWith(`HEAD_LINEA_${grupoRaiz.id}_`),
      );
      const toId = headNode ? headNode.id : grupoRaiz.id;
      slinks = [
        { from: director.id, to: toId, fallbackTo: grupoRaiz.id, color: COLOR_REPORTE[configLinea.reportaA], straight: true },
      ];
    }
  }

  // Foco sobre alguien de la cúpula: sus reportes directos y las cajas de
  // sus líneas de negocio aparecen juntos recién cuando el usuario expande su
  // tarjeta (headsExpandidos, acumulado desde onExpandFocusHead en
  // OrgChartCanvas). Vale para cualquier cabeza de la cúpula presente en el
  // foco, no solo el objetivo.
  const nodosAExpandir = [];
  if (!grupoRaiz) {
    // Corporativo con varios reportes directos del Presidente = vista
    // completa: mismo ruteo con carril que "Todas las Líneas". Con
    // Corporativo aislado alcanza con el escalón simple.
    const presidenteEnFoco = Array.from(nodosDelFoco.values()).find(
      (n) => posicionDe(n) === POS_PRESIDENTE && esHeadCupula(n),
    );
    const hijosDelPresidente = presidenteEnFoco
      ? Array.from(nodosDelFoco.values()).filter((n) => n.pid === presidenteEnFoco.id).length
      : 0;
    const modoCompleto = hijosDelPresidente > 1;

    Array.from(nodosDelFoco.values())
      .filter((n) => headsSet.has(n.id) && esHeadCupula(n))
      .forEach((headNode) => {
        const headId = headNode.id;
        const posHead = posicionDe(headNode);
        const color = COLOR_REPORTE[posHead];
        const idsLineas = lineasDirigidasPor(posHead).map((l) => `GRP_${l}`);

        // Un id en nodosAExpandir solo garantiza que ESE nodo sea visible:
        // hace falta el id de cada hijo directo para que Balkan los dibuje.
        nodosAExpandir.push(headId);
        Array.from(nodosDelFoco.values()).forEach((n) => {
          if (n.pid === headId || n.stpid === headId) nodosAExpandir.push(n.id);
        });

        const cajasNuevas = [];
        idsLineas.forEach((grpId) => {
          if (nodosDelFoco.has(grpId)) return;
          const grp = sourceMap.get(grpId);
          if (!grp) return;
          cajasNuevas.push(grpId);
          // pid:GRP_CORPORATIVO (no null) para que Balkan la ubique debajo
          // de Corporativo y no al lado como una raíz suelta.
          nodosDelFoco.set(grpId, { ...grp, pid: "GRP_CORPORATIVO", stpid: null });
          agregarDescendenciaFoco(grpId);
          nodosAExpandir.push(grpId);

          const headReal = Array.from(nodosDelFoco.values()).find((n) =>
            String(n.id).startsWith(`HEAD_LINEA_${grpId}_`),
          );
          let toId = grpId;
          if (headReal) {
            toId = headReal.id;
            nodosAExpandir.push(headReal.id);
          }

          if (!modoCompleto) {
            slinks.push({ from: headId, to: toId, fallbackTo: grpId, color, straight: true });
          } else if (posHead === POS_PRESIDENTE) {
            slinks.push({ from: headId, to: toId, fallbackTo: grpId, color, laneOffset: 40, routeRight: true });
          } else {
            slinks.push({ from: headId, to: toId, fallbackTo: grpId, color, laneOffset: 70, routeLeft: true });
          }
        });
        // Las cajas nuevas (raíces) AL PRINCIPIO del Map, mismo motivo que
        // Corporativo más arriba.
        if (cajasNuevas.length) {
          const entradasCajas = cajasNuevas.map((id) => [id, nodosDelFoco.get(id)]);
          const entradasResto = Array.from(nodosDelFoco.entries()).filter(([id]) => !cajasNuevas.includes(id));
          nodosDelFoco.clear();
          entradasCajas.forEach(([id, node]) => nodosDelFoco.set(id, node));
          entradasResto.forEach(([id, node]) => nodosDelFoco.set(id, node));
        }
      });
  }

  const focusArray = Array.from(nodosDelFoco.values());
  focusArray.forEach((n) => {
    delete n.state;
    delete n.expanded;
    // Cúpula: collapsed explícito según headsSet. Con undefined, Balkan
    // muestra por defecto los hijos ya presentes sin importar headsSet.
    if (esHeadCupula(n)) {
      n.collapsed = !headsSet.has(n.id);
    } else {
      delete n.collapsed;
    }
    // Una caja minimizada en la vista completa heredaría min=true y no
    // dibujaría nada.
    delete n.min;
    // Balkan escribe posición/tamaño calculados sobre los objetos que recibe
    // en chart.load(); sin limpiarlos reutiliza valores de otro layout.
    delete n.x;
    delete n.y;
    delete n.w;
    delete n.h;
  });

  // Recalcula el globo de cada caja SOLO con lo presente en el foco.
  calcularConteoVisual(focusArray);

  return { finalArray: focusArray, targetNodeId, nodosAExpandir, slinks };
}
