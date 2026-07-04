// ============================================================================
// Motor Financiero — Costos de Empleados
//
// Regla de negocio (ajustable en `EMPLOYEE_COST_ASSUMPTIONS` más abajo):
//   Fully Loaded Cost = Sueldo Bruto x Multiplicador (default 1.45)
//
// El multiplicador 1.45 es una aproximación estándar de "cargas sociales +
// provisiones legales" (gratificaciones, CTS/indemnización, seguros
// sociales a cargo del empleador, etc.). Como estas cargas varían según
// jurisdicción (Perú, Chile, etc.), el desglose de abajo es ilustrativo y
// debe ajustarse a la legislación real aplicable a SAB. El campo
// `multiplicador` vive en la tabla Employee, por lo que se puede
// personalizar por empleado sin tocar código.
// ============================================================================

export const DEFAULT_MULTIPLICADOR = 1.45;
export const DIAS_LABORALES_MES = 30; // usado para el burn rate diario simple

// Desglose ilustrativo de a qué corresponde el 0.45 adicional (45%) sobre
// el sueldo bruto. Ajusta estos porcentajes a la normativa real que aplique.
export const EMPLOYEE_COST_ASSUMPTIONS = {
  provisionGratificacionPct: 0.0833, // ~1/12 sueldos, provisión de gratificación legal
  provisionCtsPct: 0.0833, // ~1/12 sueldos, provisión CTS / indemnización por años de servicio
  get cargasSocialesPct() {
    // El resto del multiplicador se asigna a cargas sociales / seguridad social del empleador
    return DEFAULT_MULTIPLICADOR - 1 - this.provisionGratificacionPct - this.provisionCtsPct;
  },
};

export interface EmployeeCostInput {
  nombre: string;
  sueldoBruto: number;
  multiplicador?: number;
}

export interface EmployeeCostBreakdown {
  nombre: string;
  sueldoBruto: number;
  multiplicador: number;
  provisionGratificacion: number;
  provisionCTS: number;
  cargasSociales: number;
  fullyLoadedCost: number;
  burnRateDiario: number;
  burnRateMensual: number;
}

export function calculateFullyLoadedCost(
  sueldoBruto: number,
  multiplicador: number = DEFAULT_MULTIPLICADOR
): number {
  if (sueldoBruto < 0) throw new Error("El sueldo bruto no puede ser negativo");
  return round2(sueldoBruto * multiplicador);
}

export function calculateBurnRateDiario(
  fullyLoadedCost: number,
  diasLaboralesMes: number = DIAS_LABORALES_MES
): number {
  return round2(fullyLoadedCost / diasLaboralesMes);
}

export function calculateEmployeeCostBreakdown(
  input: EmployeeCostInput
): EmployeeCostBreakdown {
  const multiplicador = input.multiplicador ?? DEFAULT_MULTIPLICADOR;
  const fullyLoadedCost = calculateFullyLoadedCost(input.sueldoBruto, multiplicador);

  // El desglose solo se muestra de forma referencial cuando se usa el
  // multiplicador default; con multiplicadores personalizados, el "extra"
  // total se reparte proporcionalmente entre los 3 conceptos.
  const extraTotal = fullyLoadedCost - input.sueldoBruto;
  const baseExtra =
    EMPLOYEE_COST_ASSUMPTIONS.provisionGratificacionPct +
    EMPLOYEE_COST_ASSUMPTIONS.provisionCtsPct +
    EMPLOYEE_COST_ASSUMPTIONS.cargasSocialesPct;

  const provisionGratificacion = round2(
    (EMPLOYEE_COST_ASSUMPTIONS.provisionGratificacionPct / baseExtra) * extraTotal
  );
  const provisionCTS = round2(
    (EMPLOYEE_COST_ASSUMPTIONS.provisionCtsPct / baseExtra) * extraTotal
  );
  const cargasSociales = round2(extraTotal - provisionGratificacion - provisionCTS);

  return {
    nombre: input.nombre,
    sueldoBruto: input.sueldoBruto,
    multiplicador,
    provisionGratificacion,
    provisionCTS,
    cargasSociales,
    fullyLoadedCost,
    burnRateDiario: calculateBurnRateDiario(fullyLoadedCost),
    burnRateMensual: round2(fullyLoadedCost),
  };
}

export function calculateTeamBurnRate(
  employees: EmployeeCostInput[]
): { totalFullyLoadedCost: number; totalBurnRateDiario: number; breakdown: EmployeeCostBreakdown[] } {
  const breakdown = employees.map(calculateEmployeeCostBreakdown);
  const totalFullyLoadedCost = round2(breakdown.reduce((sum, e) => sum + e.fullyLoadedCost, 0));
  const totalBurnRateDiario = round2(breakdown.reduce((sum, e) => sum + e.burnRateDiario, 0));
  return { totalFullyLoadedCost, totalBurnRateDiario, breakdown };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
