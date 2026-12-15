import { useCallback, useRef, useState } from "react";
import { PilotoDeviceModal } from "./components/PilotoDeviceModal";
import { PilotoListaPreciosScreen } from "./screens/PilotoListaPreciosScreen";
import { PilotoPorcentajesScreen } from "./screens/PilotoPorcentajesScreen";
import { PilotoTabletScreen } from "./screens/PilotoTabletScreen";

type TabletTab = "productos" | "frutas" | "porcentajes";

const UNLOCK_CLICKS = 3;
const UNLOCK_WINDOW_MS = 1500;

// La app de la tablet del fondo (08/12/2026): dos pestanas, Productos (el
// escaner de siempre, que manda lo escaneado al mostrador) y Porcentajes (una
// calculadora: valor + porcentaje editable = resultado).
export function PilotoTabletApp({ onChangeDevice }: { onChangeDevice: () => void }) {
  const [tab, setTab] = useState<TabletTab>("productos");
  const [isDeviceModalOpen, setIsDeviceModalOpen] = useState(false);
  const addNamedRef = useRef<((price: number, name: string) => Promise<void>) | null>(null);
  // Frutas y verduras ya no suma al pedido (10/12/2026: es solo lista de
  // precios), asi que el resumen del carrito no se usa en la tablet.
  const handleSummary = useCallback(() => undefined, []);
  const clicksRef = useRef(0);
  const timeoutRef = useRef<number | null>(null);

  // 3 toques sobre el titulo ("Tablet"): cambiar de equipo (oculto, para no tocarlo sin querer).
  function handleTitleClick() {
    if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    clicksRef.current += 1;
    if (clicksRef.current >= UNLOCK_CLICKS) {
      clicksRef.current = 0;
      setIsDeviceModalOpen(true);
      return;
    }
    timeoutRef.current = window.setTimeout(() => {
      clicksRef.current = 0;
    }, UNLOCK_WINDOW_MS);
  }

  return (
    <main className="piloto-shell">
      <header className="piloto-header piloto-header--with-nav">
        <button type="button" className="piloto-kicker piloto-kicker--button" onClick={handleTitleClick}>
          Tablet
        </button>
        <nav className="piloto-header-nav" role="tablist" aria-label="Secciones">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "productos"}
            className={tab === "productos" ? "piloto-header-nav-tab is-active" : "piloto-header-nav-tab"}
            onClick={() => setTab("productos")}
          >
            Productos
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "frutas"}
            className={tab === "frutas" ? "piloto-header-nav-tab is-active" : "piloto-header-nav-tab"}
            onClick={() => setTab("frutas")}
          >
            Frutas y verduras
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "porcentajes"}
            className={tab === "porcentajes" ? "piloto-header-nav-tab is-active" : "piloto-header-nav-tab"}
            onClick={() => setTab("porcentajes")}
          >
            Porcentajes
          </button>
          {/* Salir (15/12/2026): vuelve a elegir Mostrador o Tablet. */}
          <button type="button" className="piloto-header-nav-tab piloto-exit-btn" onClick={onChangeDevice} title="Salir" aria-label="Salir">
            ✕ Salir
          </button>
        </nav>
      </header>

      {/* La lista del fondo queda siempre montada (oculta fuera de Productos) para
          que Frutas y verduras le sume lineas sin perder nada. */}
      <div hidden={tab !== "productos"}>
        <PilotoTabletScreen addNamedRef={addNamedRef} onSummaryChange={handleSummary} isActive={tab === "productos"} />
      </div>
      {tab === "frutas" ? <PilotoListaPreciosScreen /> : null}
      {tab === "porcentajes" ? <PilotoPorcentajesScreen /> : null}

      {isDeviceModalOpen ? (
        <PilotoDeviceModal current="tablet" onChange={onChangeDevice} onClose={() => setIsDeviceModalOpen(false)} />
      ) : null}
    </main>
  );
}
