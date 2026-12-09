// Genera el dataset ficticio de la demo: public/data/persona.json,
// public/data/cargo.json y un avatar SVG con iniciales por persona en
// public/fotos/. Empresa, nombres y correos son inventados.
//
//   node scripts/generar-datos.mjs

import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const DOMINIO = "altamar.example";

// [posición, reporta a, puesto, nivel, departamento, línea, plazas, vacantes]
const POSICIONES = [
  ["00001", "0", "PRESIDENTE EJECUTIVO", 1, "PRESIDENCIA", "CORPORATIVO", 1, 0],
  ["00002", "00001", "GERENTE GENERAL", 2, "GERENCIA GENERAL", "CORPORATIVO", 1, 0],
  ["00003", "00001", "ASISTENTE DE PRESIDENCIA", 5, "PRESIDENCIA", "CORPORATIVO", 1, 0],
  ["00004", "00001", "ASESOR LEGAL", 3, "LEGAL", "CORPORATIVO", 1, 0],
  ["00005", "00001", "AUDITOR INTERNO", 3, "AUDITORÍA", "CORPORATIVO", 1, 0],
  ["00006", "00002", "GERENTE FINANCIERO", 3, "FINANZAS", "CORPORATIVO", 1, 0],
  ["00007", "00006", "CONTADOR GENERAL", 4, "CONTABILIDAD", "CORPORATIVO", 1, 0],
  ["00008", "00007", "ANALISTA CONTABLE", 5, "CONTABILIDAD", "CORPORATIVO", 2, 0],
  ["00009", "00006", "TESORERO", 4, "TESORERÍA", "CORPORATIVO", 1, 0],
  ["00010", "00006", "JEFE DE COMPRAS", 4, "COMPRAS", "CORPORATIVO", 1, 0],
  ["00011", "00010", "ASISTENTE DE COMPRAS", 6, "COMPRAS", "CORPORATIVO", 1, 0],
  ["00012", "00002", "GERENTE DE TALENTO HUMANO", 3, "TALENTO HUMANO", "CORPORATIVO", 1, 0],
  ["00013", "00012", "ANALISTA DE NÓMINA", 5, "TALENTO HUMANO", "CORPORATIVO", 1, 0],
  ["00014", "00012", "ANALISTA DE SELECCIÓN", 5, "TALENTO HUMANO", "CORPORATIVO", 1, 1],
  ["00015", "00002", "GERENTE DE TECNOLOGÍA", 3, "TECNOLOGÍA", "CORPORATIVO", 1, 0],
  ["00016", "00015", "JEFE DE DESARROLLO", 4, "TECNOLOGÍA", "CORPORATIVO", 1, 0],
  ["00017", "00016", "DESARROLLADOR DE SOFTWARE", 5, "TECNOLOGÍA", "CORPORATIVO", 3, 0],
  ["00018", "00015", "JEFE DE INFRAESTRUCTURA", 4, "TECNOLOGÍA", "CORPORATIVO", 1, 0],
  ["00019", "00018", "TÉCNICO DE SOPORTE", 6, "TECNOLOGÍA", "CORPORATIVO", 2, 0],

  ["00020", "00002", "GERENTE DE TRANSPORTE", 3, "TRANSPORTE", "TRANSPORTE", 1, 0],
  ["00021", "00020", "JEFE DE FLOTA", 4, "FLOTA", "TRANSPORTE", 1, 0],
  ["00022", "00021", "COORDINADOR DE RUTAS", 5, "FLOTA", "TRANSPORTE", 1, 0],
  ["00023", "00021", "SUPERVISOR DE CONDUCTORES", 5, "FLOTA", "TRANSPORTE", 1, 0],
  ["00024", "00023", "CONDUCTOR", 6, "FLOTA", "TRANSPORTE", 4, 1],
  ["00025", "00020", "JEFE DE MANTENIMIENTO", 4, "MANTENIMIENTO", "TRANSPORTE", 1, 0],
  ["00026", "00025", "MECÁNICO", 6, "MANTENIMIENTO", "TRANSPORTE", 2, 0],
  ["00027", "00020", "COORDINADOR DE SEGURIDAD VIAL", 5, "TRANSPORTE", "TRANSPORTE", 1, 0],

  ["00030", "00002", "GERENTE DE ALMACENAJE", 3, "ALMACENAJE", "ALMACENAJE", 1, 0],
  ["00031", "00030", "JEFE DE CENTRO DE DISTRIBUCIÓN NORTE", 4, "CENTRO NORTE", "ALMACENAJE", 1, 0],
  ["00032", "00031", "SUPERVISOR DE BODEGA", 5, "CENTRO NORTE", "ALMACENAJE", 2, 0],
  ["00033", "00032", "OPERADOR DE MONTACARGAS", 6, "CENTRO NORTE", "ALMACENAJE", 2, 0],
  ["00034", "00032", "AUXILIAR DE BODEGA", 6, "CENTRO NORTE", "ALMACENAJE", 2, 0],
  ["00035", "00030", "JEFE DE CENTRO DE DISTRIBUCIÓN SUR", 4, "CENTRO SUR", "ALMACENAJE", 1, 0],
  ["00036", "00035", "SUPERVISOR DE INVENTARIO", 5, "CENTRO SUR", "ALMACENAJE", 1, 0],
  ["00037", "00036", "AUXILIAR DE INVENTARIO", 6, "CENTRO SUR", "ALMACENAJE", 1, 1],
  ["00038", "00030", "JEFE DE CALIDAD", 4, "CALIDAD", "ALMACENAJE", 1, 0],

  ["00040", "00002", "GERENTE DE COMERCIO EXTERIOR", 3, "COMERCIO EXTERIOR", "ADUANAS", 1, 0],
  ["00041", "00040", "JEFE DE TRÁMITES ADUANEROS", 4, "TRÁMITES", "ADUANAS", 1, 0],
  ["00042", "00041", "AGENTE DE ADUANA", 5, "TRÁMITES", "ADUANAS", 2, 0],
  ["00043", "00040", "ANALISTA DE CUMPLIMIENTO", 5, "COMERCIO EXTERIOR", "ADUANAS", 1, 0],

  ["00050", "00001", "GERENTE COMERCIAL", 3, "COMERCIAL", "COMERCIAL", 1, 0],
  ["00051", "00050", "JEFE DE VENTAS CORPORATIVAS", 4, "VENTAS", "COMERCIAL", 1, 0],
  ["00052", "00051", "EJECUTIVO DE CUENTA", 5, "VENTAS", "COMERCIAL", 3, 0],
  ["00053", "00050", "JEFE DE COMUNICACIÓN Y MARCA", 4, "COMUNICACIÓN", "COMERCIAL", 1, 0],
  ["00054", "00053", "DISEÑADOR GRÁFICO", 6, "COMUNICACIÓN", "COMERCIAL", 1, 0],
  ["00055", "00050", "JEFE DE SERVICIO AL CLIENTE", 4, "SERVICIO AL CLIENTE", "COMERCIAL", 1, 0],
  ["00056", "00055", "AGENTE DE SERVICIO AL CLIENTE", 6, "SERVICIO AL CLIENTE", "COMERCIAL", 2, 0],
  ["00057", "00050", "ANALISTA DE PRECIOS", 5, "COMERCIAL", "COMERCIAL", 1, 0],
];

const NOMBRES = [
  "Lucía", "Mateo", "Valeria", "Sebastián", "Camila", "Diego", "Paula", "Martín",
  "Daniela", "Gabriel", "Sofía", "Nicolás", "Isabel", "Tomás", "Renata", "Emilio",
  "Carolina", "Joaquín", "Mariana", "Felipe", "Natalia", "Esteban", "Andrea", "Rafael",
  "Fernanda", "Ignacio", "Verónica", "Rodrigo", "Patricia", "Hugo", "Gabriela", "Iván",
  "Lorena", "Bruno", "Ximena", "Fabián", "Mónica", "Álvaro", "Elena", "Cristian",
  "Silvia", "Marco", "Adriana", "Pablo", "Julia", "Héctor", "Karla", "Simón",
  "Rocío", "Leonardo", "Inés", "Óscar", "Pilar", "Gonzalo", "Diana", "Ramiro",
  "Tatiana", "Ernesto", "Bianca", "Germán",
];

const APELLIDOS = [
  "Valdivieso", "Cordero", "Pazmiño", "Salvador", "Benítez", "Ordóñez", "Larrea", "Zambrano",
  "Villacís", "Encalada", "Montalvo", "Robalino", "Cevallos", "Espinel", "Tapia", "Arteaga",
  "Guerrero", "Maldonado", "Proaño", "Andrade", "Viteri", "Coronel", "Jaramillo", "Peralta",
  "Vásconez", "Lozada", "Merino", "Aguirre", "Sarmiento", "Bermeo", "Ochoa", "Navas",
];

const COLORES = ["#4E79A7", "#59A14F", "#E15759", "#B07AA1", "#F28E2B", "#76B7B2", "#9C755F", "#EDC948"];

function sinTildes(texto) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function avatarSvg(nombre, apellido, color) {
  const iniciales = `${nombre[0]}${apellido[0]}`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">` +
    `<rect width="120" height="120" fill="${color}"/>` +
    `<text x="60" y="60" text-anchor="middle" dominant-baseline="central" ` +
    `font-family="Helvetica, Arial, sans-serif" font-size="46" font-weight="600" fill="#fff">${iniciales}</text>` +
    `</svg>`
  );
}

const persona = [];
const cargo = [];
let siguienteEmpleado = 101;
let indicePersona = 0;

mkdirSync(join(RAIZ, "public/data"), { recursive: true });
rmSync(join(RAIZ, "public/fotos"), { recursive: true, force: true });
mkdirSync(join(RAIZ, "public/fotos"), { recursive: true });

for (const [pos, reporta, puesto, nivel, depto, linea, plazas, vacantes] of POSICIONES) {
  const comunes = {
    codigoPosicion: pos,
    codigoPosicionReporta: reporta,
    puesto,
    nivelJerarquico: String(nivel),
    nombreDepartamento: depto,
    nombreLineaNegocio: linea,
    nombreCentroCosto: `${linea} - ${depto}`,
  };

  const empleados = [];
  for (let i = 0; i < plazas - vacantes; i++) {
    const nombre = NOMBRES[indicePersona % NOMBRES.length];
    const apellido = APELLIDOS[(indicePersona * 7) % APELLIDOS.length];
    const color = COLORES[indicePersona % COLORES.length];
    indicePersona++;
    const codigoEmpleado = String(siguienteEmpleado++);
    const foto = `fotos/${codigoEmpleado}.svg`;
    writeFileSync(join(RAIZ, "public", foto), avatarSvg(nombre, apellido, color));

    const empleado = {
      ...comunes,
      codigoEmpleado,
      nombre,
      apellido,
      vacante: "0",
      emailCorporativo: `${sinTildes(nombre)}.${sinTildes(apellido)}@${DOMINIO}`,
      foto,
    };
    persona.push(empleado);
    empleados.push(empleado);
  }

  if (vacantes > 0 && empleados.length === 0) {
    persona.push({ ...comunes, vacante: "1" });
  }

  cargo.push({
    ...comunes,
    esVacante: empleados.length === 0 ? "1" : "0",
    totalPlazas: String(plazas),
    plazasVacantes: String(vacantes),
    Empleado: empleados,
  });
}

writeFileSync(join(RAIZ, "public/data/persona.json"), JSON.stringify({ Persona: persona }, null, 2) + "\n");
writeFileSync(join(RAIZ, "public/data/cargo.json"), JSON.stringify({ Cargo: cargo }, null, 2) + "\n");

const conNombre = persona.filter((p) => p.vacante === "0").length;
console.log(`${conNombre} personas, ${POSICIONES.length} posiciones, ${persona.length - conNombre} vacantes en Persona`);
