export type PilotoProductStatus = "active" | "inactive";

export type PilotoProduct = {
  id: number;
  name: string;
  barcode: string;
  price: number;
  stock: number;
  imageUrl: string | null;
  status: PilotoProductStatus;
  createdAt: string;
  updatedAt: string;
};

export type PilotoPaymentMethod = "efectivo" | "tarjeta" | "credito";

export type PilotoSale = {
  id: number;
  totalAmount: number;
  itemsCount: number;
  paymentMethod: PilotoPaymentMethod;
  createdAt: string;
};

export type CartItem = {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string | null;
  // "Producto no encontrado" desde la tablet del fondo (03/11/2026): el
  // codigo que no estaba en el catalogo. Al editar esta linea en el
  // mostrador, en vez de solo renombrar el renglon, se crea el producto
  // de verdad con este codigo -- asi la proxima vez que se escanee, ya
  // se reconoce.
  pendingBarcode?: string | null;
};

// "Precios" -- Modo Pro (23/09/2026): lista de precios por categoria,
// independiente de los productos reales del escaner (PilotoProduct).
export type PilotoPriceCategory = "congelados" | "frutas_verduras" | "empanadas" | "otros";

export type PilotoPriceEntry = {
  id: number;
  category: PilotoPriceCategory;
  name: string;
  price: number;
  createdAt: string;
  updatedAt: string;
};

// "Panel de control" -- Modo Pro (24/09/2026): ventas, ganancia (30% de
// las ventas) y el detalle de cada venta del dia ("Movimientos").
export type PilotoSaleMovementItem = {
  name: string;
  quantity: number;
  // Pedido explicito (24/09/2026): "hacerle click a la venta que muestre
  // en detalle los productos, uno arriba del otro, con el precio".
  unitPrice: number;
  lineTotal: number;
};

export type PilotoSaleMovement = {
  id: number;
  displayNumber: number;
  createdAt: string;
  totalAmount: number;
  paymentMethod: PilotoPaymentMethod;
  items: PilotoSaleMovementItem[];
};

export type PilotoAccountPayment = {
  id: number;
  clientId: number;
  amount: number;
  createdAt: string;
  closedByPaymentId: number | null;
  voided: boolean;
};

export type PilotoAccountHistory = {
  clients: PilotoClient[];
  entries: PilotoAccountEntry[];
  payments: PilotoAccountPayment[];
};

export type PilotoSalesSummary = {
  date: string;
  salesCount: number;
  totalAmount: number;
  profitAmount: number;
  profitMarginRatio: number;
  sales: PilotoSaleMovement[];
  // Cobros de cuentas del dia (no suman a las ventas).
  accountPayments?: { id: number; clientName: string; amount: number; createdAt: string }[];
  accountPaymentsAmount?: number;
};

// Clientes / cuenta corriente (06/10/2026): venta a credito ligada a un
// cliente. El saldo es siempre la suma de sus boletas (account entries)
// abiertas -- no hay un numero de saldo guardado aparte.
export type PilotoClient = {
  id: number;
  name: string;
  phone: string | null;
  address: string | null;
  // Cuaderno o libreta: las dos listas en papel del local (04/12/2026).
  book?: PilotoClientBook;
  createdAt: string;
  deletedAt?: string | null;
};

export type PilotoClientBook = "cuaderno" | "libreta";

export const CLIENT_BOOK_LABELS: Record<PilotoClientBook, string> = { cuaderno: "Cuaderno", libreta: "Libreta" };

// Los clientes de antes del 04/12/2026 no traen dato: son de la libreta.
export function clientBookOf(client: { book?: PilotoClientBook }): PilotoClientBook {
  return client.book ?? "libreta";
}

export type PilotoAccountEntryItem = {
  productName: string;
  quantity: number;
  unitPrice: number;
};

export type PilotoAccountEntry = {
  id: number;
  clientId: number;
  saleId: number | null;
  total: number;
  items: PilotoAccountEntryItem[];
  createdAt: string;
  closedByPaymentId: number | null;
  voided: boolean;
};
