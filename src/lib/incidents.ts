// ============================================================================
// Módulo SAB — Reglas de Auditoría de Check-ins
//
// Reglas de negocio:
//   1. Check-in mañana debe entrar antes de las 09:00 (hora local del
//      servidor/zona configurada). Si entra después, isLate = true y se
//      registra una incidencia CHECKIN_TARDE.
//   2. Check-in tarde debe entrar antes de las 17:00. Misma regla.
//   3. La evidencia documental (PDF/Excel) es OBLIGATORIA: si falta, el
//      envío se bloquea ANTES de llegar a este módulo (ver server actions
//      en app/(dashboard)/team/*). Este módulo expone `assertEvidence`
//      para reforzar esa validación también a nivel de lógica de negocio.
//   4. Si el cuadre de caja/custodia es "No", se exige un plan de acción; si
//      no se provee, se bloquea el envío y además se registra una
//      incidencia CUADRE_NEGATIVO.
// ============================================================================

export const MORNING_DEADLINE = { hour: 9, minute: 0 };
export const EVENING_DEADLINE = { hour: 17, minute: 0 };

export type TipoIncidencia = "CHECKIN_TARDE" | "SIN_EVIDENCIA" | "CUADRE_NEGATIVO";

export interface IncidenciaDraft {
  tipo: TipoIncidencia;
  detalle: string;
}

/**
 * Determina si una hora de envío (submittedAt) llegó después del deadline
 * del MISMO día calendario. Si submittedAt es de un día distinto al de la
 * fecha del reporte, también se considera tarde (fuera de ventana).
 */
export function isLateSubmission(
  submittedAt: Date,
  fechaReporte: Date,
  deadline: { hour: number; minute: number }
): boolean {
  const sameDay =
    submittedAt.getFullYear() === fechaReporte.getFullYear() &&
    submittedAt.getMonth() === fechaReporte.getMonth() &&
    submittedAt.getDate() === fechaReporte.getDate();

  if (!sameDay) return true;

  const deadlineDate = new Date(submittedAt);
  deadlineDate.setHours(deadline.hour, deadline.minute, 0, 0);

  return submittedAt.getTime() > deadlineDate.getTime();
}

/**
 * Bloquea el envío si falta evidencia documental. Se debe llamar ANTES de
 * persistir cualquier check-in.
 */
export function assertEvidence(evidenceUrl: string | null | undefined, campo: string): void {
  if (!evidenceUrl || evidenceUrl.trim().length === 0) {
    throw new EvidenceRequiredError(
      `Falta cargar la evidencia documental para "${campo}". El envío no puede completarse sin este archivo.`
    );
  }
}

export class EvidenceRequiredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EvidenceRequiredError";
  }
}

/**
 * Construye las incidencias que corresponden a un check-in ya validado
 * (con evidencia presente). Se usa para poblar AuditoriaIncidencia.
 */
export function buildCheckInIncidents(params: {
  isLate: boolean;
  turno: "MAÑANA" | "TARDE";
}): IncidenciaDraft[] {
  const incidents: IncidenciaDraft[] = [];
  if (params.isLate) {
    incidents.push({
      tipo: "CHECKIN_TARDE",
      detalle: `Check-in de ${params.turno.toLowerCase()} registrado fuera de la ventana horaria permitida.`,
    });
  }
  return incidents;
}

/**
 * Regla del cuadre de caja/custodia: si es negativo (false) y no viene
 * plan de acción, se bloquea el envío y se marca incidencia.
 */
export function validateCuadreCajaCustodia(
  cuadreCajaCustodia: boolean,
  planAccionCuadre: string | null | undefined
): IncidenciaDraft[] {
  if (cuadreCajaCustodia === false) {
    if (!planAccionCuadre || planAccionCuadre.trim().length === 0) {
      throw new Error(
        "El cuadre de caja/custodia es negativo: se requiere un plan de acción para poder enviar el reporte."
      );
    }
    return [
      {
        tipo: "CUADRE_NEGATIVO",
        detalle: `Cuadre de caja/custodia negativo. Plan de acción: ${planAccionCuadre}`,
      },
    ];
  }
  return [];
}
