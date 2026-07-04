// ============================================================================
// Rent Roll Maestro — reglas de negocio (puras, sin Prisma) para:
//   1. $/m² por unidad (benchmarking)
//   2. Ocupación y vacancia (m² por estado)
//   3. Costo de oportunidad total (uso propio + trueque + vacantes), en USD,
//      usando el tipo de cambio SUNAT del día (ver lib/exchangeRate.ts)
//
// "Estado" de una unidad es uno de cuatro (no tres): OCUPADO_EFECTIVO (paga
// en caja), OCUPADO_TRUEQUE (ocupada por un tercero a cambio de servicios,
// no paga en efectivo), VACANTE, o USO_PROPIO (la propia empresa dueña del
// edificio la ocupa). Solo OCUPADO_EFECTIVO genera ingreso real de caja —
// las otras tres son, en distinto grado, costo de oportunidad.
// ============================================================================

export type EstadoUnidad = "OCUPADO_EFECTIVO" | "OCUPADO_TRUEQUE" | "VACANTE" | "USO_PROPIO";
export type Moneda = "SOLES" | "DOLARES";

export interface UnidadRentableInput {
  codigo: string;
  m2: number;
  estado: EstadoUnidad;
  ocupanteNombre?: string | null;
  moneda?: Moneda | null;
  rentaBase?: number | null; // null = sin dato (se estima para el cálculo de oportunidad)
}

export interface TipoCambioLike {
  venta: number;
}

const ESTADOS_NO_CAJA: EstadoUnidad[] = ["OCUPADO_TRUEQUE", "VACANTE", "USO_PROPIO"];

/** $/m² de una unidad, en la moneda en la que está denominada su renta. Null si falta dato. */
export function calcularPrecioM2(unidad: UnidadRentableInput): number | null {
  if (unidad.rentaBase == null || unidad.m2 <= 0) return null;
  return round2(unidad.rentaBase / unidad.m2);
}

/**
 * $/m² promedio de mercado del propio edificio, calculado solo con unidades
 * OCUPADO_EFECTIVO que tengan renta en Dólares (para no mezclar monedas).
 * Se usa para estimar el "ask" de unidades vacantes sin precio publicado.
 */
export function precioM2PromedioMercado(unidades: UnidadRentableInput[], moneda: Moneda = "DOLARES"): number | null {
  const comparables = unidades.filter(
    (u) => u.estado === "OCUPADO_EFECTIVO" && u.moneda === moneda && u.rentaBase != null && u.m2 > 0
  );
  if (comparables.length === 0) return null;
  const promedios = comparables.map((u) => u.rentaBase! / u.m2);
  return round2(promedios.reduce((a, b) => a + b, 0) / promedios.length);
}

export interface OcupacionResumen {
  totalM2: number;
  m2PorEstado: Record<EstadoUnidad, number>;
  pctPorEstado: Record<EstadoUnidad, number>;
}

export function calcularOcupacion(unidades: UnidadRentableInput[]): OcupacionResumen {
  const totalM2 = unidades.reduce((sum, u) => sum + u.m2, 0);

  const m2PorEstado: Record<EstadoUnidad, number> = {
    OCUPADO_EFECTIVO: 0,
    OCUPADO_TRUEQUE: 0,
    VACANTE: 0,
    USO_PROPIO: 0,
  };
  for (const u of unidades) {
    m2PorEstado[u.estado] += u.m2;
  }

  const pctPorEstado = Object.fromEntries(
    (Object.keys(m2PorEstado) as EstadoUnidad[]).map((k) => [
      k,
      totalM2 > 0 ? round4(m2PorEstado[k] / totalM2) : 0,
    ])
  ) as Record<EstadoUnidad, number>;

  return { totalM2: round2(totalM2), m2PorEstado, pctPorEstado };
}

export interface CostoOportunidadItem {
  codigo: string;
  estado: EstadoUnidad;
  ocupanteNombre?: string | null;
  m2: number;
  montoUsd: number;
  estimado: boolean; // true si no había rentaBase y se usó el $/m² promedio del edificio
}

export interface CostoOportunidadResumen {
  items: CostoOportunidadItem[];
  totalMensualUsd: number;
  totalAnualUsd: number;
  huboEstimaciones: boolean;
}

/**
 * Costo de oportunidad total del edificio: suma, en USD, de todo lo que NO
 * genera ingreso de caja (uso propio + trueque + vacantes), usando el TC
 * Venta del día para convertir montos en Soles.
 */
export function calcularCostoOportunidad(
  unidades: UnidadRentableInput[],
  tc: TipoCambioLike
): CostoOportunidadResumen {
  const precioM2Mercado = precioM2PromedioMercado(unidades, "DOLARES");

  const items: CostoOportunidadItem[] = unidades
    .filter((u) => ESTADOS_NO_CAJA.includes(u.estado))
    .map((u) => {
      let montoUsd: number;
      let estimado = false;

      if (u.rentaBase != null) {
        montoUsd = u.moneda === "SOLES" ? u.rentaBase / tc.venta : u.rentaBase;
      } else if (precioM2Mercado != null) {
        montoUsd = precioM2Mercado * u.m2;
        estimado = true;
      } else {
        montoUsd = 0;
        estimado = true;
      }

      return {
        codigo: u.codigo,
        estado: u.estado,
        ocupanteNombre: u.ocupanteNombre,
        m2: u.m2,
        montoUsd: round2(montoUsd),
        estimado,
      };
    });

  const totalMensualUsd = round2(items.reduce((sum, i) => sum + i.montoUsd, 0));

  return {
    items,
    totalMensualUsd,
    totalAnualUsd: round2(totalMensualUsd * 12),
    huboEstimaciones: items.some((i) => i.estimado),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}
