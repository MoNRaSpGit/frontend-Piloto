import { useEscapeToCancel } from "../hooks/useEscapeToCancel";
import type { PilotoDevice } from "../piloto.device";

type PilotoDeviceModalProps = {
  current: PilotoDevice;
  onChange: () => void;
  onClose: () => void;
};

// Cambiar de equipo (Mostrador <-> Tablet). Es oculto: se abre con 3 toques
// sobre "Piloto". Al confirmar vuelve a la pantalla de elegir.
export function PilotoDeviceModal({ current, onChange, onClose }: PilotoDeviceModalProps) {
  useEscapeToCancel(true, onClose);

  return (
    <div className="piloto-modal-overlay" role="dialog" aria-modal="true" aria-label="Cambiar de equipo">
      <div className="piloto-modal-card">
        <div className="piloto-modal-card__header">
          <h2>Cambiar de equipo</h2>
          <button type="button" className="piloto-modal-close" onClick={onClose}>
            Cerrar
          </button>
        </div>
        <p>
          Este equipo está en modo <strong>{current === "tablet" ? "Tablet" : "Mostrador"}</strong>. ¿Querés elegir de nuevo?
        </p>
        <div className="piloto-modal-card__actions">
          <button type="button" className="piloto-button piloto-button--danger" onClick={onClose}>
            No, quedarme
          </button>
          <button type="button" className="piloto-button piloto-button--primary" onClick={onChange}>
            Elegir de nuevo
          </button>
        </div>
      </div>
    </div>
  );
}
