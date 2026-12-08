import type { PilotoDevice } from "../piloto.device";

type PilotoDeviceSelectorProps = {
  onSelect: (device: PilotoDevice) => void;
};

export function PilotoDeviceSelector({ onSelect }: PilotoDeviceSelectorProps) {
  return (
    <main className="piloto-shell piloto-device">
      <h1 className="piloto-device__title">Piloto</h1>
      <p className="piloto-device__subtitle">¿Cómo vas a usar Piloto en este equipo?</p>
      <div className="piloto-device__options">
        <button type="button" className="piloto-device__option" onClick={() => onSelect("mostrador")}>
          <strong>Mostrador</strong>
          <span>Cobrar, clientes, frutas y verduras</span>
        </button>
        <button type="button" className="piloto-device__option piloto-device__option--tablet" onClick={() => onSelect("tablet")}>
          <strong>Tablet</strong>
          <span>Escanear productos del fondo y calcular porcentajes</span>
        </button>
      </div>
      <p className="piloto-device__hint">Se recuerda en este equipo. Para cambiarlo, tocá 3 veces "Piloto" arriba.</p>
    </main>
  );
}
