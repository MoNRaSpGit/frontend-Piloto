import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { ManualProductModal } from "../components/ManualProductModal";
import { listFruitPrices, setFruitPrice } from "../piloto.api";

// Lista de precios de la tablet (10/12/2026, pedido explicito): SOLO para
// mirar ("entro y veo que la manzana sale 120, chau"), sin sumar al pedido
// ni enviar nada. Arriba Frutas y Verduras; abajo un buscador para el resto
// ("pongo fiambre y me salen todos los fiambres", "pongo gas y me sale el
// gas"). Cada precio se cambia con "Editar" y queda guardado en el servidor
// (tabla saas_piloto_fruit_prices, la clave es el nombre).
type PriceItem = { name: string; category: string };

const FRUTAS = ["Manzana", "Banana", "Naranja"];
const VERDURAS = ["Papa", "Cebolla", "Morrón", "Tomate", "Zapallo", "Boniato"];

// Lo que se encuentra con el buscador. Para sumar algo nuevo, agregarlo aca.
const OTROS: PriceItem[] = [
  { name: "Mozzarella", category: "Fiambres" },
  { name: "Jamón", category: "Fiambres" },
  { name: "Panceta", category: "Fiambres" },
  { name: "Queso colonia", category: "Fiambres" },
  { name: "Salame", category: "Fiambres" },
  { name: "Gas", category: "Otros" }
];

const ALL_ITEMS: PriceItem[] = [
  ...FRUTAS.map((name) => ({ name, category: "Frutas" })),
  ...VERDURAS.map((name) => ({ name, category: "Verduras" })),
  ...OTROS
];

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("es-UY", { style: "currency", currency: "UYU", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount);
}

export function PilotoListaPreciosScreen() {
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [editingName, setEditingName] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    listFruitPrices()
      .then((items) => {
        if (!cancelled) setPrices(Object.fromEntries(items.map((item) => [item.name, item.price])));
      })
      .catch(() => toast.error("No se pudieron cargar los precios."));
    return () => {
      cancelled = true;
    };
  }, []);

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

  function renderRow(name: string, kind: "fruta" | "verdura" | "otro", category?: string) {
    return (
      <div key={name} className="piloto-frutas__row">
        <div className={`piloto-frutas__btn piloto-frutas__btn--${kind} piloto-frutas__btn--static`}>
          {name}
          {category ? <small className="piloto-frutas__category">{category}</small> : null}
          <span className="piloto-frutas__price">{prices[name] !== undefined ? formatCurrency(prices[name]) : "Sin precio"}</span>
        </div>
        <button type="button" className="piloto-frutas__edit" onClick={() => setEditingName(name)}>
          Editar
        </button>
      </div>
    );
  }

  const query = normalize(search);
  const results = query
    ? ALL_ITEMS.filter((item) => normalize(item.name).includes(query) || normalize(item.category).includes(query))
    : [];

  return (
    <section className="piloto-frutas">
      <div className="piloto-frutas__columns">
        <div className="piloto-frutas__column">
          <h2 className="piloto-frutas__title">Frutas</h2>
          <div className="piloto-frutas__grid">{FRUTAS.map((name) => renderRow(name, "fruta"))}</div>
        </div>
        <div className="piloto-frutas__column">
          <h2 className="piloto-frutas__title">Verduras</h2>
          <div className="piloto-frutas__grid">{VERDURAS.map((name) => renderRow(name, "verdura"))}</div>
        </div>
      </div>

      <div className="piloto-frutas__search">
        <h2 className="piloto-frutas__title">Otros precios</h2>
        <input
          className="piloto-porcentajes__input"
          type="search"
          placeholder="Escribí: fiambre, gas, jamón..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {query ? (
          results.length > 0 ? (
            <div className="piloto-frutas__grid">{results.map((item) => renderRow(item.name, "otro", item.category))}</div>
          ) : (
            <p className="piloto-frutas__empty">No hay nada con "{search.trim()}".</p>
          )
        ) : null}
      </div>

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
