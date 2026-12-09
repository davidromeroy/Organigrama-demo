// Registro de templates Balkan (ficha, cargo, vacante, grupos, fantasmas).
// Se ejecuta UNA sola vez contra window.OrgChart (ver src/index.js) antes de
// crear la instancia del chart.
let _registered = false;

export const PERSON_ICON_PATH =
  "M7.461 2.356c-1.292 0 -2.339 1.223 -2.339 2.731 0 1.046 0.504 1.954 1.243 2.413l-0.858 0.398 -2.282 1.059c-0.221 0.11 -0.331 0.297 -0.331 0.562v2.514c0.018 0.314 0.207 0.607 0.512 0.612h8.12c0.349 -0.03 0.526 -0.312 0.529 -0.612V9.518c0 -0.265 -0.11 -0.452 -0.331 -0.562l-2.2 -1.059 -0.914 -0.433c0.709 -0.469 1.188 -1.358 1.188 -2.377 0 -1.508 -1.047 -2.731 -2.339 -2.731m-3.773 0.96c-0.556 0.021 -0.996 0.262 -1.331 0.645 -0.37 0.461 -0.551 1.009 -0.554 1.554 0.023 0.806 0.383 1.569 1.025 1.968L0.265 8.675C0.088 8.741 0 8.895 0 9.138v2.017c0.014 0.268 0.153 0.492 0.413 0.496h1.704V9.518c0.028 -0.57 0.296 -1.032 0.777 -1.257l1.703 -0.81c0.132 -0.077 0.259 -0.182 0.38 -0.314 -0.702 -1.083 -0.8 -2.381 -0.347 -3.523 -0.294 -0.18 -0.625 -0.296 -0.943 -0.298m7.607 0c-0.364 0.008 -0.7 0.141 -0.975 0.331 0.44 1.152 0.319 2.45 -0.331 3.457 0.143 0.165 0.293 0.292 0.447 0.38l1.637 0.777c0.499 0.274 0.756 0.739 0.761 1.257v2.134h1.753c0.288 -0.025 0.411 -0.255 0.414 -0.496V9.138c0 -0.221 -0.088 -0.375 -0.265 -0.463l-2.53 -1.208c0.656 -0.484 0.986 -1.209 0.992 -1.951 -0.017 -0.588 -0.197 -1.133 -0.554 -1.554 -0.373 -0.405 -0.836 -0.641 -1.348 -0.645";

function escXml(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Contenido interno del nodo groupCargoCompact/groupCargoCompact3 (cargos
// compartidos, ver GRPCARGO_* en api.js) — franjas lado a lado (foto +
// nombre abreviado + cargo), separadas por línea punteada, generado una
// sola vez al armar el nodo (no en cada render) e inyectado crudo vía
// field_0 = "{val}" (mismo truco que group.miGlobo). `w`/`h` deben calzar
// con el `.size` del template usado (groupCargoCompact = [250,110],
// groupCargoCompact3 = [340,110]).
export function buildMiembrosHtml(miembros, w, h) {
  const n = miembros.length || 1;
  const slotW = w / n;
  const slots = miembros
    .map((m, i) => {
      const nombreCorto = `${(m.nombre || "").split(" ")[0]} ${(m.apellido || "").split(" ")[0]}`.trim();
      const borde = i < n - 1 ? "border-right:1px dashed #7fa8c9;" : "";
      return (
        `<div style="flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;` +
        `justify-content:center;gap:3px;padding:0 4px;${borde}">` +
        `<img src="${escXml(m.foto || "")}" style="width:36px;height:36px;border-radius:50%;` +
        `object-fit:cover;border:1.5px solid #2980b9;" />` +
        `<div style="font-size:9px;font-weight:700;color:#2F6F8F;text-align:center;line-height:1.15;` +
        `max-width:${Math.max(slotW - 10, 30)}px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">` +
        `${escXml(nombreCorto)}</div>` +
        `<div style="font-size:8px;color:#797D7F;text-align:center;line-height:1.1;` +
        `max-width:${Math.max(slotW - 10, 30)}px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">` +
        `${escXml(m.puestoEmpleado || "")}</div>` +
        `</div>`
      );
    })
    .join("");
  return (
    `<foreignObject x="0" y="0" width="${w}" height="${h}">` +
    `<div xmlns="http://www.w3.org/1999/xhtml" style="display:flex;width:100%;height:100%;align-items:center;box-sizing:border-box;">` +
    slots +
    `</div></foreignObject>`
  );
}

export function registerTemplates() {
  if (_registered) return;
  const OrgChart = window.OrgChart;
  if (!OrgChart) throw new Error("window.OrgChart no está cargado (ver src/index.js)");

  OrgChart.templates.fichaTemplate = Object.assign({}, OrgChart.templates.base);
  OrgChart.templates.fichaTemplate.size = [250, 110];
  OrgChart.templates.fichaTemplate.editFormHeaderColor = "#2F6F8F";
  OrgChart.templates.fichaTemplate.defs += `
    <linearGradient id="fichaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:#FFFFFF;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#F2F7F9;stop-opacity:1" />
    </linearGradient>`;
  OrgChart.templates.fichaTemplate.node =
    '<rect x="0" y="0" width="250" height="110" fill="url(#fichaGradient)" stroke="#C5DCE6" rx="6" ry="6"></rect>';
  OrgChart.templates.fichaTemplate.img_0 =
    '<clipPath id="{randId}"><circle cx="40" cy="55" r="30"></circle></clipPath>' +
    '<image preserveAspectRatio="xMidYMid slice" clip-path="url(#{randId})" xlink:href="{val}" x="10" y="25" width="60" height="60"></image>';
  OrgChart.templates.fichaTemplate.field_0 =
    '<foreignObject x="85" y="25" width="130" height="40">' +
    '<div xmlns="http://www.w3.org/1999/xhtml" style="font-size: 14px; font-weight: bold; color: #2F6F8F; line-height: 1.2; height: auto; max-height: 34px; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; text-align: left;">' +
    "{val}</div></foreignObject>";
  OrgChart.templates.fichaTemplate.field_1 =
    '<foreignObject x="85" y="60" width="130" height="30">' +
    '<div xmlns="http://www.w3.org/1999/xhtml" style="font-size: 11px; color: #797D7F; line-height: 1.2; height: auto; max-height: 27px; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; text-align: left;">' +
    "{val}</div></foreignObject>";
  OrgChart.templates.fichaTemplate.field_2 = "";
  OrgChart.templates.fichaTemplate.field_3 =
    '<g class="focus-btn" data-focus-btn="{val}" style="cursor:pointer;" transform="translate(220, 5)">' +
    '<rect x="0" y="0" width="24" height="24" rx="4" fill="#2F6F8F" opacity="0.9"></rect>' +
    '<circle cx="12" cy="12" r="8" stroke="white" stroke-width="1.5" fill="none"></circle>' +
    '<circle cx="12" cy="12" r="3" fill="white"></circle>' +
    '<line x1="12" y1="4" x2="12" y2="8" stroke="white" stroke-width="1.5"></line>' +
    '<line x1="12" y1="16" x2="12" y2="20" stroke="white" stroke-width="1.5"></line>' +
    '<line x1="4" y1="12" x2="8" y2="12" stroke="white" stroke-width="1.5"></line>' +
    '<line x1="16" y1="12" x2="20" y2="12" stroke="white" stroke-width="1.5"></line></g>';

  const botonDoble =
    '<rect x="-11" y="2" height="32" width="50" rx="7" ry="7" stroke-width="0" fill="#2F6F8F"></rect>' +
    '<line x1="-5" y1="18" x2="33" y2="18" stroke-width="0.5" stroke="rgba(255,255,255,0.4)"></line>' +
    '<circle stroke="#ffffff" stroke-width="1.2" fill="none" cx="6" cy="9" r="1.5"></circle>' +
    '<rect x="3" y="11" rx="0.5" ry="0.5" height="1.5" width="6" stroke-width="0" fill="#ffffff"></rect>' +
    '<line x1="2.5" y1="13" x2="9.5" y2="13" stroke-width="1.2" stroke="#ffffff"></line>' +
    '<text text-anchor="middle" style="font-size: 9px; cursor:pointer;" font-weight="bold" fill="#ffffff" x="28" y="13">{children-count}</text>' +
    '<svg x="-3" y="20" width="10" height="10" viewBox="0 0 15 15" fill="#ffffff"><path d="' +
    PERSON_ICON_PATH +
    '"/></svg>' +
    '<text text-anchor="middle" style="font-size: 9px; cursor:pointer;" font-weight="bold" fill="#ffffff" x="28" y="28">{children-total-count}</text>';

  const botonGrupo = `
    <g transform="matrix(1,0,0,1,-11,2)">
      <rect x="0" y="0" height="32" width="50" rx="7" ry="7" fill="#2F6F8F"></rect>
      <path fill="#ffffff" transform="translate(14, 9) scale(0.9)" d="${PERSON_ICON_PATH}"/>
      <text text-anchor="middle" style="font-size: 11px; cursor:pointer;" font-weight="bold" fill="#ffffff" x="39" y="20">{children-count}</text>
    </g>`;

  const botonPersona = `
    <g transform="matrix(1,0,0,1,-11,2)">
      <rect x="0" y="0" height="32" width="50" rx="7" ry="7" fill="#2F6F8F"></rect>
      <circle stroke="#ffffff" stroke-width="1.2" fill="none" cx="17" cy="14" r="3.5"></circle>
      <rect x="14" y="18" rx="1" ry="1" height="2.5" width="6" fill="#ffffff"></rect>
      <text text-anchor="middle" style="font-size: 11px; cursor:pointer;" font-weight="bold" fill="#ffffff" x="39" y="20">{children-count}</text>
    </g>`;

  OrgChart.templates.fichaComplex = Object.assign({}, OrgChart.templates.fichaTemplate);
  OrgChart.templates.fichaComplex.plus = botonDoble;
  OrgChart.templates.fichaComplex.minus = botonDoble;

  OrgChart.templates.fichaGroup = Object.assign({}, OrgChart.templates.fichaTemplate);
  OrgChart.templates.fichaGroup.plus = botonGrupo;
  OrgChart.templates.fichaGroup.minus = botonGrupo;

  OrgChart.templates.fichaSingle = Object.assign({}, OrgChart.templates.fichaTemplate);
  OrgChart.templates.fichaSingle.plus = botonPersona;
  OrgChart.templates.fichaSingle.minus = botonPersona;

  OrgChart.templates.fichaTemplate.ripple = {
    radius: 15,
    color: "#2F6F8F",
    rect: { x: 0, y: 0, width: 250, height: 110, rx: 15, ry: 15 },
  };

  OrgChart.templates.vacanteTemplate = Object.assign({}, OrgChart.templates.fichaTemplate);
  OrgChart.templates.vacanteTemplate.node = '<rect x="0" y="0" height="{h}" width="{w}" fill="#4a4a4a" rx="5" ry="5"></rect>';
  OrgChart.templates.vacanteTemplate.img_0 = "";
  OrgChart.templates.vacanteTemplate.field_0 =
    '<foreignObject x="10" y="30" width="230" height="40">' +
    '<div xmlns="http://www.w3.org/1999/xhtml" style="font-size: 16px; font-weight: bold; color: #ffffff; line-height: 1.2; height: auto; max-height: 38px; text-align: center; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">' +
    "{val}</div></foreignObject>";
  OrgChart.templates.vacanteTemplate.field_1 =
    '<foreignObject x="10" y="75" width="230" height="20">' +
    '<div xmlns="http://www.w3.org/1999/xhtml" style="font-size: 14px; font-style: italic; color: #e0e0e0; line-height: 1.2; text-align: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">' +
    "{val}</div></foreignObject>";

  OrgChart.templates.vacanteComplex = Object.assign({}, OrgChart.templates.vacanteTemplate);
  OrgChart.templates.vacanteComplex.plus = botonDoble;
  OrgChart.templates.vacanteComplex.minus = botonDoble;
  OrgChart.templates.vacanteGroup = Object.assign({}, OrgChart.templates.vacanteTemplate);
  OrgChart.templates.vacanteGroup.plus = botonGrupo;
  OrgChart.templates.vacanteGroup.minus = botonGrupo;
  OrgChart.templates.vacanteSingle = Object.assign({}, OrgChart.templates.vacanteTemplate);
  OrgChart.templates.vacanteSingle.plus = botonPersona;
  OrgChart.templates.vacanteSingle.minus = botonPersona;
  OrgChart.templates.vacanteSimple = Object.assign({}, OrgChart.templates.vacanteTemplate);

  // Fantasma: nodo invisible de tamaño cero, usado como cabeza-oculta o
  // como relleno de alineación entre grupos.
  OrgChart.templates.ghost = Object.assign({}, OrgChart.templates.ana);
  OrgChart.templates.ghost.size = [0, 0];
  OrgChart.templates.ghost.node = "";
  OrgChart.templates.ghost.plus = "";
  OrgChart.templates.ghost.minus = "";
  OrgChart.templates.ghost.link = "";
  OrgChart.templates.ghost.img_0 = "";
  OrgChart.templates.ghost.field_0 = "";
  OrgChart.templates.ghost.field_1 = "";
  OrgChart.templates.ghost.field_2 = "";
  OrgChart.templates.ghost.field_3 = "";

  // Group: línea nativa al padre (pid) con el mismo estilo gris que el
  // resto del árbol. Sin botón +/- propio — los grupos se colapsan por
  // gesto de click en 'chart.on("click"...)'.
  //
  // Ojo: NO clonar esto en una segunda variante de template (ej.
  // "groupNoLink") para casos donde antes no se quería línea — con dos
  // tags de template distintos en el mismo nodo (`tags: ["group",
  // "groupNoLink"]` + `templateName: "groupNoLink"`) Balkan resuelve mal
  // el link y lo deja vacío pese a que el template clonado sí lo define.
  // Probado: mismo template.link, mismo nodo, la única diferencia era la
  // duplicidad group/groupNoLink en tags — bastó sacarla para que el link
  // apareciera.
  //
  // stroke-width 3px (no 1px como el resto del árbol): esta línea cruza
  // distancias largas hasta GRP_CORPORATIVO y a zoom bajo 1px desaparecía.
  OrgChart.templates.group.link =
    '<path stroke-linejoin="round" stroke="#aeaeae" stroke-width="3px" fill="none" d="M{xa},{ya} {xb},{yb} {xc},{yc} L{xd},{yd}" />';
  OrgChart.templates.group.nodeMenuButton = "";
  OrgChart.templates.group.plus = "";
  OrgChart.templates.group.minus = "";

  // Nombre de la caja de línea de negocio (CORPORATIVO, TRANSPORTE, ...). El
  // vendor lo define a 18px con fill #aeaeae, que en el export —donde el chart
  // se escala fuerte— queda ilegible. Se sube a 22px y se oscurece el gris.
  //
  // 22 y no más: es una etiqueta de contexto, no un título. A 30px competía
  // visualmente con los cargos de las tarjetas, que son el contenido real.
  //
  // `y` acompaña al tamaño: el texto se ancla por su baseline, así que con la
  // fuente más grande hay que bajarlo o se sale del borde superior de la caja.
  OrgChart.templates.group.field_0 =
    `<text ${OrgChart.attr.width}="230" style="font-size: 22px; font-weight: 600;" fill="#8a8a8a" x="{cw}" y="34" text-anchor="middle">{val}</text>`;

  OrgChart.templates.group.min = Object.assign({}, OrgChart.templates.group);
  OrgChart.templates.group.min.link = "";
  OrgChart.templates.group.min.imgs = `{val}`;
  OrgChart.templates.group.min.img_0 = ``;
  OrgChart.templates.group.min.size = [310, 190];

  // GroupCargo compacto (cargos compartidos, ver GRPCARGO_* en api.js):
  // NO usa el contenedor "group" nativo de Balkan — ese contenedor reserva
  // un padding vertical fijo (195px medido con DevTools, sin config
  // expuesta) que desalineaba la fila entera contra los hermanos normales
  // (110px) cada vez que el grupo aparecía al lado de tarjetas comunes, y
  // un parche a mano sobre el SVG renderizado desestabilizaba el layout de
  // nodos NO relacionados al expandir/colapsar otras partes del árbol.
  //
  // En cambio es un nodo ÚNICO de tamaño FIJO (igual alto que fichaTemplate,
  // 110) — a los ojos de Balkan es una tarjeta normal con hijos (pid), así
  // que hereda gratis el link nativo (línea de reporte normal, sin
  // _slinksManuales) y nunca puede desalinear nada. Los miembros (2 o 3+)
  // se dibujan a mano adentro, en franjas separadas por una línea punteada
  // — foto + nombre
  // abreviado + cargo, generados en `buildMiembrosHtml` e inyectados crudos
  // vía field_0 (mismo truco que `group.miGlobo = "{val}"` de abajo).
  // Clonado de fichaTemplate (no de "base") — así hereda gratis el degradé
  // (defs) y el resto de estilos base; "base" a secas dejaba el fondo y el
  // botón de foco transparentes (probado, no alcanza con repetir a mano el
  // mismo fill/stroke).
  OrgChart.templates.groupCargoCompact = Object.assign({}, OrgChart.templates.fichaTemplate);
  OrgChart.templates.groupCargoCompact.size = [250, 110];
  OrgChart.templates.groupCargoCompact.node =
    '<rect x="0" y="0" width="{w}" height="{h}" rx="6" ry="6" fill="url(#fichaGradient)" stroke="#C5DCE6"></rect>';
  OrgChart.templates.groupCargoCompact.img_0 = "";
  OrgChart.templates.groupCargoCompact.field_0 = "{val}";
  OrgChart.templates.groupCargoCompact.field_1 = "";
  OrgChart.templates.groupCargoCompact.field_2 = "";
  // Foco (🎯) apunta al GRUPO, no a un miembro puntual — un botón por
  // miembro requeriría zonas de click a mano dentro del foreignObject de
  // abajo; se prefirió foco a nivel grupo por simplicidad, mismo criterio
  // que "cargoPersona"/detalle abajo (el modal SÍ lista a cada miembro).
  // field_3 hereda tal cual de fichaTemplate (mismo botón, misma posición
  // translate(220,5) — calza con size[0]=250).
  OrgChart.templates.groupCargoCompact.plus = botonGrupo;
  OrgChart.templates.groupCargoCompact.minus = botonGrupo;

  // Variante ancha (3+ miembros): mismo alto (110, es lo único que importa
  // para no desalinear filas), más ancho para que cada franja no quede
  // ilegible — el botón de foco se reposiciona a mano porque su transform
  // no sigue el ancho dinámico del nodo.
  OrgChart.templates.groupCargoCompact3 = Object.assign({}, OrgChart.templates.groupCargoCompact);
  OrgChart.templates.groupCargoCompact3.size = [340, 110];
  OrgChart.templates.groupCargoCompact3.field_3 = OrgChart.templates.groupCargoCompact.field_3.replace(
    "translate(220, 5)",
    "translate(310, 5)",
  );

  OrgChart.templates.group.miGlobo = "{val}";
  OrgChart.templates.group.counter =
    '<g transform="translate({cx}, {h})">' +
    '<rect x="-25" y="-12" width="50" height="24" rx="12" ry="12" fill="#2F6F8F" stroke="#ffffff" stroke-width="2"></rect>' +
    '<svg x="-18" y="-8" width="16" height="16" viewBox="0 0 15 15" fill="#ffffff"><path d="' +
    PERSON_ICON_PATH +
    '"/></svg>' +
    '<text x="8" y="5" text-anchor="middle" fill="#ffffff" style="font-size: 11px; font-weight: bold;">{val}</text></g>';

  OrgChart.templates.orange = Object.assign({}, OrgChart.templates.ana);
  OrgChart.templates.orange.link = '<path stroke-dasharray="5, 5" stroke="#2F6F8F" stroke-width="2" fill="none" d="{d}" />';
  OrgChart.templates.orange.link_field_0 = '<text text-anchor="middle" fill="#2F6F8F" font-size="10px" x="{x}" y="{y}">{val}</text>';

  // --- Vista Cargo: template sin foto, texto a ancho completo ---
  OrgChart.templates.cargoTemplate = Object.assign({}, OrgChart.templates.fichaTemplate);
  OrgChart.templates.cargoTemplate.img_0 = "";
  OrgChart.templates.cargoTemplate.field_0 =
    '<foreignObject x="15" y="15" width="200" height="35">' +
    '<div xmlns="http://www.w3.org/1999/xhtml" style="font-size: 16px; font-weight: bold; color: #2F6F8F; line-height: 1.2; height: auto; max-height: 34px; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; text-align: left;">' +
    "{val}</div></foreignObject>";
  OrgChart.templates.cargoTemplate.field_1 =
    '<foreignObject x="15" y="50" width="200" height="35">' +
    '<div xmlns="http://www.w3.org/1999/xhtml" style="font-size: 14px; color: #333; line-height: 1.2; height: auto; max-height: 34px; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; text-align: left;">' +
    "{val}</div></foreignObject>";
  OrgChart.templates.cargoTemplate.field_2 =
    '<foreignObject x="15" y="85" width="200" height="20">' +
    '<div xmlns="http://www.w3.org/1999/xhtml" style="font-size: 12px; font-style: italic; color: #797D7F; line-height: 1.2; text-align: left;">' +
    "{val}</div></foreignObject>";
  OrgChart.templates.cargoTemplate.field_3 = OrgChart.templates.fichaTemplate.field_3;

  OrgChart.templates.cargoComplex = Object.assign({}, OrgChart.templates.cargoTemplate);
  OrgChart.templates.cargoComplex.plus = botonDoble;
  OrgChart.templates.cargoComplex.minus = botonDoble;
  OrgChart.templates.cargoGroup = Object.assign({}, OrgChart.templates.cargoTemplate);
  OrgChart.templates.cargoGroup.plus = botonGrupo;
  OrgChart.templates.cargoGroup.minus = botonGrupo;
  OrgChart.templates.cargoSingle = Object.assign({}, OrgChart.templates.cargoTemplate);
  OrgChart.templates.cargoSingle.plus = botonPersona;
  OrgChart.templates.cargoSingle.minus = botonPersona;

  // Fantasma de subnivel (relleno cuando se saltan niveles jerárquicos):
  // misma altura que un nodo real para no romper el alineamiento vertical
  // entre grupos, con una línea de conector vertical continua.
  OrgChart.templates.subLevel.size = [250, 110];
  OrgChart.templates.subLevel.node = '<line x1="125" y1="0" x2="125" y2="110" stroke="#aeaeae" stroke-width="1px"/>';
  // Se dispara antes de insertar los fantasmas de subLevel, causando doble
  // offset en nodos con más de un hijo hoja — deshabilitado.
  OrgChart.MIXED_LAYOUT_IF_NUMBER_OF_CHILDREN_IS_MORE_THEN = 99;

  OrgChart.VERTICAL_CHILDREN_ASSISTANT = true;

  registrarVariantesSinNombre(OrgChart);

  _registered = true;
}

// Variantes "sin nombre" para el check OCULTAR NOMBRES de la Vista Cargo
// (ver anonimizar.js). Misma tarjeta sin la línea de `cargoPersona`
// (field_1), con el resto re-espaciado para que no quede un hueco.
//
// `field_1 = ""` (string vacío, no un div vacío ni display:none): así el
// dato NO llega al SVG/PDF exportado. Esconderlo por CSS lo dejaría dentro
// del archivo, legible con Ctrl+F o abriendo el .svg en un editor.
//
// El markup va explícito en vez de parchear el de la base por regex: acá no
// solo se mueven los `y`, también cambian alto, `max-height` y `line-clamp`
// (el área necesita 2 líneas — con `height="20"` y sin clamp, un área larga
// se corta contra el borde).

// Título del cargo: 16px con line-clamp 3 en una caja de 220px. Balkan
// posiciona cada field en un `y` fijo (no hay flujo), así que un wrapper flex
// centra el título dentro de la caja y reparte el sobrante de los títulos
// cortos. `word-break: break-word` evita que una palabra muy larga desborde
// la tarjeta.
function tituloCargo(y, alto, color, centrado = false) {
  return (
    `<foreignObject x="15" y="${y}" width="220" height="${alto}">` +
    `<div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: center; ` +
    `height: ${alto}px; box-sizing: border-box;">` +
    `<div style="font-size: 16px; font-weight: bold; color: ${color}; line-height: 1.2; ` +
    `max-height: ${alto}px; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; ` +
    `-webkit-line-clamp: 3; -webkit-box-orient: vertical; word-break: break-word; ` +
    `text-align: ${centrado ? "center" : "left"}; width: 100%;">{val}</div>` +
    `</div></foreignObject>`
  );
}

// Área/departamento a 14px y en un gris más oscuro: en el export el chart se
// escala mucho y a 11-12px el texto quedaba ilegible.
function areaCargo(y) {
  return (
    `<foreignObject x="15" y="${y}" width="220" height="34">` +
    `<div xmlns="http://www.w3.org/1999/xhtml" style="font-size: 14px; font-style: italic; color: #595959; ` +
    `line-height: 1.2; max-height: 34px; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; ` +
    `-webkit-line-clamp: 2; -webkit-box-orient: vertical; word-break: break-word; ` +
    `text-align: left;">{val}</div></foreignObject>`
  );
}

const VARIANTES_SIN_NOMBRE = [
  {
    // cargo*: nodo 250x110, sin banda.
    bases: ["cargoTemplate", "cargoComplex", "cargoGroup", "cargoSingle"],
    // 3 líneas de 14px = 51px, caja de 54. Título 12..66, área 72..104:
    // 6px de separación y 6px de margen abajo.
    // título 8..66 (3 líneas de 16px = 58px), área 70..104. Nodo de 110.
    campos: () => ({ field_0: tituloCargo(8, 58, "#2F6F8F"), field_1: "", field_2: areaCargo(70) }),
  },
  {
    // vacante*: nodo 250x110, texto blanco centrado sobre gris oscuro. No
    // trae área (field_2 = "" heredado de fichaTemplate): el título ocupa
    // 25..85, centrado en los dos ejes.
    bases: ["vacanteTemplate", "vacanteComplex", "vacanteGroup", "vacanteSingle", "vacanteSimple"],
    campos: () => ({
      field_0: tituloCargo(24, 60, "#ffffff", true),
      field_1: "",
      field_2: "",
    }),
  },
];

export function registrarVariantesSinNombre(OrgChart) {
  VARIANTES_SIN_NOMBRE.forEach(({ bases, campos }) => {
    bases.forEach((base) => {
      const plantillaBase = OrgChart.templates[base];
      if (!plantillaBase) return;
      OrgChart.templates[`${base}SinNombre`] = Object.assign({}, plantillaBase, campos(base));
    });
  });
}

export const personaBinding = {
  field_0: "nombre",
  field_1: "puesto",
  field_3: "id",
  img_0: "img",
  conteo: "conteo",
  miGlobo: "conteo",
};

export const cargoBinding = {
  field_0: "cargoPuesto",
  field_1: "cargoPersona",
  field_2: "cargoDepto",
  field_3: "id",
  conteo: "conteo",
  miGlobo: "conteo",
};

// `opciones.ocultarNombres` (solo Cargo) remapea las familias cargo* y
// vacante* a sus variantes SinNombre.
//
// Los nodos hoja de cargo NO llevan tag de template (buildTree solo pushea
// cargoSingle/Group/Complex cuando tienen reportes), así que caen en
// `chart.config.template` — ese default se cambia aparte, en
// OrgChartCanvas.applyModeBinding().
export function buildTagsConfig(OrgChart, opciones = {}) {
  const { esCargo = false, ocultarNombres = false } = opciones;
  const sufijo = esCargo && ocultarNombres ? "SinNombre" : "";

  // cargo*/vacante* solo existen en Cargo, alcanza el sufijo.
  const conSufijo = (base) => ({ template: `${base}${sufijo}` });

  return {
    "sub-level-0": { subLevels: 0, levelSeparation: 60 },
    "sub-level-1": { subLevels: 1, levelSeparation: 60 },
    "sub-level-2": { subLevels: 2, levelSeparation: 60 },
    "sub-level-3": { subLevels: 3, levelSeparation: 60 },
    "sub-level-4": { subLevels: 4, levelSeparation: 60 },
    "sub-level-5": { subLevels: 5, levelSeparation: 60 },
    "sub-level-6": { subLevels: 6, levelSeparation: 60 },
    "sub-level-7": { subLevels: 7, levelSeparation: 60 },
    "sub-level-8": { subLevels: 8, levelSeparation: 60 },
    "sub-level-9": { subLevels: 9, levelSeparation: 60 },
    "sub-level-10": { subLevels: 10, levelSeparation: 60 },
    "group-head-align": { levelSeparation: 100 },
    group: { template: "group", nodeBinding: { conteo: "conteo", imgs: "grupoMinFotos" } },
    groupCargoCompact: { template: "groupCargoCompact" },
    groupCargoCompact3: { template: "groupCargoCompact3" },
    fichaComplex: { template: "fichaComplex" },
    fichaGroup: { template: "fichaGroup" },
    fichaSingle: { template: "fichaSingle" },
    cargoComplex: conSufijo("cargoComplex"),
    cargoGroup: conSufijo("cargoGroup"),
    cargoSingle: conSufijo("cargoSingle"),
    vacanteComplex: conSufijo("vacanteComplex"),
    vacanteGroup: conSufijo("vacanteGroup"),
    vacanteSingle: conSufijo("vacanteSingle"),
    vacanteSimple: conSufijo("vacanteSimple"),
    fantasma: { template: "ghost", nodeExtent: { width: 0, height: 0 } },
    filter: { template: "dot" },
    levelSeparation: 20,
    "level-0": {},
    "level-1": {},
    "level-2": {},
    "level-3": {},
    "level-4": {},
    "level-5": {},
    "level-6": {},
    "level-7": {},
    "level-8": {},
    "level-9": {},
    "level-99": {},
    "sublevel-node": {},
  };
}
