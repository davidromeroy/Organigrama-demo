import React, { useMemo, useState, useRef, useEffect } from "react";

export default function FilterBar({
  allNodes,
  value,
  onChange,
  disabled = false,
  modo,
  onModoChange,
  soloDirectivos = false,
  onSoloDirectivosChange,
  ocultarNombres = false,
  onOcultarNombresChange,
}) {
  const lineas = useMemo(() => {
    const valueSet = new Set();
    allNodes.forEach((node) => {
      if (node.lineaNegocio && node.lineaNegocio !== "N/A") valueSet.add(node.lineaNegocio);
    });
    return Array.from(valueSet).sort();
  }, [allNodes]);

  return (
    <header id="custom-filters" className="ui-ready">
      <div>
        <select
          id="linea-negocio-select"
          className="control-select"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        >
          {lineas.length > 1 && <option value="todos">TODAS LAS LÍNEAS</option>}
          {lineas.map((linea) => (
            <option key={linea} value={linea}>
              {linea}
            </option>
          ))}
        </select>

        <select
          id="modo-select"
          className="control-select"
          value={modo}
          onChange={(e) => onModoChange(e.target.value)}
          disabled={disabled}
        >
          <option value="Persona">VISTA POR PERSONA</option>
          <option value="Cargo">VISTA POR CARGO</option>
        </select>

        <PanelOpciones
          disabled={disabled}
          modo={modo}
          soloDirectivos={soloDirectivos}
          onSoloDirectivosChange={onSoloDirectivosChange}
          ocultarNombres={ocultarNombres}
          onOcultarNombresChange={onOcultarNombresChange}
        />

      </div>
    </header>
  );
}

// Los dos filtros que no son "vista" viven acá y no como controles sueltos: el
// header ya tiene cuatro y cada toggle nuevo lo volvía una barra de opciones.
// Así además se combinan libremente con Persona y con Cargo — que es lo que no
// permitía tenerlos como opciones del select de vista.
function PanelOpciones({
  disabled,
  modo,
  soloDirectivos,
  onSoloDirectivosChange,
  ocultarNombres,
  onOcultarNombresChange,
}) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!abierto) return undefined;
    const alClickAfuera = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setAbierto(false);
    };
    const alEscape = (e) => {
      if (e.key === "Escape") setAbierto(false);
    };
    document.addEventListener("mousedown", alClickAfuera);
    document.addEventListener("keydown", alEscape);
    return () => {
      document.removeEventListener("mousedown", alClickAfuera);
      document.removeEventListener("keydown", alEscape);
    };
  }, [abierto]);

  // OCULTAR NOMBRES solo aplica en Vista Cargo: en Persona el nombre ES el
  // campo principal de la tarjeta (field_0 del binding) y no hay variantes de
  // template sin él — ocultarlo la dejaría con solo el puesto, que es la Vista
  // Cargo. Se deja visible pero inhabilitado, para que se entienda que existe y
  // por qué no está disponible.
  const puedeOcultarNombres = modo === "Cargo";
  const activos = (soloDirectivos ? 1 : 0) + (ocultarNombres && puedeOcultarNombres ? 1 : 0);

  return (
    <div className="control-opciones" ref={ref}>
      <button
        type="button"
        className={`control-btn${activos > 0 ? " control-btn-activo" : ""}`}
        aria-expanded={abierto}
        aria-haspopup="true"
        disabled={disabled}
        onClick={() => setAbierto((v) => !v)}
      >
        <span>OPCIONES</span>
        {/* El contador evita que queden filtros activos sin que se vea */}
        {activos > 0 && <span className="control-badge">{activos}</span>}
        <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M8 10.75a.5.5 0 0 1-.354-.146l-3-3a.5.5 0 0 1 .708-.708L8 9.293l2.646-2.647a.5.5 0 0 1 .708.708l-3 3A.5.5 0 0 1 8 10.75z" />
        </svg>
      </button>

      {abierto && (
        <div className="control-opciones-panel" role="group" aria-label="Opciones de visualización">
          <label className="control-opcion">
            <input
              type="checkbox"
              checked={soloDirectivos}
              onChange={(e) => onSoloDirectivosChange && onSoloDirectivosChange(e.target.checked)}
            />
            <span>
              Solo directivos
              <small>Presidente, gerentes, auditor y asesor legal</small>
            </span>
          </label>

          <label className={`control-opcion${puedeOcultarNombres ? "" : " control-opcion-off"}`}>
            <input
              type="checkbox"
              checked={puedeOcultarNombres && ocultarNombres}
              disabled={!puedeOcultarNombres}
              onChange={(e) => onOcultarNombresChange && onOcultarNombresChange(e.target.checked)}
            />
            <span>
              Ocultar nombres
              <small>
                {puedeOcultarNombres
                  ? "Oculta los nombres de los empleados, para exportar y compartir fuera de la empresa"
                  : "Disponible solo en Vista por Cargo"}
              </small>
            </span>
          </label>
        </div>
      )}
    </div>
  );
}
