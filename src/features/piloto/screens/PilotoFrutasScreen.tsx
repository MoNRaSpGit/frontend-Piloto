import { useState } from "react";
import { toast } from "react-toastify";
import { ManualProductModal } from "../components/ManualProductModal";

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
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("es-UY", { style: "currency", currency: "UYU", maximumFractionDigits: 0 }).format(amount);
}

export function PilotoFrutasScreen({ cartCount, cartTotal, onAdd, onGoCharge, goLabel = "Ir a cobrar" }: PilotoFrutasScreenProps) {
  const [pickedName, setPickedName] = useState<string | null>(null);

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
            {FRUTAS.map((name) => (
              <button key={name} type="button" className="piloto-frutas__btn piloto-frutas__btn--fruta" onClick={() => setPickedName(name)}>
                {name}
              </button>
            ))}
          </div>
        </div>

        <div className="piloto-frutas__column">
          <h2 className="piloto-frutas__title">Verduras</h2>
          <div className="piloto-frutas__grid">
            {VERDURAS.map((name) => (
              <button key={name} type="button" className="piloto-frutas__btn piloto-frutas__btn--verdura" onClick={() => setPickedName(name)}>
                {name}
              </button>
            ))}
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

      {pickedName !== null ? <ManualProductModal title={pickedName} onClose={() => setPickedName(null)} onConfirm={handleConfirm} /> : null}
    </section>
  );
}
