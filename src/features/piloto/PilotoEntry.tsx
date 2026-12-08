import { useEffect, useRef, useState } from "react";
import { PilotoDeviceSelector } from "./components/PilotoDeviceSelector";
import { PilotoHomePage } from "./PilotoHomePage";
import { PilotoTabletApp } from "./PilotoTabletApp";
import {
  claimDevice,
  consumeDeviceFromUrl,
  dropLegacyDevice,
  HEARTBEAT_MS,
  loadSessionDevice,
  releaseDevice,
  storeSessionDevice,
  type PilotoDevice
} from "./piloto.device";

// Puerta de entrada (08/12/2026): "apenas abro Piloto me deja abrir Mostrador o
// Tablet". El Mostrador es la app de siempre (productos, clientes, frutas y
// verduras); la Tablet es la del fondo (productos, frutas y porcentajes). Cada
// una arranca solo lo suyo. Reglas: se elige en cada apertura (no se recuerda
// entre aperturas) y solo puede haber un Mostrador y una Tablet a la vez; si
// el lugar esta ocupado, el selector avisa y no deja entrar.
export function PilotoEntry() {
  const [device, setDevice] = useState<PilotoDevice | null>(() => {
    dropLegacyDevice();
    const fromUrl = consumeDeviceFromUrl();
    if (fromUrl) storeSessionDevice(fromUrl);
    return fromUrl ?? loadSessionDevice();
  });
  const [notice, setNotice] = useState("");
  const [isClaiming, setIsClaiming] = useState(false);
  const deviceRef = useRef(device);
  deviceRef.current = device;

  // Mientras se esta en un equipo: aviso cada 30 s ("sigo aca"); si otro lo
  // tomo (por ejemplo, el servidor se reinicio), vuelve al selector. Al cerrar
  // la app, suelta su lugar.
  useEffect(() => {
    if (!device) return;
    let cancelled = false;
    async function beat() {
      const result = await claimDevice(device as PilotoDevice);
      if (cancelled || result.ok) return;
      storeSessionDevice(null);
      setNotice(result.message);
      setDevice(null);
    }
    void beat();
    const id = window.setInterval(() => void beat(), HEARTBEAT_MS);
    function handlePageHide() {
      releaseDevice(device as PilotoDevice);
    }
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      cancelled = true;
      window.clearInterval(id);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [device]);

  async function select(next: PilotoDevice) {
    if (isClaiming) return;
    setIsClaiming(true);
    setNotice("");
    const result = await claimDevice(next);
    setIsClaiming(false);
    if (!result.ok) {
      setNotice(`${result.message} Si recién lo cerraron, probá de nuevo en un minuto.`);
      return;
    }
    storeSessionDevice(next);
    setDevice(next);
  }

  function leave() {
    if (deviceRef.current) releaseDevice(deviceRef.current);
    storeSessionDevice(null);
    setNotice("");
    setDevice(null);
  }

  if (device === "mostrador") return <PilotoHomePage onChangeDevice={leave} />;
  if (device === "tablet") return <PilotoTabletApp onChangeDevice={leave} />;
  return <PilotoDeviceSelector onSelect={(next) => void select(next)} notice={notice} isBusy={isClaiming} />;
}
