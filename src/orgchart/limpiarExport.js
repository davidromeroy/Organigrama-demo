// Limpieza del SVG que se exporta: saca los elementos de interfaz que no son
// información y que en un archivo estático no hacen nada.
//
// Qué se quita, a pedido de negocio:
//   - el botón de Modo Foco de cada tarjeta (`.focus-btn`), que es un control
//     interactivo: en un PDF o un PNG es ruido visual, no se puede clickear
//   - los globos de conteo, tanto el de las tarjetas (reportes directos /
//     total) como el de las cajas de línea de negocio (headcount)
//
// Se hace sobre el markup, en el evento `exportstart`, y NO con CSS: el vendor
// serializa el SVG antes de disparar ese evento y manda `s.content` al
// servidor de export. Un `display:none` dejaría los elementos dentro del
// archivo — la misma razón por la que OCULTAR NOMBRES vacía el dato en vez de
// esconderlo.
//
// Aplica a los tres formatos (SVG, PDF, PNG): los tres pasan por `exportstart`.

// El botón de foco se marca con `class="focus-btn"` (ver `field_3` de los
// templates). Los globos se generan en el evento `field` de OrgChartCanvas y no
// tienen clase propia, así que se les puso `data-export-omitir` para poder
// encontrarlos acá sin depender de su forma.
const SELECTORES = [".focus-btn", "[data-export-omitir]"];

// Color de cada caja de línea de negocio. Duplica lo que hay en App.css
// (`[data-n-id="GRP_*"] rect`) porque el export NO se lleva las hojas de
// estilo externas: el vendor solo inyecta lo que encuentra dentro del chart
// (`mainElement.querySelector("[data-boc-styles]")`), y App.css es una hoja
// de CRA. Sin esto las cajas salen con el gris por defecto del template
// `group`.
//
// Si se cambia un color acá, hay que cambiarlo también en App.css.
const COLOR_POR_GRUPO = {
  GRP_CORPORATIVO: "#2c3e50",
  GRP_TRANSPORTE: "#2980b9",
  GRP_ALMACENAJE: "#8e44ad",
  GRP_ADUANAS: "#16a085",
  GRP_COMERCIAL: "#27ae60",
};

// Aire alrededor del organigrama en el archivo exportado. Sin esto las cajas
// de los extremos quedan pegadas al borde y los bordes de 3px salen cortados.
//
// El vendor arma cada página como un <svg> externo (el lienzo, con el header y
// el pie) que CONTIENE otro <svg> con el organigrama, posicionado y escalado:
//
//   s.x = (o.width - s.width) / 2;                 // centrado horizontal
//   s.width *= m;  s.height *= m;                  // escalado para entrar
//
// Hay que achicar y recentrar ESE svg interno, no el externo: agrandar el
// viewBox del lienzo no mueve el organigrama, que ya tiene su tamaño fijado.
//
// Tampoco sirve `options.padding`: el vendor calcula todo esto ANTES de
// publicar `exportstart` (`___createExportPages`), así que a esta altura las
// opciones ya se consumieron. Y el menú nativo llama `exportToPNG({})`, sin
// opciones.
// Aire, en unidades del viewBox (las mismas del chart: un nodo mide 250x110).
//
// Más arriba/abajo que a los lados: el chart es MUCHO más ancho que alto
// (~28:1 con todo expandido), así que `preserveAspectRatio` ajusta por el eje
// horizontal y el vertical queda al ras. Un margen parejo se nota a los lados
// y casi no arriba y abajo.
// Un nodo mide 250x110, así que 30 es ~1/8 de nodo a los lados y 70 algo más
// de medio nodo arriba y abajo. Suficiente para que no se corten los bordes de
// 3px de las cajas, sin desperdiciar lienzo.
const MARGEN_X = 30;
const MARGEN_Y = 70;

// Se EXPANDE el viewBox del svg interno, no se achica su width/height.
//
// El intento anterior reducía `width` y `height` por igual y quedaba cortado
// arriba y abajo: el svg lleva su propio `viewBox`, así que al cambiar el
// lienzo sin tocarlo la proporción deja de coincidir y `preserveAspectRatio`
// (por defecto `xMidYMid meet`) recorta el eje más ajustado — el vertical.
//
// Expandir el viewBox agranda el área visible manteniendo el lienzo: el
// contenido se escala un poco hacia adentro y queda aire en los cuatro lados,
// sin recorte.
function agregarMargen(pagina) {
  if (!pagina || typeof pagina.querySelector !== "function") return;

  // El <svg> del organigrama es el primer svg anidado dentro de la página (la
  // página es el lienzo con el header y el pie).
  const interno = pagina.querySelector("svg");
  if (!interno) return;

  const vb = interno.getAttribute("viewBox");
  if (!vb) return;
  const partes = vb.trim().split(/[\s,]+/).map(Number);
  if (partes.length !== 4 || partes.some((n) => !Number.isFinite(n))) return;

  const [x, y, w, h] = partes;
  if (w <= 0 || h <= 0) return;

  interno.setAttribute(
    "viewBox",
    [x - MARGEN_X, y - MARGEN_Y, w + 2 * MARGEN_X, h + 2 * MARGEN_Y].join(" "),
  );
}

// Copia las líneas de reporte visual (slinks) del SVG en pantalla al SVG que
// se va a exportar.
//
// Hacen falta porque el export NO dispara el evento `render`: reconstruye su
// propio SVG por otro camino (`_createMasterSvg`), y estas líneas son un
// injerto manual de ese evento — el mismo motivo por el que no se puede usar
// `chart.config.slinks`, que crashea.
//
// Se copian tal cual, sin recalcular: los `<path>` usan las coordenadas del
// mismo sistema que los nodos, así que si el nodo está en su lugar la línea
// también. Se insertan al principio para que queden DETRÁS de las tarjetas.
function copiarSlinks(destino, svgPantalla) {
  if (!destino || !svgPantalla || typeof destino.insertBefore !== "function") return;
  const lineas = svgPantalla.querySelectorAll("[data-slink]");
  if (lineas.length === 0) return;
  // Si ya las tiene (el SVG de pantalla ES el destino en algún camino), no
  // duplicar.
  if (destino.querySelector && destino.querySelector("[data-slink]")) return;
  lineas.forEach((linea) => {
    const copia = linea.cloneNode(true);
    destino.insertBefore(copia, destino.firstChild);
  });
}

// Relleno al 10% con el borde opaco, igual que la regla de App.css:
//
//   .node.group:not(.groupCargoCompact):not(.groupCargoCompact3) rect {
//     stroke-width: 3px;
//     fill-opacity: 0.1;
//   }
//
// Sin esto las cajas salen con el color sólido y el organigrama queda
// ilegible: el texto de las tarjetas compite con un fondo saturado.
const RELLENO_GRUPO = "0.1";
const BORDE_GRUPO = "3";

// Pinta las cajas con atributos inline, que sí viajan en el SVG exportado.
// Solo toca el `rect` de fondo del grupo, no los nodos de adentro.
function pintarGrupos(raiz) {
  if (!raiz || typeof raiz.querySelectorAll !== "function") return;
  Object.entries(COLOR_POR_GRUPO).forEach(([id, color]) => {
    raiz.querySelectorAll(`[data-n-id="${id}"] rect`).forEach((rect) => {
      rect.setAttribute("fill", color);
      rect.setAttribute("stroke", color);
      rect.setAttribute("fill-opacity", RELLENO_GRUPO);
      rect.setAttribute("stroke-width", BORDE_GRUPO);
    });
  });
}

// Borra los elementos dentro de un nodo DOM ya existente. Es la ruta de
// `exportToPDF` / `exportToPNG`: ahí `args.pages` es un array de ELEMENTOS SVG,
// no de strings — el vendor les hace `insertAdjacentHTML` y `.outerHTML`
// después de publicar el evento.
function limpiarElemento(el) {
  if (!el || typeof el.querySelectorAll !== "function") return 0;
  let quitados = 0;
  SELECTORES.forEach((sel) => {
    el.querySelectorAll(sel).forEach((n) => {
      if (n.parentNode) {
        n.parentNode.removeChild(n);
        quitados += 1;
      }
    });
  });
  return quitados;
}

// El vendor arma `args.content` con `innerHTML` sobre un elemento del DOM HTML,
// o sea serialización HTML, no XML. Dentro del <foreignObject> eso deja los
// elementos vacíos sin cerrar (`<img ...>`) y las entidades HTML (`&nbsp;`), y
// el .svg resultante NO es XML válido: el navegador lo rechaza con "Opening and
// ending tag mismatch: img line N and div". Solo aparece cuando el chart tiene
// nodos con <img> (las cajas de cargo compartido, ver buildMiembrosHtml), por
// eso fallaba "a veces".
//
// Se arregla ANTES de pasar por DOMParser: si el parseo falla, más abajo se
// devuelve el original, y el error se exportaba tal cual.
const VOID_HTML = "img|br|hr|input|meta|link|source|col|area|wbr";
const RE_VOID_SIN_CERRAR = new RegExp(
  `<(${VOID_HTML})\\b((?:"[^"]*"|'[^']*'|[^>"'])*?)\\s*(?<!/)>`,
  "gi",
);

export function normalizarXml(contenido) {
  if (!contenido || typeof contenido !== "string") return contenido;
  return contenido
    .replace(RE_VOID_SIN_CERRAR, "<$1$2/>")
    .replace(/&nbsp;/g, "&#160;");
}

// La ruta que usa el botón SVG (`exportToSVG`) no pasa por `args.content`:
// manda las páginas al servidor de export de Balkan, que las serializa igual
// (HTML) y devuelve el .svg como ArrayBuffer en `exportend`. Ese buffer se
// descarga tal cual, así que es el último lugar para corregirlo.
//
// Devuelve el SVG ya normalizado como texto, o null si la respuesta no es un
// SVG (PDF, PNG, zip de varias páginas): esos formatos no se tocan.
export function svgCorregidoDesdeRespuesta(respuesta) {
  if (!(respuesta instanceof ArrayBuffer) || typeof TextDecoder === "undefined") return null;
  try {
    const texto = new TextDecoder("utf-8").decode(respuesta);
    const inicio = texto.slice(0, 200).trimStart();
    if (!inicio.startsWith("<svg") && !inicio.startsWith("<?xml")) return null;
    return normalizarXml(texto);
  } catch (e) {
    console.error("[export] No se pudo leer la respuesta del export SVG:", e);
    return null;
  }
}

export function descargarSvg(contenido, nombre) {
  const url = URL.createObjectURL(new Blob([contenido], { type: "image/svg+xml" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre || "OrgChart.svg";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Ruta del SVG suelto y del `exportPDF` deprecado: ahí llega el markup como
// string en `args.content`.
export function limpiarSvgParaExport(original) {
  if (!original || typeof original !== "string") return original;
  const contenidoSvg = normalizarXml(original);

  // Todo va en try/catch y ante cualquier problema se devuelve el markup
  // original: es preferible exportar con los botones de más que cancelar la
  // descarga. Un throw acá aborta el export sin ningún aviso.
  try {
    if (typeof DOMParser === "undefined") return contenidoSvg;

    // DOMParser en vez de regex: el markup son grupos SVG anidados y un regex
    // que intente balancear `<g>...</g>` se rompe con el primer anidamiento.
    const doc = new DOMParser().parseFromString(
      `<svg xmlns="http://www.w3.org/2000/svg">${contenidoSvg}</svg>`,
      "image/svg+xml",
    );
    if (!doc || !doc.documentElement || doc.querySelector("parsererror")) return contenidoSvg;
    const quitados = limpiarElemento(doc.documentElement);
    pintarGrupos(doc.documentElement);
    if (quitados === 0 && !/data-n-id="GRP_/.test(contenidoSvg)) return contenidoSvg;
    return doc.documentElement.innerHTML;
  } catch (e) {
    console.error("[export] No se pudo limpiar el SVG, se exporta sin cambios:", e);
    return contenidoSvg;
  }
}

// Handler de `exportstart`. El objeto que llega cambia según la ruta:
//
//   exportToPDF / exportToPNG  ->  { pages: [Element, ...] }   (la que usa el menú)
//   exportToSVG                ->  { content: "<g>..." }
//   exportPDF (deprecado)      ->  { content, pages }
//
// Por eso se atienden las dos formas: chequear solo `content` deja el PDF y el
// PNG sin limpiar, que fue exactamente el primer intento fallido.
export function limpiarExport(args, svgPantalla) {
  if (!args) return;
  try {
    if (Array.isArray(args.pages)) {
      args.pages.forEach((pagina) => {
        limpiarElemento(pagina);
        pintarGrupos(pagina);
        copiarSlinks(pagina, svgPantalla);
        agregarMargen(pagina);
      });
    }
    if (typeof args.content === "string") {
      args.content = limpiarSvgParaExport(args.content);
    }
  } catch (e) {
    console.error("[export] No se pudo limpiar el export, sale sin cambios:", e);
  }
}
