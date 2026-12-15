import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { getSalesSummary } from "../piloto.api";
import { formatAccountAmount } from "../piloto.account";
import type { PilotoSalesSummary, PilotoSaleMovement } from "../piloto.types";
import { printSaleTicketByQz } from "../services/piloto.qzPrint";

// "Panel de control" -- Modo Pro (24/09/2026, pedido explicito): "las
// ventas, o sea la suma de las ventas, y al lado la ganancia que seria
// un 30% de esa venta, y luego un sector que diga movimientos que es el
// que va a mostrar las ventas realizadas... venta #1, articulo, leche,
// pan, etc". Por ahora muestra el dia de hoy (sin selector de fecha
// todavia -- se puede agregar despues si hace falta).
function formatCurrency(amount: number) {
  return new Intl.NumberFormat("es-UY", {
    style: "currency",
    currency: "UYU",
    maximumFractionDigits: 0
  }).format(amount);
}

function formatTime(isoDate: string) {
  return new Date(isoDate).toLocaleTimeString("es-UY", {
    timeZone: "America/Montevideo",
    hour: "2-digit",
    minute: "2-digit"
  });
}

// Mostrar solo las primeras 5 y esconder el resto detras de un boton
// (24/09/2026, pedido explicito: "muy similar al panel de control de el
// Joker") -- mismo patron que JokerPanelScreen: una constante, un
// booleano showAll, slice, y un boton "Ver todos"/"Ver menos" al lado
// del titulo de la seccion, solo si hay algo escondido.
const MOVEMENTS_PREVIEW_COUNT = 5;

// hideAccountPayments (15/12/2026): el Panel de control del Mostrador no
// muestra cobros de cuentas (pedido explicito); el del Pro si.
export function PilotoDashboardScreen({ hideAccountPayments = false }: { hideAccountPayments?: boolean }) {
  const [summary, setSummary] = useState<PilotoSalesSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showAllMovements, setShowAllMovements] = useState(false);
  // Detalle de una venta (24/09/2026, pedido explicito): "hacerle click a
  // la venta que muestre en detalle los productos, uno arriba del otro,
  // con el precio". Cada venta se abre/cierra independiente de las
  // demas -- un Set en vez de "solo una a la vez".
  const [expandedSaleIds, setExpandedSaleIds] = useState<Set<number>>(new Set());
  // Reimprimir desde el panel (pedido explicito): "por si se me escapa
  // imprimir, poder ir a la venta que hice y reimprimir" -- reusa el
  // mismo camino que ya usa el cobro en Modo Pro (solo QZ, sin el
  // fallback RawBT/WebUSB de la version no-Pro).
  const [reprintingSaleId, setReprintingSaleId] = useState<number | null>(null);

  function handleReprint(event: React.MouseEvent, sale: PilotoSaleMovement) {
    event.stopPropagation();
    if (reprintingSaleId !== null) return;
    setReprintingSaleId(sale.id);
    printSaleTicketByQz({
      externalId: `piloto-${sale.id}-reimpresion-${Date.now()}`,
      chargedAtIso: sale.createdAt,
      paymentMethod: sale.paymentMethod,
      items: sale.items.map((item) => ({
        productId: 0,
        name: item.name,
        price: item.unitPrice,
        quantity: item.quantity,
        imageUrl: null
      })),
      total: sale.totalAmount
    })
      .then(() => toast.success(`Venta #${sale.displayNumber} reimpresa.`))
      .catch((error) => toast.error(error instanceof Error ? `No se pudo reimprimir: ${error.message}` : "No se pudo reimprimir el ticket."))
      .finally(() => setReprintingSaleId(null));
  }

  function toggleSaleDetail(saleId: number) {
    setExpandedSaleIds((current) => {
      const next = new Set(current);
      if (next.has(saleId)) {
        next.delete(saleId);
      } else {
        next.add(saleId);
      }
      return next;
    });
  }

  function loadSummary() {
    setIsLoading(true);
    setLoadError(null);
    return getSalesSummary()
      .then(setSummary)
      .catch((error) => {
        const message = error instanceof Error ? error.message : "No se pudo cargar el panel.";
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    void loadSummary();
  }, []);

  if (isLoading) {
    return <p className="piloto-scanner-status">Cargando panel...</p>;
  }

  if (loadError || !summary) {
    return (
      <section className="piloto-empty-state">
        <p>No se pudo cargar el panel: {loadError}</p>
        <button type="button" className="piloto-manual-btn" onClick={loadSummary}>
          Reintentar
        </button>
      </section>
    );
  }

  return (
    <div className="piloto-dashboard">
      <p className="piloto-dashboard-date">Hoy, {summary.date}</p>

      <div className="piloto-dashboard-stats">
        <div className="piloto-dashboard-stat">
          <span className="piloto-dashboard-stat__label">Ventas</span>
          <strong className="piloto-dashboard-stat__value">{formatCurrency(summary.totalAmount)}</strong>
          <span className="piloto-dashboard-stat__hint">{summary.salesCount} venta(s)</span>
        </div>
        <div className="piloto-dashboard-stat piloto-dashboard-stat--profit">
          <span className="piloto-dashboard-stat__label">Ganancia ({Math.round(summary.profitMarginRatio * 100)}%)</span>
          <strong className="piloto-dashboard-stat__value">{formatCurrency(summary.profitAmount)}</strong>
          <span className="piloto-dashboard-stat__hint">Estimada sobre las ventas</span>
        </div>
        {hideAccountPayments ? null : (
          <div className="piloto-dashboard-stat">
            <span className="piloto-dashboard-stat__label">Cobros de cuentas</span>
            <strong className="piloto-dashboard-stat__value">{formatAccountAmount(summary.accountPaymentsAmount ?? 0)}</strong>
            <span className="piloto-dashboard-stat__hint">Aparte: el fiado ya cuenta en Ventas</span>
          </div>
        )}
      </div>

      {!hideAccountPayments && summary.accountPayments?.length ? (
        <>
          <div className="piloto-dashboard-section-header">
            <h2 className="piloto-dashboard-section-title">Cobros de hoy</h2>
          </div>
          <ul className="piloto-dashboard-movements">
            {summary.accountPayments.map((payment) => (
              <li key={payment.id} className="piloto-dashboard-movement">
                <div className="piloto-dashboard-movement__header">
                  <span className="piloto-dashboard-movement__time">{formatTime(payment.createdAt)}</span>
                  <span>{payment.clientName}</span>
                  <strong className="piloto-dashboard-movement__total">{formatAccountAmount(payment.amount)}</strong>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {(() => {
        // La numeracion "Venta #1, #2..." va en orden cronologico (la
        // que ya trae summary.sales), pero para MOSTRAR se invierte --
        // la mas reciente primero, igual que en Joker -- asi el recorte
        // de 5 muestra lo que acaba de pasar, no lo mas viejo del dia.
        const recentFirst = [...summary.sales].reverse();
        const hasHiddenMovements = recentFirst.length > MOVEMENTS_PREVIEW_COUNT;
        const visibleSales = showAllMovements ? recentFirst : recentFirst.slice(0, MOVEMENTS_PREVIEW_COUNT);

        return (
          <>
            <div className="piloto-dashboard-section-header">
              <h2 className="piloto-dashboard-section-title">Movimientos</h2>
              {hasHiddenMovements ? (
                <button type="button" className="piloto-dashboard-toggle-btn" onClick={() => setShowAllMovements((current) => !current)}>
                  {showAllMovements ? "Ver menos" : "Ver todos"}
                </button>
              ) : null}
            </div>

            {visibleSales.length ? (
              <ul className="piloto-dashboard-movements">
                {visibleSales.map((sale) => {
                  const isExpanded = expandedSaleIds.has(sale.id);
                  return (
                    <li
                      key={sale.id}
                      className={isExpanded ? "piloto-dashboard-movement is-expanded" : "piloto-dashboard-movement"}
                      role="button"
                      tabIndex={0}
                      aria-expanded={isExpanded}
                      onClick={() => toggleSaleDetail(sale.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          toggleSaleDetail(sale.id);
                        }
                      }}
                    >
                      <div className="piloto-dashboard-movement__header">
                        <span className={isExpanded ? "piloto-dashboard-movement__chevron is-open" : "piloto-dashboard-movement__chevron"}>
                          ›
                        </span>
                        <span className="piloto-dashboard-movement__badge">#{sale.displayNumber}</span>
                        <span className="piloto-dashboard-movement__time">{formatTime(sale.createdAt)}</span>
                        <strong className="piloto-dashboard-movement__total">{formatCurrency(sale.totalAmount)}</strong>
                      </div>

                      {isExpanded ? (
                        <div className="piloto-dashboard-receipt">
                          <ul className="piloto-dashboard-movement__detail">
                            {sale.items.map((item, index) => (
                              <li key={index}>
                                <span className="piloto-dashboard-movement__item-name">
                                  {item.quantity > 1 ? <span className="piloto-dashboard-movement__qty">{item.quantity}×</span> : null}
                                  {item.name}
                                </span>
                                <span className="piloto-dashboard-movement__item-price">{formatCurrency(item.lineTotal)}</span>
                              </li>
                            ))}
                          </ul>
                          <div className="piloto-dashboard-receipt__total">
                            <span>Total</span>
                            <strong>{formatCurrency(sale.totalAmount)}</strong>
                          </div>
                          <button
                            type="button"
                            className="piloto-dashboard-reprint-btn"
                            disabled={reprintingSaleId === sale.id}
                            onClick={(event) => handleReprint(event, sale)}
                          >
                            {reprintingSaleId === sale.id ? "Imprimiendo..." : "Reimprimir"}
                          </button>
                        </div>
                      ) : (
                        <p className="piloto-dashboard-movement__items">
                          {sale.items.map((item) => (item.quantity > 1 ? `${item.quantity}x ${item.name}` : item.name)).join(", ")}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <section className="piloto-empty-state">
                <p>Todavia no hay ventas hoy.</p>
              </section>
            )}
          </>
        );
      })()}
    </div>
  );
}
