import { API_BASE_URL } from "../../shared/config/api";

// Equipo de este dispositivo (08/12/2026, pedido explicito): al abrir Piloto se
// elige "Mostrador" o "Tablet", y hay UN solo Mostrador y UNA sola Tablet a la
// vez (el servidor guarda quien tiene cada lugar, ver PilotoDeviceService en el
// backend). La eleccion NO queda recordada entre aperturas: al cerrar la app y
// volver a abrirla hay que elegir de nuevo. Solo se conserva mientras la
// pestana siga viva (refrescar no te saca), por eso va en sessionStorage.
// Cambiarlo: 3 toques sobre el titulo "Piloto".
export type PilotoDevice = "mostrador" | "tablet";

const DEVICE_KEY = "piloto-device-session";
const CLIENT_ID_KEY = "piloto-client-id";
// Clave vieja (localStorage): la eleccion se recordaba para siempre. Se borra
// para que ningun equipo arranque "ya elegido".
const LEGACY_DEVICE_KEY = "piloto-device";

export const HEARTBEAT_MS = 30_000;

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

// Identifica a ESTA pestana ante el servidor (refrescar la pagina no se
// bloquea a si misma).
function getClientId() {
  try {
    const existing = window.sessionStorage.getItem(CLIENT_ID_KEY);
    if (existing) return existing;
    const created = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    window.sessionStorage.setItem(CLIENT_ID_KEY, created);
    return created;
  } catch {
    return `anon-${Math.random().toString(36).slice(2, 12)}`;
  }
}

export type ClaimResult = { ok: true } | { ok: false; message: string; retryInSeconds: number };

// Pide (o renueva) el lugar. Solo un "ocupado" explicito del servidor lo
// niega: si no hay conexion o el servidor esta lento, se deja trabajar (el
// local no puede quedarse sin vender por un problema de señal).
// force = "entrar igual": le saca el lugar al otro equipo (el usuario lo confirma antes).
export async function claimDevice(device: PilotoDevice, force = false): Promise<ClaimResult> {
  try {
    const response = await fetch(`${API_BASE_URL}/piloto/device/claim`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ device, clientId: getClientId(), ...(force ? { force: true } : {}) })
    });
    if (response.status === 409) {
      const body = (await response.json().catch(() => ({}))) as { message?: string; retryInSeconds?: number };
      return {
        ok: false,
        message: body.message || `Ya hay un ${device === "tablet" ? "Tablet" : "Mostrador"} abierto en otro equipo.`,
        retryInSeconds: typeof body.retryInSeconds === "number" ? body.retryInSeconds : 60
      };
    }
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

// Al cerrar la app (o cambiar de equipo) se suelta el lugar de inmediato;
// "keepalive" deja que el aviso salga aunque la pagina se este cerrando.
export function releaseDevice(device: PilotoDevice) {
  try {
    void fetch(`${API_BASE_URL}/piloto/device/release`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ device, clientId: getClientId() }),
      keepalive: true
    }).catch(() => undefined);
  } catch {
    // Si no sale, el lugar se libera solo en ~75 s.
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
