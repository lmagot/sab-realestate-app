// ============================================================================
// Inteligencia Comercial — Análisis de Pareto (80/20)
//
// Regla de negocio:
//   1. Se ordenan los clientes de un mes por revenue descendente.
//   2. Se calcula el acumulado de revenue.
//   3. Se marca esTop20 = true a todo cliente cuyo acumulado (incluyéndolo)
//      no exceda el 80% del revenue total del mes, MÁS el primer cliente
//      que cruza ese umbral (para no cortar a mitad de un cliente).
//
// Importante: el nombre "Top 20%" es una convención (80/20), pero el número
// real de clientes marcados puede ser mayor o menor al 20% del total de
// clientes — eso es precisamente el insight: cuántos "ballena" concentran
// el 80% de tus ingresos.
// ============================================================================

export interface ClientRevenueInput {
  id?: string;
  nombre: string;
  revenueMensual: number;
}

export interface ClientParetoResult extends ClientRevenueInput {
  rank: number;
  revenuePct: number; // % del revenue total que representa este cliente
  cumulativePct: number; // % acumulado hasta este cliente (inclusive)
  esTop20: boolean;
}

export interface ParetoAnalysis {
  mes: string;
  totalRevenue: number;
  totalClientes: number;
  clientesTop: ClientParetoResult[]; // los que generan el 80%
  clientesFantasma: ClientParetoResult[]; // el resto (revenue bajo / marginal)
  resumen: {
    clientesTopCount: number;
    clientesTopPctDeBase: number; // qué % de la base de clientes son los "top"
    revenueTopPct: number; // debería ser >= 80 (o 100 si hay pocos clientes)
  };
  ranking: ClientParetoResult[]; // todos, en orden
}

const PARETO_THRESHOLD = 0.8;

export function analyzePareto(
  mes: string,
  clientes: ClientRevenueInput[]
): ParetoAnalysis {
  const totalRevenue = clientes.reduce((sum, c) => sum + c.revenueMensual, 0);

  const sorted = [...clientes].sort((a, b) => b.revenueMensual - a.revenueMensual);

  let cumulative = 0;
  let thresholdCrossed = false;

  const ranking: ClientParetoResult[] = sorted.map((c, idx) => {
    cumulative += c.revenueMensual;
    const cumulativePct = totalRevenue > 0 ? cumulative / totalRevenue : 0;
    const revenuePct = totalRevenue > 0 ? c.revenueMensual / totalRevenue : 0;

    // Un cliente es "Top 20%" si, antes de sumarlo, aún no habíamos
    // alcanzado el 80% acumulado (es decir, es parte del grupo que
    // construye ese 80%, incluyendo el que lo completa).
    let esTop20 = false;
    if (!thresholdCrossed) {
      esTop20 = true;
      if (cumulativePct >= PARETO_THRESHOLD) {
        thresholdCrossed = true;
      }
    }

    return {
      ...c,
      rank: idx + 1,
      revenuePct: round4(revenuePct),
      cumulativePct: round4(cumulativePct),
      esTop20,
    };
  });

  const clientesTop = ranking.filter((c) => c.esTop20);
  const clientesFantasma = ranking.filter((c) => !c.esTop20);
  const revenueTop = clientesTop.reduce((sum, c) => sum + c.revenueMensual, 0);

  return {
    mes,
    totalRevenue: round2(totalRevenue),
    totalClientes: clientes.length,
    clientesTop,
    clientesFantasma,
    resumen: {
      clientesTopCount: clientesTop.length,
      clientesTopPctDeBase:
        clientes.length > 0 ? round4(clientesTop.length / clientes.length) : 0,
      revenueTopPct: totalRevenue > 0 ? round4(revenueTop / totalRevenue) : 0,
    },
    ranking,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}
