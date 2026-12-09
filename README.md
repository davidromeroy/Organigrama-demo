<h1>🏢 Organigrama interactivo — demo</h1>

<blockquote>
  <p>Organigrama de empresa en <strong>React</strong> sobre <strong>Balkan OrgChart JS</strong>, con vista por persona y por cargo, cajas por línea de negocio, modo foco, buscador y exportación. Los datos son de una empresa <strong>ficticia</strong> (Altamar Logística S.A., 120 personas en 6 niveles) y se sirven desde JSON locales: no hay backend ni base de datos.</p>
</blockquote>

<p>
  <img src="https://img.shields.io/badge/Datos-ficticios-2F6F8F" alt="Datos ficticios">
  <img src="https://img.shields.io/badge/Stack-React%2019%20%2B%20CRA-4D8BB0" alt="Stack">
  <img src="https://img.shields.io/badge/Balkan%20OrgChart%20JS-8.21.25%20(evaluaci%C3%B3n)-7B6CB5" alt="Balkan">
  <img src="https://img.shields.io/badge/Backend-ninguno-3AA7A0" alt="Sin backend">
  <img src="https://img.shields.io/badge/Personas-120-C8648A" alt="120 personas">
</p>

<hr>

<h2>📸 Galería</h2>
<p>Capturas de la demo a 1440×900.</p>
<table>
  <tr>
    <td width="50%">
      <img src="docs/img/01-vista-general.png" alt="Vista general por persona">
      <p><strong>Vista general (persona)</strong> — la caja Corporativo con el Presidente y su staff, y debajo una caja por línea de negocio (Transporte, Almacenaje, Aduanas, Comercial) con su cabeza. El globo de cada caja dice cuántas personas tiene.</p>
    </td>
    <td width="50%">
      <img src="docs/img/02-filtro-linea.png" alt="Filtro por línea Almacenaje">
      <p><strong>Filtro por línea</strong> — al elegir una línea, Corporativo se reduce a quien la dirige y la caja de la línea se abre un nivel.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/img/03-posicion-compartida.png" alt="Posición compartida por dos supervisores">
      <p><strong>Posición compartida</strong> — dos supervisores en la misma posición, con gente a cargo, se muestran en una sola tarjeta. Quien les reporta cuelga de esa tarjeta, no de uno de los dos al azar.</p>
    </td>
    <td width="50%">
      <img src="docs/img/04-vista-cargo.png" alt="Vista por cargo">
      <p><strong>Vista por cargo</strong> — cada tarjeta es una posición: el cargo arriba, quien lo ocupa debajo y el área en cursiva.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/img/05-cargo-varias-personas.png" alt="Cargo con varias personas asignadas">
      <p><strong>Cargo con varias personas</strong> — muestra cuántas plazas están ocupadas («7 de 8») y la lista de personas. Un clic en cualquiera abre su ficha.</p>
    </td>
    <td width="50%">
      <img src="docs/img/06-modo-foco.png" alt="Modo foco sobre el Gerente General">
      <p><strong>Modo foco</strong> — recorta el árbol a la cadena de mando de una persona. Sobre la gerencia general muestra también las líneas que dirige.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/img/07-ficha-detalle.png" alt="Ficha de detalle de una persona">
      <p><strong>Ficha de detalle</strong> — foto, correo, línea de negocio, centro de costo y departamento.</p>
    </td>
    <td width="50%">
      <img src="docs/img/08-buscador.png" alt="Buscador por nombre o cargo">
      <p><strong>Buscador</strong> — detrás de la lupa; busca por nombre o por cargo, centra la vista en el resultado elegido y lo resalta.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/img/09-solo-directivos.png" alt="Opción Solo directivos">
      <p><strong>Solo directivos</strong> — poda el árbol a presidencia, gerencias, auditoría interna y asesoría legal. Se combina con cualquier vista y filtro.</p>
    </td>
    <td width="50%"></td>
  </tr>
</table>

<h2>✨ Novedades (9 dic 2026)</h2>
<ul>
  <li><strong>120 personas en 72 posiciones</strong>: la empresa ficticia pasó de 60 a 120 personas, con los mismos 6 niveles. La jerarquía y las cajas se arman solas desde los datos.</li>
  <li><strong>Avatares ilustrados</strong>: cada persona tiene un avatar del estilo Notionists de DiceBear, generado a partir de su nombre y guardado en el repo. La demo no llama a ningún servicio externo de fotos.</li>
  <li><strong>Paleta azul petróleo</strong>: un color por línea de negocio (Corporativo azul, Transporte verde agua, Almacenaje violeta, Aduanas oliva, Comercial rosa). Los mismos colores salen en el SVG exportado.</li>
  <li><strong>Líneas de reporte dibujadas, desactivadas</strong>: las líneas de color que unen a quien dirige cada línea de negocio con su caja están apagadas. Para volver a verlas, se quita el comentario del handler <code>render</code> en <code>src/components/OrgChartCanvas.jsx</code>; el cálculo sigue en <code>buildTree.js</code> y <code>focus.js</code>.</li>
  <li><strong>«Solo directivos» más preciso</strong>: ya no cuenta como directivo a un analista de auditoría.</li>
</ul>

<h2>✅ Qué hace</h2>
<ul>
  <li><strong>Vista por persona y vista por cargo</strong>. En cargo, cada tarjeta es una posición con 0, 1 o varias personas y sus plazas vacantes.</li>
  <li><strong>Cajas por línea de negocio</strong> con el conteo de personas, y la caja Corporativo arriba.</li>
  <li><strong>Filtro por línea de negocio</strong>, <strong>buscador</strong> por nombre o cargo y <strong>modo foco</strong>.</li>
  <li><strong>Ficha de detalle</strong> al hacer clic en una tarjeta.</li>
  <li><strong>Opciones</strong>: «Solo directivos» y «Ocultar nombres» (en cargo, para compartir el organigrama sin datos personales: el nombre se quita del archivo, no solo se esconde).</li>
  <li><strong>Minimizar cajas</strong>: un clic en una caja de línea la reduce a unas fotos de su gente y el globo con el conteo; otro clic la vuelve a abrir.</li>
  <li><strong>Exportar</strong> a SVG (armado en el navegador, sin <code>foreignObject</code> y con las fotos incrustadas, pensado para abrirse en Illustrator), PDF y PNG.</li>
  <li><strong>Navegación</strong>: zoom, ajustar a la pantalla, expandir y colapsar todo, y flechas de desplazamiento cuando el árbol no cabe.</li>
</ul>

<h2>⚙️ Cómo funciona</h2>

```mermaid
flowchart LR
  GEN["scripts/generar-datos.mjs"] --> PJ["public/data/persona.json"]
  GEN --> CJ["public/data/cargo.json"]
  GEN --> FOT["public/fotos/*.svg"]
  PJ --> API["data/api.js"]
  CJ --> APIC["data/apiCargo.js"]
  CFG["config/empresa.js"] --> BT["orgchart/buildTree.js"]
  API --> BT
  APIC --> BT
  BT --> FO["orgchart/focus.js"]
  BT --> CAN["components/OrgChartCanvas.jsx"]
  FO --> CAN
```

<ul>
  <li><code>config/empresa.js</code> dice qué posición encabeza cada línea de negocio y quién la dirige.</li>
  <li><code>buildTree.js</code> arma el árbol que dibuja Balkan: la caja Corporativo, una caja por línea, los conteos y la plantilla de cada tarjeta. Es una función pura, sin DOM.</li>
  <li><code>focus.js</code> arma el árbol del modo foco a partir del árbol ya construido.</li>
  <li><code>OrgChartCanvas.jsx</code> envuelve a Balkan (fuera del ciclo de render de React) y maneja el buscador, el foco, las flechas y el export.</li>
</ul>

<h2>🚀 Correr en local</h2>

```bash
npm install
npm start          # http://localhost:3000
```

<p><code>npm run build</code> genera la versión estática en <code>build/</code>.</p>

<h2>🗂️ Datos</h2>
<p><code>scripts/generar-datos.mjs</code> genera <code>public/data/persona.json</code>, <code>public/data/cargo.json</code> y un avatar por persona en <code>public/fotos/</code>. Para cambiar la empresa, se edita la lista <code>POSICIONES</code> del script y se corre:</p>

```bash
npm run datos
```

<h2>📄 Licencia de Balkan y créditos</h2>
<ul>
  <li>Usa el paquete público <code>@balkangraph/orgchart.js</code>, la <strong>versión de evaluación</strong> de Balkan. Esa versión calcula la posición de las tarjetas en los servidores de Balkan: les manda solo ids, jerarquía y tamaños (no nombres ni cargos) y guarda la respuesta en el <code>localStorage</code> del navegador. Por eso necesita internet, la primera carga en un navegador nuevo es más lenta y tiene límites de uso: con 200 nodos, o tras muchas cargas seguidas, muestra «The trial has expired or 200 nodes limit was reached!». La demo usa 126 nodos con todo expandido. Para uso comercial hace falta una licencia de Balkan. Exportar a PDF y PNG pasa por el servidor de exportación de Balkan; el SVG se arma en el navegador.</li>
  <li>Avatares: estilo <a href="https://www.dicebear.com/styles/notionists/">Notionists</a> de Zoish, licencia CC0 1.0, generados con <a href="https://www.dicebear.com/">DiceBear</a> (MIT).</li>
  <li>Nombres, cargos y empresa: inventados para esta demo.</li>
</ul>
