import { useEffect, useState } from "react";
import { PilotoDeviceSelector } from "./components/PilotoDeviceSelector";
import { PilotoHomePage } from "./PilotoHomePage";
import { PilotoTabletApp } from "./PilotoTabletApp";
import {
  consumeDeviceFromUrl,
  dropLegacyDevice,
  loadSessionDevice,
  storeSessionDevice,
  type PilotoDevice
} from "./piloto.device";

// Puerta de entrada (08/12/2026): "apenas abro Piloto me deja abrir Mostrador o
// Tablet". El Mostrador es la app de siempre (productos, clientes, frutas y
// verduras); la Tablet es la del fondo (productos, frutas y porcentajes). Cada
// una arranca solo lo suyo. Se elige en cada apertura (no se recuerda entre
// aperturas). Puede haber varios equipos del mismo tipo abiertos a la vez.
export function PilotoEntry() {
  const [device, setDevice] = useState<PilotoDevice | null>(() => {
    dropLegacyDevice();
    const fromUrl = consumeDeviceFromUrl();
    if (fromUrl) storeSessionDevice(fromUrl);
    return fromUrl ?? loadSessionDevice();
  });

  // Al entrar, el cursor tiene que quedar en el campo del escaner (09/12/2026,
  // pedido explicito: "pum, queda con el foco directo para escanear"). La pantalla
  // carga datos y puede soltar el foco justo al arrancar, asi que durante los
  // primeros ~4 s se lo devolvemos al escaner si quedo en la nada o en un boton
  // (nunca se lo sacamos a otro campo de texto ni a un modal).
  useEffect(() => {
    if (!device) return;
    let tries = 0;
    const id = window.setInterval(() => {
      tries += 1;
      const input = document.querySelector<HTMLInputElement>(".piloto-scanner-input");
      const active = document.activeElement;
      if (input && (!active || active === document.body || active.tagName === "BUTTON")) input.focus();
      if (tries >= 16) window.clearInterval(id);
    }, 250);
    return () => window.clearInterval(id);
  }, [device]);

  function select(next: PilotoDevice) {
    storeSessionDevice(next);
    setDevice(next);
  }

  function leave() {
    storeSessionDevice(null);
    setDevice(null);
  }

  if (device === "mostrador") return <PilotoHomePage onChangeDevice={leave} />;
  if (device === "tablet") return <PilotoTabletApp onChangeDevice={leave} />;
  return <PilotoDeviceSelector onSelect={select} />;
}
