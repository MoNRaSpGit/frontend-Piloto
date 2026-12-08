import type { PilotoDevice } from "../piloto.device";

type PilotoDeviceSelectorProps = {
  onSelect: (device: PilotoDevice) => void;
  // Aviso rojo (por ejemplo "ya hay un Mostrador abierto en otro equipo").
  notice?: string;
  isBusy?: boolean;
};

export function PilotoDeviceSelector({ onSelect, notice = "", isBusy = false }: PilotoDeviceSelectorProps) {
  return (
    <main className="piloto-shell piloto-device">
      <h1 className="piloto-device__title">Piloto</h1>
      <p className="piloto-device__subtitle">¿Cómo vas a usar Piloto en este equipo?</p>
      {notice ? (
        <p className="piloto-device__notice" role="alert">
          {notice}
        </p>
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
      <p className="piloto-device__hint">{isBusy ? "Entrando…" : "Solo puede haber un Mostrador y una Tablet abiertos a la vez. Para cambiar, tocá 3 veces \"Piloto\" arriba."}</p>
    </main>
  );
}
