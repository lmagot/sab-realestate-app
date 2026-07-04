import { calculateEmployeeCostBreakdown, calculateTeamBurnRate } from "../src/lib/finance";
import { analyzePareto } from "../src/lib/pareto";
import { isLateSubmission, validateCuadreCajaCustodia, assertEvidence, EvidenceRequiredError } from "../src/lib/incidents";

let failures = 0;
function assert(cond: boolean, msg: string) {
  if (!cond) {
    failures++;
    console.error("FAIL:", msg);
  } else {
    console.log("ok:", msg);
  }
}

// --- Finance ---
const miguel = calculateEmployeeCostBreakdown({ nombre: "Miguel", sueldoBruto: 3000 });
assert(miguel.fullyLoadedCost === 4350, `fullyLoadedCost 3000*1.45=4350 (got ${miguel.fullyLoadedCost})`);
assert(Math.abs(miguel.burnRateDiario - 145) < 0.01, `burnRateDiario ~145 (got ${miguel.burnRateDiario})`);
assert(
  Math.abs(miguel.provisionGratificacion + miguel.provisionCTS + miguel.cargasSociales - 1350) < 0.02,
  `desglose suma al extra total 1350 (got ${miguel.provisionGratificacion + miguel.provisionCTS + miguel.cargasSociales})`
);

const team = calculateTeamBurnRate([
  { nombre: "Miguel", sueldoBruto: 3000 },
  { nombre: "Haydee", sueldoBruto: 2500 },
  { nombre: "Justina", sueldoBruto: 2800 },
]);
assert(team.totalFullyLoadedCost === 12035, `total fully loaded cost (got ${team.totalFullyLoadedCost})`);

// custom multiplier
const custom = calculateEmployeeCostBreakdown({ nombre: "X", sueldoBruto: 1000, multiplicador: 1.3 });
assert(custom.fullyLoadedCost === 1300, `multiplicador personalizado (got ${custom.fullyLoadedCost})`);

// --- Pareto ---
const pareto = analyzePareto("2026-06", [
  { nombre: "Ballena A", revenueMensual: 5000 },
  { nombre: "Ballena B", revenueMensual: 3000 },
  { nombre: "Cliente C", revenueMensual: 500 },
  { nombre: "Cliente D", revenueMensual: 400 },
  { nombre: "Fantasma E", revenueMensual: 100 },
  { nombre: "Fantasma F", revenueMensual: 100 },
  { nombre: "Fantasma G", revenueMensual: 100 },
]);
assert(pareto.totalRevenue === 9200, `totalRevenue 9200 (got ${pareto.totalRevenue})`);
assert(pareto.clientesTop.some((c) => c.nombre === "Ballena A"), "Ballena A es top");
assert(pareto.clientesTop.some((c) => c.nombre === "Ballena B"), "Ballena B es top");
assert(!pareto.clientesTop.some((c) => c.nombre === "Fantasma E"), "Fantasma E no es top");
assert(pareto.resumen.revenueTopPct >= 0.8, `revenueTopPct >= 80% (got ${pareto.resumen.revenueTopPct})`);
console.log("Pareto ranking:", pareto.ranking.map((c) => `${c.nombre}:${c.esTop20}`));

// --- Incidents ---
const fecha = new Date("2026-07-01T00:00:00");

const onTime = new Date("2026-07-01T08:45:00");
const late = new Date("2026-07-01T09:15:00");
assert(isLateSubmission(onTime, fecha, { hour: 9, minute: 0 }) === false, "check-in 8:45 no es tarde (deadline 9:00)");
assert(isLateSubmission(late, fecha, { hour: 9, minute: 0 }) === true, "check-in 9:15 SI es tarde (deadline 9:00)");

const eveningOnTime = new Date("2026-07-01T16:59:00");
const eveningLate = new Date("2026-07-01T17:01:00");
assert(isLateSubmission(eveningOnTime, fecha, { hour: 17, minute: 0 }) === false, "check-in 16:59 no es tarde (deadline 17:00)");
assert(isLateSubmission(eveningLate, fecha, { hour: 17, minute: 0 }) === true, "check-in 17:01 SI es tarde (deadline 17:00)");

try {
  assertEvidence(null, "Evidencia post-5PM");
  assert(false, "assertEvidence debe lanzar error si falta evidencia");
} catch (e) {
  assert(e instanceof EvidenceRequiredError, "assertEvidence lanza EvidenceRequiredError");
}
assertEvidence("https://blob.vercel-storage.com/foo.pdf", "Evidencia post-5PM"); // no debe lanzar

try {
  validateCuadreCajaCustodia(false, null);
  assert(false, "cuadre negativo sin plan debe bloquear");
} catch (e) {
  assert(true, "cuadre negativo sin plan lanza error");
}
const incidents = validateCuadreCajaCustodia(false, "Se recontará custodia mañana con Haydee");
assert(incidents.length === 1 && incidents[0].tipo === "CUADRE_NEGATIVO", "cuadre negativo con plan genera incidencia CUADRE_NEGATIVO");
assert(validateCuadreCajaCustodia(true, null).length === 0, "cuadre positivo no genera incidencia");


// --- Real Estate (aislado) ---
import { calculatePropiedadROI, moraSeverity } from "../src/lib/realestate";
const roi = calculatePropiedadROI({ valorCompra: 100000, valorActual: 120000, ingresoAnual: 12000 });
assert(roi.roiRentaAnual === 0.12, `roiRentaAnual 12% (got ${roi.roiRentaAnual})`);
assert(roi.plusvaliaPct === 0.2, `plusvaliaPct 20% (got ${roi.plusvaliaPct})`);
assert(Math.abs(roi.roiTotalPct - 0.32) < 0.0001, `roiTotalPct 32% (got ${roi.roiTotalPct})`);
assert(moraSeverity(0, 1000) === "OK", "sin mora = OK");
assert(moraSeverity(500, 1000) === "LEVE", "mora <= 1 canon = LEVE");
assert(moraSeverity(1500, 1000) === "GRAVE", "mora > 1 canon = GRAVE");


// --- Rent Roll Maestro (costo de oportunidad, ocupación) ---
import { calcularPrecioM2, calcularOcupacion, calcularCostoOportunidad, precioM2PromedioMercado } from "../src/lib/rentRoll";

const rentRollMagot = [
  { codigo: "Piso 2", m2: 250, estado: "USO_PROPIO" as const, ocupanteNombre: "SAB", moneda: "DOLARES" as const, rentaBase: 5500 },
  { codigo: "301", m2: 250, estado: "OCUPADO_EFECTIVO" as const, ocupanteNombre: "Ennex SAC", moneda: "DOLARES" as const, rentaBase: 5500 },
  { codigo: "401", m2: 122, estado: "OCUPADO_TRUEQUE" as const, ocupanteNombre: "Andes Consulting", moneda: "SOLES" as const, rentaBase: 8024 },
  { codigo: "402", m2: 15, estado: "OCUPADO_EFECTIVO" as const, ocupanteNombre: "Marina Rondón Raffo", moneda: "DOLARES" as const, rentaBase: 480 },
  { codigo: "403", m2: 15, estado: "OCUPADO_EFECTIVO" as const, ocupanteNombre: "Terna Perú", moneda: "DOLARES" as const, rentaBase: 512 },
  { codigo: "404", m2: 14, estado: "VACANTE" as const, moneda: "DOLARES" as const, rentaBase: 450 },
  { codigo: "405", m2: 35, estado: "VACANTE" as const, moneda: "DOLARES" as const, rentaBase: 927 },
  { codigo: "501", m2: 70, estado: "OCUPADO_EFECTIVO" as const, ocupanteNombre: "Científica Inca", moneda: "DOLARES" as const, rentaBase: 1331.6 },
  { codigo: "502", m2: 180, estado: "OCUPADO_EFECTIVO" as const, ocupanteNombre: "Numahouse", moneda: "DOLARES" as const, rentaBase: 2700 },
  { codigo: "601/602", m2: 250, estado: "OCUPADO_EFECTIVO" as const, ocupanteNombre: "Newson", moneda: "DOLARES" as const, rentaBase: 4901.36 },
  { codigo: "701/702", m2: 250, estado: "VACANTE" as const, moneda: null, rentaBase: null },
];

assert(calcularPrecioM2(rentRollMagot[1]) === 22, `precio/m2 Ennex = 22 (got ${calcularPrecioM2(rentRollMagot[1])})`);
assert(calcularPrecioM2(rentRollMagot[10]) === null, "precio/m2 de unidad sin dato es null");

const ocupacion = calcularOcupacion(rentRollMagot);
assert(ocupacion.totalM2 === 1451, `totalM2 = 1451 (got ${ocupacion.totalM2})`);
assert(ocupacion.m2PorEstado.VACANTE === 299, `m2 vacante = 299 (got ${ocupacion.m2PorEstado.VACANTE})`);
assert(ocupacion.m2PorEstado.USO_PROPIO === 250, "m2 uso propio = 250");
assert(ocupacion.m2PorEstado.OCUPADO_TRUEQUE === 122, "m2 trueque = 122");

const tc = { venta: 3.415 };
const costoOp = calcularCostoOportunidad(rentRollMagot, tc);
assert(costoOp.items.length === 5, `5 unidades sin ingreso de caja (got ${costoOp.items.length})`);
const andesItem = costoOp.items.find((i) => i.codigo === "401")!;
assert(Math.abs(andesItem.montoUsd - 2349.63) < 0.01, `Andes imputado ~US$2,349.63 (got ${andesItem.montoUsd})`);
const u701 = costoOp.items.find((i) => i.codigo === "701/702")!;
assert(u701.estimado === true, "701/702 se marca como estimado (sin ask real)");
assert(u701.montoUsd > 0, "701/702 usa precio/m2 promedio de comparables, no queda en 0");
assert(costoOp.huboEstimaciones === true, "el resumen marca que hubo al menos una estimación");
assert(costoOp.totalMensualUsd > 14000 && costoOp.totalMensualUsd < 16000, `total mensual en rango esperado (got ${costoOp.totalMensualUsd})`);
console.log("Costo de oportunidad total calculado:", costoOp.totalMensualUsd, "USD/mes ->", costoOp.totalAnualUsd, "USD/año");

console.log(failures === 0 ? "\nALL TESTS PASSED (incl. rent roll)" : `\n${failures} TEST(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
