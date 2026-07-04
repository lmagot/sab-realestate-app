import type { TipoCambio } from "@/lib/exchangeRate";

export function TipoCambioCard({
  tipoCambio,
  error,
}: {
  tipoCambio: TipoCambio | null;
  error: string | null;
}) {
  if (error) {
    return (
      <div className="card border-amber-200 bg-amber-50">
        <p className="text-sm text-amber-800">
          <strong>Tipo de cambio SUNAT no disponible:</strong> {error}
        </p>
        <p className="text-xs text-amber-700 mt-1">
          Los cálculos que dependen de convertir Soles ↔ Dólares (ej. costo de oportunidad del piso de uso propio)
          usarán el último valor disponible o deberán ingresarse manualmente hasta que esto se resuelva.
        </p>
      </div>
    );
  }

  if (!tipoCambio) return null;

  return (
    <div className={`card ${tipoCambio.stale ? "border-amber-200 bg-amber-50" : ""}`}>
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <p className="text-sm text-slate-500">Tipo de cambio SUNAT (USD → PEN)</p>
          <p className="text-2xl font-semibold mt-1">
            Compra S/ {tipoCambio.compra.toFixed(3)} — Venta S/ {tipoCambio.venta.toFixed(3)}
          </p>
        </div>
        <div className="text-right text-xs text-slate-400">
          <p>Fecha: {tipoCambio.fecha}</p>
          <p>Fuente: {tipoCambio.fuente}</p>
          {tipoCambio.stale && (
            <p className="text-amber-700 font-medium mt-1">
              ⚠ Desactualizado — no se pudo refrescar hoy, mostrando el último valor guardado.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
