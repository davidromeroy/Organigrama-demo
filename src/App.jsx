import React, { useState, useEffect, useMemo } from "react";
import { fetchPersonaData } from "./data/api";
import { fetchCargoData } from "./data/apiCargo";
import { API_URL_PERSONA, API_URL_CARGO, esCupula } from "./config/empresa";
import { buildTree } from "./orgchart/buildTree";
import { buildFocusTree } from "./orgchart/focus";
import { anonimizarCargos } from "./orgchart/anonimizar";
import { filtrarDirectivos } from "./orgchart/soloDirectivos";
import OrgChartCanvas from "./components/OrgChartCanvas";
import FilterBar from "./components/FilterBar";
import DetailModal from "./components/DetailModal";
import "./App.css";

export default function App() {
  const [modo, setModo] = useState("Persona");
  const [allNodes, setAllNodes] = useState([]);
  const [allCargoNodes, setAllCargoNodes] = useState([]);
  const [cargoLoaded, setCargoLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lineaFiltro, setLineaFiltro] = useState("todos");
  // Las líneas de negocio arrancan visibles (colgando de Corporativo); se
  // ocultan/muestran al expandir/colapsar la cabeza de Corporativo.
  const [corporativoExpandido, setCorporativoExpandido] = useState(true);
  const [detailNode, setDetailNode] = useState(null);
  // Vista Cargo: oculta el nombre de la persona en cada tarjeta para poder
  // exportar el organigrama y compartirlo fuera de la empresa. No aplica a
  // Vista Persona (sin nombre, la tarjeta de una persona no dice nada).
  const [ocultarNombres, setOcultarNombres] = useState(false);
  // SOLO DIRECTIVOS es un filtro, no un modo de vista: se combina con Persona y
  // con Cargo. Vive junto a OCULTAR NOMBRES en el desplegable de opciones del
  // header, para no sumar un quinto control.
  const [soloDirectivos, setSoloDirectivos] = useState(false);
  const [focusNodeId, setFocusNodeId] = useState(null);
  // Foco sobre la cúpula (Presidente, Gerente General): sus líneas de negocio
  // (ver buildFocusTree) aparecen cuando el usuario expande su tarjeta —
  // Balkan ignora el collapsed:false de los datos, así que se dispara un
  // re-render con más data en vez de pelear con su expand/collapse. Set de
  // ids (no un solo boolean): dentro del foco del Presidente, el Gerente
  // General puede expandirse por separado sin perder lo ya abierto.
  const [expandedHeadIds, setExpandedHeadIds] = useState(() => new Set());

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError(null);
        const nodes = await fetchPersonaData(API_URL_PERSONA);
        if (!cancelled) setAllNodes(nodes);
      } catch (err) {
        console.error("Error cargando organigrama:", err);
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);


  // Vista Cargo se carga recién al entrar a ella (y solo una vez) — evita
  // pagar el fetch extra si el usuario nunca cambia de modo.
  useEffect(() => {
    if (modo !== "Cargo" || cargoLoaded) return;
    let cancelled = false;
    async function loadCargo() {
      try {
        setLoading(true);
        setError(null);
        const nodes = await fetchCargoData(API_URL_CARGO);
        if (!cancelled) {
          setAllCargoNodes(nodes);
          setCargoLoaded(true);
        }
      } catch (err) {
        console.error("Error cargando vista de Cargo:", err);
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadCargo();
    return () => {
      cancelled = true;
    };
  }, [modo, cargoLoaded]);

  // Al cambiar de modo, la línea de negocio filtrada puede no existir en el
  // otro dataset (ids/valores distintos) y el foco/detalle apuntan a nodos
  // del árbol anterior — se resetean.
  function cambiarModo(nuevoModo) {
    if (nuevoModo === modo) return;
    setModo(nuevoModo);
    setLineaFiltro("todos");
    setFocusNodeId(null);
    setDetailNode(null);
  }

  const sourceNodes = modo === "Cargo" ? allCargoNodes : allNodes;

  const tree = useMemo(() => {
    if (sourceNodes.length === 0) return null;
    return buildTree({ allNodes: sourceNodes, lineaFiltro, corporativoExpandido, mode: modo });
  }, [sourceNodes, lineaFiltro, corporativoExpandido, modo]);

  // Modo Foco opera sobre el árbol YA construido (tree.finalArray), no sobre
  // allNodes crudo — así conserva las cajas y cabezas de línea que solo
  // existen después de buildTree(). Si el usuario sale del foco, simplemente
  // se vuelve a mostrar `tree` (no hace falta guardar una "foto" aparte,
  // React ya lo tiene memoizado).
  const focusTree = useMemo(() => {
    if (!focusNodeId || !tree) return null;
    return buildFocusTree(tree.finalArray, focusNodeId, Array.from(expandedHeadIds));
  }, [focusNodeId, tree, expandedHeadIds]);

  // El foco sobre la cúpula arranca YA expandido: sus reportes directos y
  // sus líneas de negocio visibles sin el primer click. Sus líneas cuelgan
  // como cajas de grupo, no como childrenIds jerárquicos, así que el expand
  // genérico de _intentarExpandirFoco (OrgChartCanvas) no las revela solo —
  // se pre-siembra su id en expandedHeadIds para que focus.js las agregue.
  function cambiarFocusNodeId(nuevoId) {
    setFocusNodeId(nuevoId);
    const nodoFoco = nuevoId && tree ? tree.finalArray.find((n) => String(n.id) === String(nuevoId)) : null;
    const esFantasma = nodoFoco && (nodoFoco.tags || []).includes("fantasma");
    const esHeadCupula =
      Boolean(nodoFoco) && !esFantasma && !String(nodoFoco.id).startsWith("HEAD_") && esCupula(nodoFoco);
    setExpandedHeadIds(esHeadCupula ? new Set([nuevoId]) : new Set());
  }

  const arbolVisible = focusTree || tree;

  // Se aplica DESPUES del foco: buildFocusTree recorta sobre tree.finalArray,
  // asi que anonimizar antes obligaria a rehacerlo en cada cambio de foco.
  // Se poda ANTES de anonimizar: menos nodos que recorrer, y anonimizar solo
  // vacía un campo, no cambia la estructura.
  const arbolPodado = useMemo(() => {
    if (!arbolVisible || !soloDirectivos) return arbolVisible;
    return filtrarDirectivos(arbolVisible, modo === "Cargo");
  }, [arbolVisible, soloDirectivos, modo]);

  const displayTree = useMemo(() => {
    if (!arbolPodado || modo !== "Cargo" || !ocultarNombres) return arbolPodado;
    return anonimizarCargos(arbolPodado);
  }, [arbolPodado, modo, ocultarNombres]);

  if (loading) {
    return (
      <div id="chart-loader-overlay" className="visible">
        <div className="loader-spinner" />
        <div id="loader-text">Cargando Organigrama...</div>
      </div>
    );
  }

  if (error) {
    return <div id="error-message">Error: {error}</div>;
  }

  return (
    <div style={{ height: "100vh", width: "100vw", display: "flex", flexDirection: "column" }}>
      <FilterBar
        allNodes={sourceNodes}
        value={lineaFiltro}
        onChange={setLineaFiltro}
        disabled={Boolean(focusNodeId)}
        modo={modo}
        onModoChange={cambiarModo}
        soloDirectivos={soloDirectivos}
        onSoloDirectivosChange={setSoloDirectivos}
        ocultarNombres={ocultarNombres}
        onOcultarNombresChange={setOcultarNombres}
      />
      {focusNodeId && (
        <div className="focus-banner">
          🎯 Modo Foco Activo —{" "}
          <button onClick={() => cambiarFocusNodeId(null)} className="focus-banner-btn">
            Salir
          </button>
        </div>
      )}
      <div style={{ flex: 1, minHeight: 0 }}>
        {displayTree && (
          <OrgChartCanvas
            tree={displayTree}
            mode={modo}
            lineaFiltro={lineaFiltro.toUpperCase().trim()}
            corporativoExpandido={corporativoExpandido}
            cabezaCorpId={displayTree.cabezaCorpId}
            slinks={displayTree.slinks}
            onToggleCorporativo={setCorporativoExpandido}
            isFocusMode={Boolean(focusNodeId)}
            focusNodeId={focusNodeId}
            onFocusNode={cambiarFocusNodeId}
            onExpandFocusHead={(nodeId) =>
              setExpandedHeadIds((prev) => new Set(prev).add(nodeId))
            }
            onCollapseFocusHead={(nodeId) =>
              setExpandedHeadIds((prev) => {
                const next = new Set(prev);
                next.delete(nodeId);
                return next;
              })
            }
            ocultarNombres={modo === "Cargo" && ocultarNombres}
            onShowDetail={setDetailNode}
          />
        )}
      </div>
      <DetailModal node={detailNode} onClose={() => setDetailNode(null)} />
    </div>
  );
}
