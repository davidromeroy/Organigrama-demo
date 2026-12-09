# Organigrama interactivo — demo

Organigrama de empresa en React sobre [Balkan OrgChart JS](https://balkan.app/OrgChartJS).
Los datos son de una empresa **ficticia** (Altamar Logística S.A., 120 personas en
6 niveles) y se sirven desde JSON locales: no hay backend ni base de datos.

## Qué hace

- **Cajas por línea de negocio**: Corporativo arriba (Presidente y su staff) y una
  caja por línea (Transporte, Almacenaje, Aduanas, Comercial) con su cabeza y su
  gente. Las líneas de reporte salen de quien dirige cada línea.
- **Vista por persona y vista por cargo**: en Cargo cada tarjeta es una posición,
  con 0, 1 o varias personas asignadas y plazas vacantes.
- **Posiciones compartidas**: dos personas en la misma posición con gente a cargo
  se muestran en una sola tarjeta.
- **Filtro por línea de negocio**, **buscador** por nombre o cargo y **modo foco**
  (ascendencia y descendencia de una persona).
- **Ficha de detalle** al hacer clic en una tarjeta.
- **Opciones**: «Solo directivos» y «Ocultar nombres» (en Cargo, para compartir el
  organigrama sin datos personales).
- **Exportar** a SVG (armado en el navegador, con las fotos incrustadas), PDF y PNG.

## Correr en local

```bash
npm install
npm start          # http://localhost:3000
```

`npm run build` genera la versión estática en `build/`.

## Datos

`scripts/generar-datos.mjs` genera `public/data/persona.json`,
`public/data/cargo.json` y un avatar por persona en `public/fotos/`, dibujado con
[DiceBear](https://www.dicebear.com/) al correr el script (la demo no llama a ningún
servicio externo).
Para cambiar la empresa, edita la lista `POSICIONES` del script y corre:

```bash
npm run datos
```

La estructura de cajas (qué posición encabeza cada línea y quién la dirige) está
en `src/config/empresa.js`.

## Licencia de Balkan

Usa el paquete público `@balkangraph/orgchart.js`, que es la **versión de
evaluación** de Balkan: puede mostrar avisos de evaluación, necesita conexión a
internet y tiene un límite de nodos. Para uso comercial hace falta una licencia
de Balkan. Exportar a PDF y PNG pasa por el servidor de exportación de Balkan; el
SVG se arma en el navegador.

## Créditos

- Avatares: estilo [Notionists](https://www.dicebear.com/styles/notionists/) de Zoish,
  licencia CC0 1.0, generados con [DiceBear](https://www.dicebear.com/) (MIT).
- Nombres, cargos y empresa: inventados para esta demo.
