// Equipo de este dispositivo: al abrir Piloto se elige "Mostrador" o "Tablet".
// La eleccion NO queda recordada entre aperturas; solo se conserva mientras la
// pestana siga viva (refrescar no te saca), por eso va en sessionStorage.
// Cambiarlo: 3 toques sobre el titulo "Piloto".
// (El candado de "un solo Mostrador y una sola Tablet a la vez" se saco el
// 09/12/2026: confundia en el local. Ver historial de git si se quiere volver.)
export type PilotoDevice = "mostrador" | "tablet";

const DEVICE_KEY = "piloto-device-session";
// Clave vieja (localStorage): la eleccion se recordaba para siempre. Se borra
// para que ningun equipo arranque "ya elegido".
const LEGACY_DEVICE_KEY = "piloto-device";

export function dropLegacyDevice() {
  try {
    window.localStorage.removeItem(LEGACY_DEVICE_KEY);
  } catch {
    // Sin storage: nada que limpiar.
  }
}

export function loadSessionDevice(): PilotoDevice | null {
  try {
    const value = window.sessionStorage.getItem(DEVICE_KEY);
    return value === "mostrador" || value === "tablet" ? value : null;
  } catch {
    return null;
  }
}

export function storeSessionDevice(device: PilotoDevice | null) {
  try {
    if (device) window.sessionStorage.setItem(DEVICE_KEY, device);
    else window.sessionStorage.removeItem(DEVICE_KEY);
  } catch {
    // Sin storage: se vuelve a elegir al refrescar.
  }
}

// Los links viejos de la tablet (?tablet) siguen andando: eligen el equipo
// y despues se limpian de la direccion para poder cambiarlo sin que vuelva.
export function consumeDeviceFromUrl(): PilotoDevice | null {
  const params = new URLSearchParams(window.location.search);
  const device: PilotoDevice | null = params.has("tablet") ? "tablet" : params.has("mostrador") ? "mostrador" : null;
  if (device) {
    params.delete("tablet");
    params.delete("mostrador");
    const search = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`);
  }
  return device;
}
