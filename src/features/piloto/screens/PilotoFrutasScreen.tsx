import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { ManualProductModal } from "../components/ManualProductModal";
import { listFruitPrices, setFruitPrice } from "../piloto.api";

// "Frutas y verduras" (08/12/2026, pedido explicito): pestana del Piloto basico
// con botones grandes. Fruta a la izquierda, verdura a la derecha. Tocar uno
// pide el precio y lo suma al carrito CON SU NOMBRE (antes salia todo como
// "Producto Manual"). Mismo mecanismo que el boton Producto Manual: id
// negativo, nunca un producto real.
const FRUTAS = ["Manzana", "Banana", "Naranja"];
const VERDURAS = ["Papa", "Cebolla", "Morrón", "Tomate", "Zapallo", "Boniato"];

type PilotoFrutasScreenProps = {
  cartCount: number;
  cartTotal: number;
  onAdd: (price: number, name: string) => void;
  onGoCharge: () => void;
  goLabel?: string;
  // Tablet (10/12/2026, pedido explicito): lista de precios. Cada fruta y
  // verdura muestra su precio guardado y tiene "Editar"; al tocarla para
  // sumarla, el precio arranca con el guardado.
  withPriceList?: boolean;
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("es-UY", { style: "currency", currency: "UYU", maximumFractionDigits: 0 }).format(amount);
}

export function PilotoFrutasScreen({ cartCount, cartTotal, onAdd, onGoCharge, goLabel = "Ir a cobrar", withPriceList = false }: PilotoFrutasScreenProps) {
  const [pickedName, setPickedName] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<string | null>(null);
  const [prices, setPrices] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!withPriceList) return;
    let cancelled = false;
    listFruitPrices()
      .then((items) => {
        if (!cancelled) setPrices(Object.fromEntries(items.map((item) => [item.name, item.price])));
      })
      .catch(() => toast.error("No se pudieron cargar los precios de frutas y verduras."));
    return () => {
      cancelled = true;
    };
  }, [withPriceList]);

  async function handleSavePrice(price: number) {
    if (!editingName) return;
    const name = editingName;
    try {
      const saved = await setFruitPrice(name, price);
      setPrices((current) => ({ ...current, [saved.name]: saved.price }));
      toast.success(`${name}: ${formatCurrency(saved.price)} guardado.`);
      setEditingName(null);
    } catch {
      toast.error("No se pudo guardar el precio. Probá de nuevo.");
    }
  }

  function renderItem(name: string, kind: "fruta" | "verdura") {
    const button = (
      <button key={name} type="button" className={`piloto-frutas__btn piloto-frutas__btn--${kind}`} onClick={() => setPickedName(name)}>
        {name}
        {withPriceList ? (
          <span className="piloto-frutas__price">{prices[name] !== undefined ? formatCurrency(prices[name]) : "Sin precio"}</span>
        ) : null}
      </button>
    );
    if (!withPriceList) return button;
    return (
      <div key={name} className="piloto-frutas__row">
        {button}
        <button type="button" className="piloto-frutas__edit" onClick={() => setEditingName(name)}>
          Editar
        </button>
      </div>
    );
  }

  function handleConfirm(price: number) {
    if (!pickedName) return;
    onAdd(price, pickedName);
    toast.success(`${pickedName} ${formatCurrency(price)} agregado.`);
    setPickedName(null);
  }

  return (
    <section className="piloto-frutas">
      <div className="piloto-frutas__columns">
        <div className="piloto-frutas__column">
          <h2 className="piloto-frutas__title">Frutas</h2>
          <div className="piloto-frutas__grid">
            {FRUTAS.map((name) => renderItem(name, "fruta"))}
          </div>
        </div>

        <div className="piloto-frutas__column">
          <h2 className="piloto-frutas__title">Verduras</h2>
          <div className="piloto-frutas__grid">
            {VERDURAS.map((name) => renderItem(name, "verdura"))}
          </div>
        </div>
      </div>

      {cartCount > 0 ? (
        <div className="piloto-frutas__cart">
          {/* El boton va a la IZQUIERDA: los avisos verdes salen abajo a la derecha y lo taparian. */}
          <button type="button" className="piloto-button piloto-button--primary" onClick={onGoCharge}>
            {goLabel}
          </button>
          <span>
            En el carrito: <strong>{cartCount}</strong> {cartCount === 1 ? "producto" : "productos"} · <strong>{formatCurrency(cartTotal)}</strong>
          </span>
        </div>
      ) : null}

      {pickedName !== null ? (
        <ManualProductModal
          title={pickedName}
          initialPrice={withPriceList ? prices[pickedName] : undefined}
          onClose={() => setPickedName(null)}
          onConfirm={handleConfirm}
        />
      ) : null}
      {editingName !== null ? (
        <ManualProductModal
          title={`Precio de ${editingName}`}
          initialPrice={prices[editingName]}
          confirmLabel="Guardar"
          onClose={() => setEditingName(null)}
          onConfirm={(price) => void handleSavePrice(price)}
        />
      ) : null}
    </section>
  );
}
