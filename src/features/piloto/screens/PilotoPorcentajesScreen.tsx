import { useState } from "react";
import { sanitizePriceInput } from "../services/piloto.priceInput";

// "Porcentajes" (08/12/2026, pedido explicito): arriba un valor, abajo un
// porcentaje que se puede editar (arranca en 30%). El resultado es el valor
// mas ese porcentaje: 100 con 30% = 130. Si cambia el porcentaje, cambia el
// resultado. El porcentaje elegido queda guardado en el equipo.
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

  const value = parseNumber(valueText);
  const percent = parseNumber(percentText);
  const result = value !== null && percent !== null ? Math.round(value * (1 + percent / 100) * 100) / 100 : null;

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
    </section>
  );
}
