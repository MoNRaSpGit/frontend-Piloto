import { useState } from "react";
import { sanitizePriceInput } from "../services/piloto.priceInput";

// "Porcentajes" (08/12/2026, pedido explicito): arriba un valor, abajo un
// porcentaje que se puede editar (arranca en 30%). El resultado es el valor
// mas ese porcentaje: 100 con 30% = 130. Si cambia el porcentaje, cambia el
// resultado. El porcentaje elegido queda guardado en el equipo.
//
// "Dividir entre" (10/12/2026, pedido explicito): para fundas/cajas de
// varias unidades. El resultado (con el porcentaje) se divide entre la
// cantidad: funda de 600 + 30% = 780, entre 12 = 65 cada uno.
const QUICK_DIVIDERS = [6, 10, 12, 24];
const PERCENT_STORAGE_KEY = "piloto-porcentaje";
const DEFAULT_PERCENT = "30";

function loadStoredPercent(): string {
  try {
    const stored = window.localStorage.getItem(PERCENT_STORAGE_KEY);
    return stored && /^\d+([.,]\d{0,2})?$/.test(stored) ? stored : DEFAULT_PERCENT;
  } catch {
    return DEFAULT_PERCENT;
  }
}

function parseNumber(text: string): number | null {
  if (!text.trim()) return null;
  const value = Number(text.replace(",", "."));
  return Number.isFinite(value) ? value : null;
}

function formatResult(amount: number): string {
  return new Intl.NumberFormat("es-UY", { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount);
}

export function PilotoPorcentajesScreen() {
  const [valueText, setValueText] = useState("");
  const [percentText, setPercentText] = useState(loadStoredPercent);
  const [unitsText, setUnitsText] = useState("");

  const value = parseNumber(valueText);
  const percent = parseNumber(percentText);
  const result = value !== null && percent !== null ? Math.round(value * (1 + percent / 100) * 100) / 100 : null;
  const units = parseNumber(unitsText);
  const perUnit = result !== null && units !== null && units > 0 ? Math.round((result / units) * 100) / 100 : null;

  function handlePercentChange(text: string) {
    const clean = sanitizePriceInput(text);
    setPercentText(clean);
    try {
      if (clean) window.localStorage.setItem(PERCENT_STORAGE_KEY, clean);
    } catch {
      // Sin storage: vale solo mientras la pantalla este abierta.
    }
  }

  return (
    <section className="piloto-porcentajes">
      <label className="piloto-porcentajes__field">
        <span>Valor</span>
        <input
          className="piloto-porcentajes__input"
          type="text"
          inputMode="decimal"
          autoFocus
          placeholder="Ej: 100"
          value={valueText}
          onFocus={(event) => event.target.select()}
          onChange={(event) => setValueText(sanitizePriceInput(event.target.value))}
        />
      </label>

      <div className="piloto-porcentajes__result" aria-live="polite">
        <span>Resultado</span>
        <strong>{result !== null ? formatResult(result) : "—"}</strong>
        {result !== null && value !== null && percent !== null ? (
          <small>
            {formatResult(value)} + {formatResult(percent)}%
          </small>
        ) : null}
      </div>

      <label className="piloto-porcentajes__field piloto-porcentajes__field--percent">
        <span>Porcentaje</span>
        <span className="piloto-porcentajes__percent-box">
          <input
            className="piloto-porcentajes__input"
            type="text"
            inputMode="decimal"
            value={percentText}
            onFocus={(event) => event.target.select()}
            onChange={(event) => handlePercentChange(event.target.value)}
            aria-label="Porcentaje"
          />
          <b>%</b>
        </span>
      </label>

      <div className="piloto-porcentajes__divide">
        <label className="piloto-porcentajes__field">
          <span>Dividir entre (cantidad)</span>
          <input
            className="piloto-porcentajes__input"
            type="text"
            inputMode="numeric"
            placeholder="Ej: 12"
            value={unitsText}
            onFocus={(event) => event.target.select()}
            onChange={(event) => setUnitsText(event.target.value.replace(/\D/g, "").slice(0, 4))}
          />
        </label>
        <div className="piloto-porcentajes__chips">
          {QUICK_DIVIDERS.map((n) => (
            <button
              key={n}
              type="button"
              className={unitsText === String(n) ? "piloto-porcentajes__chip is-active" : "piloto-porcentajes__chip"}
              onClick={() => setUnitsText(unitsText === String(n) ? "" : String(n))}
            >
              ÷ {n}
            </button>
          ))}
        </div>
      </div>

      {perUnit !== null && units !== null ? (
        <div className="piloto-porcentajes__result piloto-porcentajes__result--unit" aria-live="polite">
          <span>Cada uno</span>
          <strong>{formatResult(perUnit)}</strong>
          <small>
            {formatResult(result ?? 0)} ÷ {formatResult(units)}
          </small>
        </div>
      ) : null}
    </section>
  );
}
