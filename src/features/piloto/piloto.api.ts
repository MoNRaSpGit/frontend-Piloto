import { API_BASE_URL } from "../../shared/config/api";
import type {
  CartItem,
  PilotoAccountEntry,
  PilotoAccountHistory,
  PilotoAccountPayment,
  PilotoClient,
  PilotoPaymentMethod,
  PilotoPriceCategory,
  PilotoPriceEntry,
  PilotoProduct,
  PilotoSale,
  PilotoSalesSummary
} from "./piloto.types";

// El backend no manda la imagen en el JSON del producto (se guarda aparte,
// en binario, para no arrastrar base64 gigante en cada busqueda). Solo
// manda si tiene o no, y se arma la url completa aca.
type RawPilotoProduct = Omit<PilotoProduct, "imageUrl"> & { hasImage: boolean };

type RawProductResponse = {
  item: RawPilotoProduct;
};

type ProductResponse = {
  item: PilotoProduct;
};

function buildProductImageUrl(productId: number) {
  return `${API_BASE_URL}/piloto/products/${productId}/image`;
}

function mapProduct(raw: RawPilotoProduct): PilotoProduct {
  const { hasImage, ...rest } = raw;
  return { ...rest, imageUrl: hasImage ? buildProductImageUrl(raw.id) : null };
}

type SaleResponse = {
  item: PilotoSale;
};

export function normalizeBarcode(barcode: string) {
  return barcode.trim().replace(/\s+/g, "");
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("Producto no encontrado.");
    }

    const fallbackText = await response.text().catch(() => "");
    let parsedMessage: string | undefined;
    try {
      const parsed = JSON.parse(fallbackText) as { message?: string | string[] };
      parsedMessage = Array.isArray(parsed.message) ? parsed.message[0] : parsed.message;
    } catch {
      // El cuerpo no era JSON, se usa el texto crudo como fallback.
    }
    throw new Error(parsedMessage || fallbackText || `HTTP ${response.status}`);
  }

  return (await response.json()) as T;
}

// Listado de productos (24/10/2026, pedido explicito): se agrego para la
// pestana "Imagenes". Con `ids` pide esos productos puntuales -- el
// listado general trae como mucho 100 ordenados por nombre, y podia dejar
// afuera productos de id bajo (ver bug reportado: "salio solo 1 de 10").
export async function listProducts(ids?: number[]): Promise<PilotoProduct[]> {
  const query = ids && ids.length ? `?ids=${ids.join(",")}` : "";
  const response = await fetch(`${API_BASE_URL}/piloto/products${query}`, { cache: "no-store" });
  const raw = await readJson<{ items: RawPilotoProduct[] }>(response);
  return raw.items.map(mapProduct);
}

export async function findProductByBarcode(barcode: string): Promise<ProductResponse> {
  const normalizedBarcode = normalizeBarcode(barcode);

  const response = await fetch(`${API_BASE_URL}/piloto/products/barcode/${encodeURIComponent(normalizedBarcode)}`, {
    cache: "no-store"
  });
  const raw = await readJson<RawProductResponse>(response);
  return { item: mapProduct(raw.item) };
}

// Nombre sugerido de la base general para un codigo que este comercio no tiene (28/12/2026). null = no lo conoce
// o fallo (en ese caso se sigue como siempre: la persona escribe el nombre).
export type ProductSuggestion = { name: string | null; price: number | null };

export async function fetchSuggestion(barcode: string): Promise<ProductSuggestion> {
  const nothing = { name: null, price: null };
  try {
    const response = await fetch(`${API_BASE_URL}/piloto/products/suggest/${encodeURIComponent(normalizeBarcode(barcode))}`, { cache: "no-store" });
    if (!response.ok) return nothing;
    const data = (await response.json()) as { name?: string | null; price?: number | null };
    return {
      name: typeof data.name === "string" && data.name.trim() ? data.name.trim() : null,
      price: typeof data.price === "number" && data.price > 0 ? data.price : null
    };
  } catch {
    return nothing;
  }
}

export async function createProduct(barcode: string, name: string, price: number): Promise<ProductResponse> {
  const response = await fetch(`${API_BASE_URL}/piloto/products`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ barcode: normalizeBarcode(barcode), name, price })
  });

  const raw = await readJson<RawProductResponse>(response);
  return { item: mapProduct(raw.item) };
}

export async function updateProduct(productId: number, name: string, price: number): Promise<ProductResponse> {
  const response = await fetch(`${API_BASE_URL}/piloto/products/${productId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ name, price })
  });

  const raw = await readJson<RawProductResponse>(response);
  return { item: mapProduct(raw.item) };
}

function toSaleItems(items: CartItem[]) {
  return items.map((item) => ({
    // Los ids negativos son lineas manuales locales (sin codigo, nunca guardadas
    // como producto real): el backend los recibe sin productId.
    productId: item.productId > 0 ? item.productId : null,
    name: item.name,
    price: item.price,
    quantity: item.quantity,
    imageUrl: item.imageUrl
  }));
}

export async function createSale(items: CartItem[], paymentMethod: PilotoPaymentMethod) {
  const response = await fetch(`${API_BASE_URL}/piloto/sales`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ paymentMethod, items: toSaleItems(items) })
  });

  return readJson<SaleResponse>(response);
}

// "Precios" -- Modo Pro (23/09/2026): lista de precios por categoria,
// independiente de los productos del escaner (de arriba en este archivo).
type PriceEntryListResponse = { items: PilotoPriceEntry[] };
type PriceEntryResponse = { item: PilotoPriceEntry };

export async function listPriceEntries(): Promise<PriceEntryListResponse> {
  const response = await fetch(`${API_BASE_URL}/piloto/price-entries`, { cache: "no-store" });
  return readJson<PriceEntryListResponse>(response);
}

export async function createPriceEntry(
  category: PilotoPriceCategory,
  name: string,
  price: number
): Promise<PriceEntryResponse> {
  const response = await fetch(`${API_BASE_URL}/piloto/price-entries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category, name, price })
  });
  return readJson<PriceEntryResponse>(response);
}

export async function updatePriceEntry(id: number, name: string, price: number): Promise<PriceEntryResponse> {
  const response = await fetch(`${API_BASE_URL}/piloto/price-entries/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, price })
  });
  return readJson<PriceEntryResponse>(response);
}

export async function deletePriceEntry(id: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/piloto/price-entries/${id}`, { method: "DELETE" });
  await readJson<{ ok: true }>(response);
}

// "Panel de control" -- Modo Pro (24/09/2026): ventas, ganancia y el
// detalle de cada venta del dia. Sin `date` (YYYY-MM-DD), es hoy.
export async function getSalesSummary(date?: string): Promise<PilotoSalesSummary> {
  const query = date ? `?date=${encodeURIComponent(date)}` : "";
  const response = await fetch(`${API_BASE_URL}/piloto/sales/summary${query}`, { cache: "no-store" });
  return readJson<PilotoSalesSummary>(response);
}

// Clientes / cuenta corriente (06/10/2026; con historial y pagos parciales
// desde el 27/11/2026): "Fiar" en vez de "Cobrar".
type ClientListResponse = PilotoClient[];
type AccountEntryListResponse = PilotoAccountEntry[];

export async function listClients(): Promise<PilotoClient[]> {
  const response = await fetch(`${API_BASE_URL}/piloto/clients`, { cache: "no-store" });
  return readJson<ClientListResponse>(response);
}

export async function createClient(name: string, phone?: string, address?: string): Promise<PilotoClient> {
  const response = await fetch(`${API_BASE_URL}/piloto/clients`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, phone, address })
  });
  return readJson<PilotoClient>(response);
}

export async function listAccountEntries(clientId?: number): Promise<PilotoAccountEntry[]> {
  const query = clientId ? `?clientId=${clientId}` : "";
  const response = await fetch(`${API_BASE_URL}/piloto/account-entries${query}`, { cache: "no-store" });
  return readJson<AccountEntryListResponse>(response);
}

// Fiar: venta y boleta en un solo paso. Con el mismo requestId no se repite.
export async function createCreditSale(requestId: string, clientId: number, items: CartItem[]): Promise<PilotoAccountEntry> {
  const response = await fetch(`${API_BASE_URL}/piloto/credit-sales`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requestId, clientId, items: toSaleItems(items) })
  });
  return readJson<PilotoAccountEntry>(response);
}

export async function listAccountPayments(): Promise<PilotoAccountPayment[]> {
  const response = await fetch(`${API_BASE_URL}/piloto/account-payments`, { cache: "no-store" });
  return readJson<PilotoAccountPayment[]>(response);
}

// Pago total (settle) o parcial de una cuenta.
export async function registerAccountPayment(payment: {
  requestId: string;
  clientId: number;
  amount: number;
  settle: boolean;
}): Promise<{ payment: PilotoAccountPayment; balanceAfter: number }> {
  const response = await fetch(`${API_BASE_URL}/piloto/account-payments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payment)
  });
  return readJson<{ payment: PilotoAccountPayment; balanceAfter: number }>(response);
}

export async function getAccountHistory(): Promise<PilotoAccountHistory> {
  const response = await fetch(`${API_BASE_URL}/piloto/account-history`, { cache: "no-store" });
  return readJson<PilotoAccountHistory>(response);
}

// Pestana "Tickets" (Modo Pro, 24/10/2026): productos con codigo de barras
// inventado para imprimir en la tiquetera. Editar = updateProduct.
export async function listTickets(): Promise<PilotoProduct[]> {
  const response = await fetch(`${API_BASE_URL}/piloto/tickets`, { cache: "no-store" });
  const raw = await readJson<{ items: RawPilotoProduct[] }>(response);
  return raw.items.map(mapProduct);
}

export async function createTicket(barcode: string, name: string, price: number): Promise<ProductResponse> {
  const response = await fetch(`${API_BASE_URL}/piloto/tickets`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ barcode: normalizeBarcode(barcode), name, price })
  });
  const raw = await readJson<RawProductResponse>(response);
  return { item: mapProduct(raw.item) };
}

// Venta del "fondo" (30/10/2026, pedido explicito): la tablet del fondo
// guarda en el servidor lo que va escaneando; el mostrador la lee y la
// "toma" a su caja (eso la vacia, en una sola operacion del servidor).
// Cada "Enviar" de la tablet es un pedido aparte (Pedido 1, 2, 3... en orden
// de llegada). draftItems: lo que la tablet esta pasando ahora, sin enviar.
// name: nombre opcional que se puso al enviar desde la tablet (10/12/2026).
export type PilotoFondoOrder = { id: number; number: number; name?: string | null; items: CartItem[]; sentAt: string | null };
export type PilotoFondoState = {
  orders: PilotoFondoOrder[];
  draftItems: CartItem[];
};

export async function getFondoState(): Promise<PilotoFondoState> {
  const response = await fetch(`${API_BASE_URL}/piloto/fondo`, { cache: "no-cache" });
  return readJson<PilotoFondoState>(response);
}

// sent = true: "Enviar al mostrador" (arma un pedido nuevo y vacia la tablet).
export async function setFondoCart(items: CartItem[], sent = false, customerName?: string): Promise<PilotoFondoState> {
  const response = await fetch(`${API_BASE_URL}/piloto/fondo`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(sent && customerName ? { items, sent, customerName } : { items, sent })
  });
  return readJson<PilotoFondoState>(response);
}

// orderId: el pedido a tomar. Sin orderId: lo que la tablet esta pasando.
export async function takeFondoOrder(orderId?: number): Promise<{ items: CartItem[] }> {
  const response = await fetch(`${API_BASE_URL}/piloto/fondo/take`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(orderId ? { orderId } : {})
  });
  return readJson<{ items: CartItem[] }>(response);
}

// Lista de precios de Frutas y verduras (10/12/2026): un precio por nombre.
export type PilotoFruitPrice = { name: string; price: number };

export async function listFruitPrices(): Promise<PilotoFruitPrice[]> {
  const response = await fetch(`${API_BASE_URL}/piloto/fruit-prices`, { cache: "no-store" });
  const data = await readJson<{ items: PilotoFruitPrice[] }>(response);
  return data.items;
}

export async function setFruitPrice(name: string, price: number): Promise<PilotoFruitPrice> {
  const response = await fetch(`${API_BASE_URL}/piloto/fruit-prices`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, price })
  });
  const data = await readJson<{ item: PilotoFruitPrice }>(response);
  return data.item;
}
