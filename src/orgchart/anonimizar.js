// Anonimización de la Vista Cargo para exportar el organigrama y compartirlo
// fuera de la empresa (SVG/PDF/PNG).
//
// REGLA: el dato se quita del NODO, nunca se esconde con CSS. Un
// `display:none`, `opacity:0` o color blanco deja el texto dentro del SVG
// exportado — se lee con Ctrl+F en el PDF o abriendo el .svg en un editor de
// texto. Solo no renderizarlo lo elimina de verdad del archivo.
//
// Pedido: la línea de `cargoPersona` (field_1 del binding de Cargo) no debe
// mostrar NADA. Eso incluye las etiquetas de ocupación que ese mismo campo
// puede traer desde apiCargo.js ("PUESTO VACANTE", "3 PUESTOS VACANTES",
// "2 DE 5 PERSONAS ASIGNADAS", "4 PERSONAS ASIGNADAS", "Sin Asignar"): se
// vacían también. La tarjeta queda con título de cargo + área.

// Puro: devuelve un árbol nuevo con nodos nuevos, sin mutar la entrada. Eso
// mantiene el toggle reversible — `tree` está memoizado en App.jsx y mutar
// sus nodos en el lugar dejaría los nombres borrados para siempre.
export function anonimizarCargos(tree) {
  if (!tree || !Array.isArray(tree.finalArray)) return tree;

  const finalArray = tree.finalArray.map((node) => {
    if (!node.cargoPersona) return node;
    return { ...node, cargoPersona: "" };
  });

  return { ...tree, finalArray };
}

// Solo para tests/consola: cuántos nodos siguen mostrando algo en la línea
// anonimizada. Debe dar 0.
export function contarCamposExpuestos(tree) {
  if (!tree || !Array.isArray(tree.finalArray)) return 0;
  return tree.finalArray.filter((n) => Boolean(n.cargoPersona)).length;
}
