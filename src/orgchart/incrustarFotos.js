// Incrusta las fotos del SVG exportado como data URI. Enlazadas, Illustrator
// no las encuentra y pregunta foto por foto ("Could not find the linked
// file"). En la demo las fotos son del mismo origen (public/fotos/).

// Sin límite, todas las fotos se piden a la vez.
const CONCURRENCIA = 8;

function aDataUri(blob) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(lector.result);
    lector.onerror = () => reject(lector.error);
    lector.readAsDataURL(blob);
  });
}

function urlParaPedir(href) {
  if (!href || href.startsWith("data:")) return null;
  try {
    const u = new URL(href, window.location.href);
    if (u.origin === window.location.origin) return u.href;
  } catch (e) {
    /* href inválido: se deja como está */
  }
  return null;
}

// Lado máximo de la foto incrustada. En la tarjeta se ve a 60 px; 160 deja
// margen para ampliar en Illustrator sin que el archivo pese cientos de MB.
const LADO_FOTO = 160;

async function achicar(blob) {
  if (typeof createImageBitmap !== "function") return aDataUri(blob);
  const bmp = await createImageBitmap(blob);
  const f = Math.min(1, LADO_FOTO / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * f));
  c.height = Math.max(1, Math.round(bmp.height * f));
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  if (bmp.close) bmp.close();
  return c.toDataURL("image/jpeg", 0.8);
}

async function bajar(url) {
  const r = await fetch(url, { credentials: "same-origin" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const blob = await r.blob();
  try {
    return await achicar(blob);
  } catch (e) {
    // Si el navegador no puede decodificarla (formato raro), va tal cual.
    return aDataUri(blob);
  }
}

// Recibe el SVG como string y devuelve el SVG con las fotos incrustadas. Una
// foto que no baja queda enlazada como antes — no se cancela el export por
// una foto.
export async function incrustarFotos(contenido) {
  if (!contenido || typeof contenido !== "string") return contenido;
  try {
    const doc = new DOMParser().parseFromString(contenido, "image/svg+xml");
    if (doc.querySelector("parsererror")) return contenido;
    const imagenes = Array.from(doc.querySelectorAll("image"));
    if (imagenes.length === 0) return contenido;

    const hrefDe = (im) => im.getAttribute("href") || im.getAttributeNS("http://www.w3.org/1999/xlink", "href");

    // Una descarga por URL distinta, aunque la foto aparezca varias veces.
    const porUrl = new Map();
    imagenes.forEach((im) => {
      const url = urlParaPedir(hrefDe(im));
      if (!url) return;
      if (!porUrl.has(url)) porUrl.set(url, []);
      porUrl.get(url).push(im);
    });

    const pendientes = Array.from(porUrl.keys());
    let fallidas = 0;
    const trabajador = async () => {
      while (pendientes.length) {
        const url = pendientes.shift();
        try {
          const dato = await bajar(url);
          porUrl.get(url).forEach((im) => {
            im.setAttribute("href", dato);
            im.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", dato);
          });
        } catch (e) {
          fallidas += 1;
        }
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCIA }, trabajador));
    if (fallidas) console.warn(`[export] ${fallidas} de ${porUrl.size} fotos no se pudieron incrustar; quedan enlazadas.`);

    return new XMLSerializer().serializeToString(doc.documentElement);
  } catch (e) {
    console.error("[export] No se pudieron incrustar las fotos:", e);
    return contenido;
  }
}
