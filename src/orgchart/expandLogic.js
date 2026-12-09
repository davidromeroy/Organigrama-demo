// Expande los nodos fantasma (relleno de layout) tras la carga inicial. El
// "1 nivel expandido" de la cabeza de línea ya se resuelve a nivel de datos en
// buildTree() (nodosAExpandir), antes de chart.load() — acá solo se revelan
// los fantasmas y sus hijos, y se ajusta la vista.
export function expandirFantasmas(chart, onListo) {
  const fantasmas = chart.config.nodes.filter((n) => n.tags && n.tags.includes("fantasma")).map((n) => n.id);

  // Pedido: en la primera carga en frío del navegador (fetch + parse +
  // primer layout, más lento que una carga posterior con todo ya tibio) un
  // margen de 200ms podía no alcanzar para que Balkan terminara de asentar
  // el layout antes de este fit() — el árbol quedaba sin ajustar del todo
  // hasta cambiar de filtro y volver. Se probó reemplazar este margen fijo
  // por un debounce sobre el evento "redraw" (mismo patrón que sí funcionó
  // para el recentrado por eje y el centrado de Modo Foco) pero acá dio
  // PEOR resultado (quedaba más zoomeado/cortado, no menos) — revertido.
  // Mientras no se entienda esa diferencia, se sube el margen fijo en vez
  // de tocar la estructura del flujo.
  if (fantasmas.length === 0) {
    setTimeout(() => {
      chart.fit();
      if (onListo) onListo();
    }, 500);
    return;
  }

  chart.expand(null, fantasmas, () => {
    fantasmas.forEach((ghostId) => {
      const ghostNode = chart.getNode(ghostId);
      if (ghostNode?.childrenIds?.length > 0) {
        chart.expand(ghostId, ghostNode.childrenIds);
      }
    });
    setTimeout(() => {
      chart.fit();
      if (onListo) onListo();
    }, 500);
  });
}

// chart.getNode() lanza excepción (no devuelve null) si Balkan aún no
// terminó de inicializar su registro interno — más frecuente en pestañas en
// segundo plano, donde el navegador ralentiza los timers. Reintenta con
// backoff en vez de dejar el chart a medio dibujar.
export function postCargaConReintento(
  chart,
  { cabezaCorpId, corporativoExpandido },
  intentosRestantes = 6,
  onListo,
) {
  try {
    const cabeza = corporativoExpandido && cabezaCorpId ? chart.getNode(cabezaCorpId) : null;
    if (cabeza && cabeza.childrenIds && cabeza.childrenIds.length > 0) {
      chart.expandCollapse(cabezaCorpId, cabeza.childrenIds, [], function () {
        expandirFantasmas(chart, onListo);
      });
    } else {
      expandirFantasmas(chart, onListo);
    }
  } catch (e) {
    if (intentosRestantes > 0) {
      setTimeout(
        () =>
          postCargaConReintento(
            chart,
            { cabezaCorpId, corporativoExpandido },
            intentosRestantes - 1,
            onListo,
          ),
        75,
      );
    } else {
      try {
        expandirFantasmas(chart, onListo);
      } catch (e2) {
        console.error("expandirFantasmas también falló:", e2);
        if (onListo) onListo();
      }
    }
  }
}
