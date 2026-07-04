// ============================================================================
// Real Estate — cálculos aislados del portafolio inmobiliario.
// Este módulo NO importa nada del dominio SAB (aislamiento de lógica).
// ============================================================================

export interface PropiedadInput {
  valorCompra: number;
  valorActual: number;
  ingresoAnual: number;
}

export interface PropiedadROI {
  roiRentaAnual: number; // ingresoAnual / valorCompra — rendimiento por renta
  plusvaliaPct: number; // (valorActual - valorCompra) / valorCompra — apreciación de capital
  roiTotalPct: number; // roiRentaAnual + plusvaliaPct
}

export function calculatePropiedadROI(input: PropiedadInput): PropiedadROI {
  const roiRentaAnual = input.valorCompra > 0 ? input.ingresoAnual / input.valorCompra : 0;
  const plusvaliaPct =
    input.valorCompra > 0 ? (input.valorActual - input.valorCompra) / input.valorCompra : 0;

  return {
    roiRentaAnual: round4(roiRentaAnual),
    plusvaliaPct: round4(plusvaliaPct),
    roiTotalPct: round4(roiRentaAnual + plusvaliaPct),
  };
}

export function moraSeverity(moraActual: number, canonMensual: number): "OK" | "LEVE" | "GRAVE" {
  if (moraActual <= 0) return "OK";
  if (moraActual <= canonMensual) return "LEVE"; // hasta 1 mes de mora
  return "GRAVE"; // más de 1 mes de mora
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}
