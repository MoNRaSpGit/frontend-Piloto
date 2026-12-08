import { useState } from "react";
import { PilotoDeviceSelector } from "./components/PilotoDeviceSelector";
import { PilotoHomePage } from "./PilotoHomePage";
import { PilotoTabletApp } from "./PilotoTabletApp";
import { consumeDeviceFromUrl, loadStoredDevice, storeDevice, type PilotoDevice } from "./piloto.device";

// Puerta de entrada (08/12/2026): "apenas abro Piloto me deja abrir Mostrador o
// Tablet". El Mostrador es la app de siempre (productos, clientes, frutas y
// verduras); la Tablet es la del fondo (productos y porcentajes). Cada una
// arranca solo lo suyo: la Tablet no carga el carrito ni las cajas del Mostrador.
export function PilotoEntry() {
  const [device, setDevice] = useState<PilotoDevice | null>(() => {
    const fromUrl = consumeDeviceFromUrl();
    if (fromUrl) {
      storeDevice(fromUrl);
      return fromUrl;
    }
    return loadStoredDevice();
  });

  function choose(next: PilotoDevice | null) {
    storeDevice(next);
    setDevice(next);
  }

  if (device === "mostrador") return <PilotoHomePage onChangeDevice={() => choose(null)} />;
  if (device === "tablet") return <PilotoTabletApp onChangeDevice={() => choose(null)} />;
  return <PilotoDeviceSelector onSelect={choose} />;
}
