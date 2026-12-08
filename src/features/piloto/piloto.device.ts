// Equipo de este dispositivo (08/12/2026, pedido explicito): al abrir Piloto se
// elige "Mostrador" o "Tablet" y queda recordado en ese equipo (no hay que
// elegir en cada refresco). Cambiarlo: 3 toques sobre el titulo "Piloto".
export type PilotoDevice = "mostrador" | "tablet";

const DEVICE_STORAGE_KEY = "piloto-device";

export function loadStoredDevice(): PilotoDevice | null {
  try {
    const value = window.localStorage.getItem(DEVICE_STORAGE_KEY);
    return value === "mostrador" || value === "tablet" ? value : null;
  } catch {
    return null;
  }
}

export function storeDevice(device: PilotoDevice | null) {
  try {
    if (device) window.localStorage.setItem(DEVICE_STORAGE_KEY, device);
    else window.localStorage.removeItem(DEVICE_STORAGE_KEY);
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
