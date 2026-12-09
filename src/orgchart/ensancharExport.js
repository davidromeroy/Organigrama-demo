// Ensancha el SVG exportado para que los nombres entren completos.
//
// En pantalla las tarjetas miden 250 px y el nombre va a 14 px con
// line-clamp: los nombres largos salen con "…". El archivo lleva lo mismo
// que la app —mismas jerarquías, mismo orden, mismos templates— pero con
// tarjetas un poco más anchas y el nombre un punto más chico.
//
// En vez de redibujar cada template, se transforma el SVG que ya arma el
// vendor (`exportSVG`), que tiene todo con coordenadas absolutas:
//
//   - cada nodo es un <g data-n-id> con `matrix(1,0,0,1,x,y)`;
//   - cada línea es un <path> con puntos absolutos.
//
// Multiplicar TODAS las x por K corre los nodos y las líneas a la vez: el
// centro de una tarjeta (x + 125) pasa a K·x + 150, que es justo el centro de
// la tarjeta ensanchada a 300. Las y no se tocan: los escalones de
// jerarquía quedan idénticos a la app.
//
// Corre ANTES de svgSinForeignObject: ese paso mide el texto con el layout
// real del navegador, así que el ancho nuevo de cada foreignObject es el que
// decide los cortes de línea.
import { PERSON_ICON_PATH } from "./templates";

const K = 1.2;
const ACENTO = "#0F766E";
// Nombre en 13 px (pantalla: 14): con 200 px de área de texto un nombre y
// dos apellidos entran en 2 líneas sin "…".
const FUENTE_NOMBRE = "13px";
const MARGEN = 40;

const r2 = (n) => Math.round(n * 100) / 100;

// "M20,305 20,335 -855,335 L-855,365" o "M 108312.5 330 L ..." -> x * K.
function escalarPath(d) {
  const tokens = String(d).match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi);
  if (!tokens) return d;
  let cmd = "M";
  let i = 0;
  return tokens
    .map((t) => {
      if (/^[a-zA-Z]$/.test(t)) {
        cmd = t.toUpperCase();
        i = 0;
        return t;
      }
      const v = parseFloat(t);
      let out = v;
      if (cmd === "H") out = v * K;
      else if (cmd !== "V") out = i % 2 === 0 ? v * K : v;
      i += 1;
      return String(r2(out));
    })
    .join(" ");
}

function escalarTransformX(el, fn) {
  const t = el.getAttribute("transform");
  if (!t) return;
  let m = t.match(/matrix\(\s*([^)]+)\)/);
  if (m) {
    const p = m[1].split(/[\s,]+/).map(Number);
    if (p.length === 6) {
      p[4] = fn(p[4]);
      el.setAttribute("transform", `matrix(${p.join(",")})`);
    }
    return;
  }
  m = t.match(/translate\(\s*(-?[\d.]+)(?:[\s,]+(-?[\d.]+))?\s*\)/);
  if (m) el.setAttribute("transform", t.replace(m[0], `translate(${r2(fn(parseFloat(m[1])))}, ${m[2] || 0})`));
}

const esGrupo = (g) => /\bgroup\b/.test(g.getAttribute("class") || "") && !/groupCargoCompact/.test(g.getAttribute("class") || "");
const esSubnivel = (g) => /_sub_level_index_/.test(g.getAttribute("data-n-id") || "");

// Caja de línea de negocio: se escala todo su interior en x (rect, título
// centrado, globo de conteo en la esquina).
function ensancharGrupo(g) {
  g.querySelectorAll("rect").forEach((r) => {
    if (r.hasAttribute("width")) r.setAttribute("width", r2(parseFloat(r.getAttribute("width")) * K));
    if (r.hasAttribute("x")) r.setAttribute("x", r2(parseFloat(r.getAttribute("x")) * K));
  });
  g.querySelectorAll("text").forEach((t) => {
    if (t.hasAttribute("x")) t.setAttribute("x", r2(parseFloat(t.getAttribute("x")) * K));
  });
  g.querySelectorAll("g").forEach((h) => escalarTransformX(h, (x) => x * K));
}

const fondoAlto = (g) => (g.querySelector("rect") || { getAttribute: () => 110 }).getAttribute("height");

// Tarjeta: el fondo crece de W0 a W0·K. Lo anclado a la izquierda (foto en
// x=10, texto en x=85) queda donde está; el área de texto se estira hasta el
// borde derecho nuevo; lo centrado se corre medio delta.
function ensancharTarjeta(g, W0) {
  const dw = W0 * (K - 1);
  const W1 = W0 + dw;
  g.querySelectorAll("rect").forEach((r) => {
    if (Math.abs(parseFloat(r.getAttribute("width")) - W0) < 0.5) r.setAttribute("width", r2(W1));
  });
  g.querySelectorAll("foreignObject").forEach((fo) => {
    const x = parseFloat(fo.getAttribute("x")) || 0;
    const w = parseFloat(fo.getAttribute("width")) || 0;
    const centrado = Math.abs(x + w / 2 - W0 / 2) < 6;
    fo.setAttribute("width", r2(centrado ? w + dw : Math.max(w, W1 - x - 15)));
    const y = parseFloat(fo.getAttribute("y")) || 0;
    const h = parseFloat(fo.getAttribute("height")) || 0;
    fo.querySelectorAll("div").forEach((div) => {
      let st = div.getAttribute("style") || "";
      if (/font-weight:\s*bold/.test(st) && /font-size:\s*14px/.test(st)) {
        st = st.replace(/font-size:\s*14px/, `font-size: ${FUENTE_NOMBRE}`);
      }
      // Vista por Cargo: el título del cargo va a 16 px y los más largos no
      // entran en 2 líneas ni con la tarjeta ancha. Se bajan TODOS a 14,
      // parejo.
      if (/font-weight:\s*bold/.test(st) && /font-size:\s*16px/.test(st) && x < 30) {
        st = st.replace(/font-size:\s*16px/, "font-size: 14px");
      }
      // Anchos fijos en px (franjas de los puestos compartidos, ver
      // buildMiembrosHtml): crecen con la tarjeta.
      st = st.replace(/max-width:\s*([\d.]+)px/g, (m0, v) => `max-width:${r2(parseFloat(v) * K)}px`);
      // Una sola línea con "…" (cargo de las vacantes, franjas compartidas):
      // se deja cortar en 2 líneas. Si el texto es de 13 px o más y no es
      // negrita, se baja a 12 para que las 2 líneas entren en el alto fijo.
      if (/white-space:\s*nowrap/.test(st)) {
        st = st.replace(/white-space:\s*nowrap/, "white-space: normal");
        const fs = parseFloat((st.match(/font-size:\s*([\d.]+)px/) || [])[1]);
        if (fs >= 13 && !/font-weight:\s*bold/.test(st)) st = st.replace(/font-size:\s*[\d.]+px/, "font-size: 12px");
        if (h && h < 30) fo.setAttribute("height", r2(Math.max(h, Math.min(34, (parseFloat(fondoAlto(g)) || 110) - y - 2))));
      }
      // max-height más bajo que las líneas que permite el clamp (cargoTemplate:
      // 16 px x 1.2 x 2 = 38.4 contra max-height 34): la segunda línea queda
      // medio recortada y al convertir se pierde. Se sube a lo justo.
      let clamp = parseInt((st.match(/-webkit-line-clamp:\s*(\d+)/) || [])[1], 10);
      // Cargos muy largos: el texto que no es negrita puede usar una 3ª línea si entra en
      // el alto fijo de la tarjeta y no hay otro texto debajo. Así no hace
      // falta achicar la fuente solo para ese caso.
      if (clamp === 2 && !/font-weight:\s*bold/.test(st)) {
        const fs3 = parseFloat((st.match(/font-size:\s*([\d.]+)px/) || [])[1]);
        const lh3 = parseFloat((st.match(/line-height:\s*([\d.]+)(?!px)/) || [])[1]) || 1.2;
        const alto3 = Math.ceil(fs3 * lh3 * 3) + 1;
        const debajo = Array.from(g.querySelectorAll("foreignObject")).some((o) => (parseFloat(o.getAttribute("y")) || 0) > y);
        if (fs3 && !debajo && y + alto3 <= (parseFloat(fondoAlto(g)) || 110) - 4) {
          st = st.replace(/-webkit-line-clamp:\s*2/, "-webkit-line-clamp: 3");
          clamp = 3;
        }
      }
      const fsz = parseFloat((st.match(/font-size:\s*([\d.]+)px/) || [])[1]);
      if (clamp && fsz) {
        const lh = parseFloat((st.match(/line-height:\s*([\d.]+)(?!px)/) || [])[1]) || 1.2;
        const justo = Math.ceil(fsz * lh * clamp) + 1;
        st = st.replace(/max-height:\s*([\d.]+)px/, (m0, v) => `max-height: ${Math.max(parseFloat(v), justo)}px`);
        if (h && h < justo) fo.setAttribute("height", justo);
      }
      div.setAttribute("style", st);
    });
  });
  g.querySelectorAll("text").forEach((t) => {
    if (t.getAttribute("text-anchor") === "middle" && t.hasAttribute("x")) {
      t.setAttribute("x", r2(parseFloat(t.getAttribute("x")) + dw / 2));
    }
  });
  return W1;
}

// Píldora de conteo (botonDoble / botonGrupo / botonPersona de templates.js).
// El export del vendor no incluye los botones +/-, así que sin esto el archivo
// pierde los números de gente a cargo.
function pildora(doc, directos, total, tipo) {
  const ns = "http://www.w3.org/2000/svg";
  const g = doc.createElementNS(ns, "g");
  const partes = [`<rect x="0" y="0" width="50" height="32" rx="7" ry="7" fill="${ACENTO}"/>`];
  const texto = (x, y, fs, v) =>
    `<text x="${x}" y="${y}" font-family="Arial" font-size="${fs}" font-weight="bold" fill="#ffffff" text-anchor="middle">${v}</text>`;
  if (tipo === "doble") {
    partes.push(
      '<line x1="6" y1="16" x2="44" y2="16" stroke="#ffffff" stroke-opacity="0.4" stroke-width="0.5"/>',
      '<circle cx="17" cy="7" r="1.5" fill="none" stroke="#ffffff" stroke-width="1.2"/>',
      '<rect x="14" y="9" width="6" height="1.5" rx="0.5" fill="#ffffff"/>',
      texto(35, 11, 9, directos),
      `<g transform="translate(12,19) scale(0.67)"><path fill="#ffffff" d="${PERSON_ICON_PATH}"/></g>`,
      texto(35, 27, 9, total),
    );
  } else if (tipo === "persona") {
    partes.push(
      '<circle cx="17" cy="14" r="3.5" fill="none" stroke="#ffffff" stroke-width="1.2"/>',
      '<rect x="14" y="18" width="6" height="2.5" rx="1" fill="#ffffff"/>',
      texto(35, 20, 11, directos),
    );
  } else {
    partes.push(`<g transform="translate(11,9) scale(0.9)"><path fill="#ffffff" d="${PERSON_ICON_PATH}"/></g>`, texto(35, 20, 11, directos));
  }
  const frag = new DOMParser().parseFromString(`<svg xmlns="${ns}">${partes.join("")}</svg>`, "image/svg+xml");
  Array.from(frag.documentElement.childNodes).forEach((n) => g.appendChild(doc.importNode(n, true)));
  return g;
}

function tipoPildora(clase, directos, total) {
  if (/groupCargoCompact/.test(clase)) return "grupo";
  if (directos === total) return directos === 1 ? "persona" : "grupo";
  return "doble";
}

// `datos(id)` devuelve los datos del nodo en el chart (para _directos/_total).
export function ensancharExport(contenido, datos) {
  if (!contenido || typeof contenido !== "string") return contenido;
  try {
    const doc = new DOMParser().parseFromString(contenido, "image/svg+xml");
    if (doc.querySelector("parsererror")) return contenido;
    const svg = doc.documentElement;
    // El string puede venir envuelto: buscar el <svg> que tiene los nodos.
    const raiz = svg.querySelector("[data-n-id]") ? svg.querySelector("[data-n-id]").parentNode : svg;

    Array.from(raiz.querySelectorAll("[data-n-id]")).forEach((g) => {
      if (g.parentNode !== raiz) return; // solo nodos de primer nivel
      escalarTransformX(g, (x) => x * K);
      if (esGrupo(g)) return ensancharGrupo(g);
      if (esSubnivel(g)) {
        g.querySelectorAll("line").forEach((l) => {
          ["x1", "x2"].forEach((a) => l.hasAttribute(a) && l.setAttribute(a, r2(parseFloat(l.getAttribute(a)) * K)));
        });
        return undefined;
      }
      const fondo = g.querySelector("rect");
      if (!fondo) return undefined; // fantasma: solo posición
      const W0 = parseFloat(fondo.getAttribute("width")) || 250;
      const H = parseFloat(fondo.getAttribute("height")) || 110;
      const W1 = ensancharTarjeta(g, W0);
      const d = (datos && datos(g.getAttribute("data-n-id"))) || {};
      const directos = Number(d._directos) || 0;
      const total = Number(d._total) || 0;
      if (directos > 0) {
        const p = pildora(doc, directos, total, tipoPildora(g.getAttribute("class") || "", directos, total));
        p.setAttribute("transform", `translate(${r2(W1 / 2 - 25)}, ${r2(H - 12)})`);
        g.appendChild(p);
      }
      return undefined;
    });

    // Líneas (links nativos y líneas de reporte manuales): todas absolutas.
    raiz.querySelectorAll("path").forEach((p) => {
      if (p.closest("[data-n-id]") || p.closest("defs")) return; // íconos de nodos y defs no
      p.setAttribute("d", escalarPath(p.getAttribute("d")));
    });

    // viewBox: x y ancho escalados, más un margen para que no se corten bordes.
    const vb = (raiz.getAttribute("viewBox") || "").split(/[\s,]+/).map(Number);
    if (vb.length === 4 && vb.every(Number.isFinite)) {
      const nuevo = [vb[0] * K - MARGEN, vb[1] - MARGEN, vb[2] * K + 2 * MARGEN, vb[3] + 2 * MARGEN];
      raiz.setAttribute("viewBox", nuevo.map(r2).join(" "));
      raiz.setAttribute("width", r2(nuevo[2]));
      raiz.setAttribute("height", r2(nuevo[3]));
    }
    return new XMLSerializer().serializeToString(svg);
  } catch (e) {
    console.error("[export] No se pudo ensanchar el SVG, se exporta sin cambios:", e);
    return contenido;
  }
}
