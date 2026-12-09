// Convierte los <foreignObject> del SVG exportado en SVG nativo (<text>,
// <image>), para que el archivo abra en Adobe Illustrator.
//
// Las tarjetas dibujan nombre y cargo con HTML dentro de <foreignObject>
// (ver templates.js): es la única forma de tener corte de línea automático y
// el "…" de -webkit-line-clamp. Illustrator no soporta foreignObject — con
// esos archivos se cierra.
//
// En vez de recalcular el corte de línea a mano (adivinando anchos de
// fuente), se monta el SVG en un contenedor oculto y se le pregunta al
// navegador dónde quedó cada palabra (Range.getClientRects). Así el archivo
// sale con los mismos cortes que se ven en pantalla. Lo que el clamp deja
// fuera de la caja se descarta y la última línea visible lleva "…".

const SVG_NS = "http://www.w3.org/2000/svg";
const XLINK_NS = "http://www.w3.org/1999/xlink";

// Primer ancestro (dentro del foreignObject) que recorta su contenido.
function cajaDeRecorte(el, fo) {
  let actual = el;
  while (actual && actual !== fo) {
    if (actual.nodeType === 1) {
      const cs = getComputedStyle(actual);
      if (cs.overflow === "hidden" || cs.overflowY === "hidden") return actual.getBoundingClientRect();
    }
    actual = actual.parentNode;
  }
  return fo.getBoundingClientRect();
}

function dentroDe(r, caja) {
  const tol = 1;
  return r.top >= caja.top - tol && r.bottom <= caja.bottom + tol && r.left >= caja.left - tol && r.right <= caja.right + tol;
}

// Agrupa las palabras de un nodo de texto por línea visual.
function lineasDeTexto(nodoTexto, caja) {
  const texto = nodoTexto.nodeValue;
  const rango = document.createRange();
  const lineas = [];
  let truncado = false;
  const re = /\S+/g;
  let m;
  while ((m = re.exec(texto))) {
    rango.setStart(nodoTexto, m.index);
    rango.setEnd(nodoTexto, m.index + m[0].length);
    const rects = Array.from(rango.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
    if (rects.length === 0) continue;
    const r = rects[0];
    if (!dentroDe(r, caja)) {
      truncado = true;
      continue;
    }
    const linea = lineas.find((l) => Math.abs(l.top - r.top) < r.height / 2);
    if (linea) {
      linea.palabras.push(m[0]);
      linea.right = Math.max(linea.right, r.right);
    } else {
      lineas.push({ top: r.top, bottom: r.bottom, left: r.left, right: r.right, palabras: [m[0]] });
    }
  }
  lineas.sort((a, b) => a.top - b.top);
  return { lineas, truncado };
}

// Punto de pantalla -> coordenadas de usuario del elemento `ref`.
function aUsuario(inv, x, y) {
  const p = new DOMPoint(x, y).matrixTransform(inv);
  return { x: p.x, y: p.y };
}

const num = (v) => Math.round(v * 100) / 100;

function crearTexto(doc, linea, cs, inv, escala, sufijo) {
  const t = doc.createElementNS(SVG_NS, "text");
  const fontSize = parseFloat(cs.fontSize) || 12;
  // Línea base: centro de la caja de la línea + ~0.35em (alto de x de una
  // sans-serif). Illustrator no respeta dominant-baseline de forma fiable.
  const yPantalla = (linea.top + linea.bottom) / 2 + fontSize * escala * 0.35;
  const p = aUsuario(inv, linea.left, yPantalla);
  t.setAttribute("x", num(p.x));
  t.setAttribute("y", num(p.y));
  t.setAttribute("font-size", num(fontSize));
  t.setAttribute("font-family", cs.fontFamily || "Arial, Helvetica, sans-serif");
  if (cs.fontWeight && cs.fontWeight !== "400" && cs.fontWeight !== "normal") t.setAttribute("font-weight", cs.fontWeight);
  if (cs.fontStyle === "italic") t.setAttribute("font-style", "italic");
  t.setAttribute("fill", cs.color || "#000");
  t.textContent = linea.palabras.join(" ") + (sufijo || "");
  return t;
}

function crearImagen(doc, img, inv, defs, idx) {
  const r = img.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const a = aUsuario(inv, r.left, r.top);
  const b = aUsuario(inv, r.right, r.bottom);
  const w = b.x - a.x;
  const h = b.y - a.y;
  const g = doc.createElementNS(SVG_NS, "g");
  const im = doc.createElementNS(SVG_NS, "image");
  const src = img.getAttribute("src") || "";
  im.setAttribute("href", src);
  im.setAttributeNS(XLINK_NS, "xlink:href", src);
  im.setAttribute("x", num(a.x));
  im.setAttribute("y", num(a.y));
  im.setAttribute("width", num(w));
  im.setAttribute("height", num(h));
  im.setAttribute("preserveAspectRatio", "xMidYMid slice");
  // Foto redonda (border-radius:50%): clipPath circular.
  if (/50%/.test(getComputedStyle(img).borderRadius) || parseFloat(getComputedStyle(img).borderRadius) >= r.width / 2) {
    const id = `fo-clip-${idx}`;
    const cp = doc.createElementNS(SVG_NS, "clipPath");
    cp.setAttribute("id", id);
    const c = doc.createElementNS(SVG_NS, "circle");
    c.setAttribute("cx", num(a.x + w / 2));
    c.setAttribute("cy", num(a.y + h / 2));
    c.setAttribute("r", num(Math.min(w, h) / 2));
    cp.appendChild(c);
    defs.appendChild(cp);
    im.setAttribute("clip-path", `url(#${id})`);
  }
  g.appendChild(im);
  return g;
}

// Reemplaza un foreignObject (ya montado y con layout) por un <g> nativo.
function convertirUno(fo, defs, contador) {
  const doc = fo.ownerDocument;
  const padre = fo.parentNode;
  const ctm = padre.getScreenCTM && padre.getScreenCTM();
  if (!ctm) return;
  const inv = ctm.inverse();
  const escala = Math.hypot(ctm.a, ctm.b) || 1;
  const g = doc.createElementNS(SVG_NS, "g");

  const recorrer = (n) => {
    if (n.nodeType === 3) {
      if (!n.nodeValue.trim()) return;
      const el = n.parentNode;
      const cs = getComputedStyle(el);
      const { lineas, truncado } = lineasDeTexto(n, cajaDeRecorte(el, fo));
      lineas.forEach((l, i) => {
        const ultima = i === lineas.length - 1;
        g.appendChild(crearTexto(doc, l, cs, inv, escala, ultima && truncado ? "…" : ""));
      });
      return;
    }
    if (n.nodeType !== 1) return;
    if (n.localName === "img") {
      const im = crearImagen(doc, n, inv, defs, contador.n++);
      if (im) g.appendChild(im);
      return;
    }
    n.childNodes.forEach(recorrer);
  };
  fo.childNodes.forEach(recorrer);
  padre.replaceChild(g, fo);
}

// Los <style> que mete el vendor (todo el CSS de la interfaz de Balkan:
// @media, @keyframes, variables CSS) cierran Illustrator al abrir el archivo
// — probado con el mismo SVG con y sin <style>: solo el que los tiene se
// cierra. Las tarjetas no los necesitan: colores y tamaños ya
// van como atributos.
function quitarEstilos(svg) {
  Array.from(svg.querySelectorAll("style")).forEach((st) => st.parentNode.removeChild(st));
}

// Una sola fuente, presente en Mac y Windows. Con la lista que hereda del CSS
// ("Helvetica, Segoe UI, Arial…") Illustrator en Mac reclama Segoe UI.
const FUENTE_EXPORT = "Arial";

function fijarFuente(svg) {
  Array.from(svg.querySelectorAll("text, tspan")).forEach((t) => {
    if (t.hasAttribute("font-family")) t.setAttribute("font-family", FUENTE_EXPORT);
    if (t.style && t.style.fontFamily) t.style.fontFamily = FUENTE_EXPORT;
  });
  svg.setAttribute("font-family", FUENTE_EXPORT);
}

// El lienzo de Illustrator tiene un máximo de 16.383 pt por lado. Con un
// árbol grande todo expandido el SVG puede pasar de eso: se achica el
// tamaño declarado (width/height) manteniendo el viewBox, así entra en el
// lienzo y sigue siendo vectorial — se amplía sin perder calidad.
const MAX_LADO_ILLUSTRATOR = 16000;

function ajustarAlLienzoDeIllustrator(svg) {
  const w = parseFloat(svg.getAttribute("width"));
  const h = parseFloat(svg.getAttribute("height"));
  if (!(w > 0) || !(h > 0)) return;
  const factor = MAX_LADO_ILLUSTRATOR / Math.max(w, h);
  if (factor >= 1) return;
  if (!svg.getAttribute("viewBox")) svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.setAttribute("width", Math.floor(w * factor));
  svg.setAttribute("height", Math.floor(h * factor));
}

// Recibe el SVG exportado como string (XML válido) y devuelve el mismo SVG sin
// foreignObject. Ante cualquier problema devuelve el original: mejor un
// archivo que no abra en Illustrator que cancelar la descarga.
export function svgSinForeignObject(contenido) {
  if (!contenido || typeof contenido !== "string") return contenido;
  let host = null;
  try {
    const parsed = new DOMParser().parseFromString(contenido, "image/svg+xml");
    if (parsed.querySelector("parsererror")) return contenido;
    const svg = document.importNode(parsed.documentElement, true);

    // Montado fuera de pantalla pero con layout real (visibility, no
    // display:none: sin layout getClientRects devuelve vacío).
    host = document.createElement("div");
    host.setAttribute("aria-hidden", "true");
    host.style.cssText = "position:absolute;left:-200000px;top:0;visibility:hidden;pointer-events:none;";
    host.appendChild(svg);
    document.body.appendChild(host);

    let defs = svg.querySelector("defs");
    if (!defs) {
      defs = document.createElementNS(SVG_NS, "defs");
      svg.insertBefore(defs, svg.firstChild);
    }
    const contador = { n: 0 };
    Array.from(svg.querySelectorAll("foreignObject")).forEach((fo) => convertirUno(fo, defs, contador));

    host.removeChild(svg);
    quitarEstilos(svg);
    fijarFuente(svg);
    ajustarAlLienzoDeIllustrator(svg);
    return new XMLSerializer().serializeToString(svg);
  } catch (e) {
    console.error("[export] No se pudo convertir foreignObject a SVG nativo:", e);
    return contenido;
  } finally {
    if (host && host.parentNode) host.parentNode.removeChild(host);
  }
}
