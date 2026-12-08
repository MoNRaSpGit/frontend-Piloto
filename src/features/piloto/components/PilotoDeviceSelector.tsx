import { useState } from "react";
import type { PilotoDevice } from "../piloto.device";

type PilotoDeviceSelectorProps = {
  onSelect: (device: PilotoDevice) => void;
  // Aviso rojo (por ejemplo "ya hay un Mostrador abierto en otro equipo").
  notice?: string;
  isBusy?: boolean;
  // Equipo que el servidor dijo "ocupado": ofrece "Entrar igual" (con confirmacion).
  busyDevice?: PilotoDevice | null;
  onForce?: (device: PilotoDevice) => void;
};

export function PilotoDeviceSelector({ onSelect, notice = "", isBusy = false, busyDevice = null, onForce }: PilotoDeviceSelectorProps) {
  const [isConfirmingForce, setIsConfirmingForce] = useState(false);
  const label = busyDevice === "tablet" ? "Tablet" : "Mostrador";
  return (
    <main className="piloto-shell piloto-device">
      <h1 className="piloto-device__title">Piloto</h1>
      <p className="piloto-device__subtitle">¿Cómo vas a usar Piloto en este equipo?</p>
      {notice ? (
        <p className="piloto-device__notice" role="alert">
          {notice}
        </p>
      ) : null}
      {busyDevice && onForce ? (
        isConfirmingForce ? (
          <div className="piloto-device__force">
            <p>
              ¿Seguro? El otro {label} se va a cerrar y vas a entrar vos.
            </p>
            <button
              type="button"
              className="piloto-button piloto-button--primary"
              disabled={isBusy}
              onClick={() => {
                setIsConfirmingForce(false);
                onForce(busyDevice);
              }}
            >
              Sí, entrar igual
            </button>
            <button type="button" className="piloto-button" onClick={() => setIsConfirmingForce(false)}>
              No
            </button>
          </div>
        ) : (
          <button type="button" className="piloto-button piloto-device__force-open" onClick={() => setIsConfirmingForce(true)}>
            Entrar igual (cerrar el otro {label})
          </button>
        )
      ) : null}
      <div className="piloto-device__options">
        <button type="button" className="piloto-device__option" disabled={isBusy} onClick={() => onSelect("mostrador")}>
          <strong>Mostrador</strong>
          <span>Cobrar, clientes, frutas y verduras</span>
        </button>
        <button type="button" className="piloto-device__option piloto-device__option--tablet" disabled={isBusy} onClick={() => onSelect("tablet")}>
          <strong>Tablet</strong>
          <span>Escanear productos del fondo y calcular porcentajes</span>
        </button>
      </div>
      <p className="piloto-device__hint">{isBusy ? "Entrando…" : "Solo puede haber un Mostrador y una Tablet abiertos a la vez. Para cambiar, tocá 3 veces el nombre de arriba a la izquierda."}</p>
    </main>
  );
}
