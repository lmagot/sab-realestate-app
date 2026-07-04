"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { uploadEvidence } from "@/lib/blob";
import {
  MORNING_DEADLINE,
  EVENING_DEADLINE,
  isLateSubmission,
  buildCheckInIncidents,
  validateCuadreCajaCustodia,
} from "@/lib/incidents";

export type ActionState = {
  ok: boolean;
  message: string;
};

async function requireUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user) throw new Error("No autenticado.");
  return session.user;
}

function fileOrNull(fd: FormData, key: string): File | null {
  const f = fd.get(key);
  if (f instanceof File && f.size > 0) return f;
  return null;
}

// ---------------------------------------------------------------------------
// Check-in 9:00 AM
// ---------------------------------------------------------------------------
export async function submitCheckInMorning(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const user = await requireUser();

    const accionesPost5pmAyer = String(formData.get("accionesPost5pmAyer") || "").trim();
    const acciones815a9amHoy = String(formData.get("acciones815a9amHoy") || "").trim();
    const evidenciaPost5pm = fileOrNull(formData, "evidenciaPost5pm");
    const evidencia815a9am = fileOrNull(formData, "evidencia815a9am");

    if (!accionesPost5pmAyer || !acciones815a9amHoy) {
      return { ok: false, message: "Completa ambos campos de acciones antes de enviar." };
    }

    // BLOQUEO: sin evidencia no se puede enviar.
    if (!evidenciaPost5pm) {
      return {
        ok: false,
        message:
          "Envío bloqueado: falta la evidencia documental (PDF/Excel) de las acciones post-5PM de ayer.",
      };
    }
    if (!evidencia815a9am) {
      return {
        ok: false,
        message:
          "Envío bloqueado: falta la evidencia documental (PDF/Excel) de las acciones 8:15-9:00 AM de hoy.",
      };
    }

    const [evidenciaPost5pmUrl, evidencia815a9amUrl] = await Promise.all([
      uploadEvidence(evidenciaPost5pm, `sab/checkin-manana/${user.id}`),
      uploadEvidence(evidencia815a9am, `sab/checkin-manana/${user.id}`),
    ]);

    const submittedAt = new Date();
    const fecha = new Date();
    fecha.setHours(0, 0, 0, 0);

    const isLate = isLateSubmission(submittedAt, fecha, MORNING_DEADLINE);

    const checkIn = await prisma.checkInMorning.create({
      data: {
        userId: user.id,
        fecha,
        accionesPost5pmAyer,
        evidenciaPost5pmUrl,
        acciones815a9amHoy,
        evidencia815a9amUrl,
        submittedAt,
        isLate,
      },
    });

    const incidents = buildCheckInIncidents({ isLate, turno: "MAÑANA" });
    for (const inc of incidents) {
      await prisma.auditoriaIncidencia.create({
        data: {
          userId: user.id,
          tipo: inc.tipo,
          detalle: inc.detalle,
          reporteId: checkIn.id,
        },
      });
    }

    revalidatePath("/team");
    return {
      ok: true,
      message: isLate
        ? "Check-in registrado, pero fuera de horario (09:00 AM). Se registró una incidencia en Auditoría."
        : "Check-in de la mañana registrado correctamente.",
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Error inesperado." };
  }
}

// ---------------------------------------------------------------------------
// Check-in 5:00 PM
// ---------------------------------------------------------------------------
export async function submitCheckInEvening(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const user = await requireUser();

    const totalOperacionesEjecutadas = Number(formData.get("totalOperacionesEjecutadas") || 0);
    const clientesAntiguosActivos = Number(formData.get("clientesAntiguosActivos") || 0);
    const cuadreCajaCustodia = formData.get("cuadreCajaCustodia") === "true";
    const planAccionCuadre = String(formData.get("planAccionCuadre") || "").trim() || null;
    const clientesNuevosRaw = String(formData.get("clientesNuevos") || "[]");
    const evidenciaSivXxi = fileOrNull(formData, "evidenciaSivXxi");

    if (!Number.isFinite(totalOperacionesEjecutadas) || totalOperacionesEjecutadas < 0) {
      return { ok: false, message: "Ingresa un número válido de operaciones ejecutadas." };
    }

    // BLOQUEO: sin evidencia (reporte SIV XXI) no se puede enviar.
    if (!evidenciaSivXxi) {
      return {
        ok: false,
        message: "Envío bloqueado: falta cargar el reporte SIV XXI (PDF/Excel).",
      };
    }

    let clientesNuevos: { nombre: string; rut: string }[] = [];
    try {
      clientesNuevos = JSON.parse(clientesNuevosRaw);
    } catch {
      return { ok: false, message: "El listado de clientes nuevos tiene un formato inválido." };
    }

    // Regla: cuadre negativo exige plan de acción (bloquea si falta).
    let cuadreIncidents;
    try {
      cuadreIncidents = validateCuadreCajaCustodia(cuadreCajaCustodia, planAccionCuadre);
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : "Cuadre inválido." };
    }

    const evidenciaSivXxiUrl = await uploadEvidence(evidenciaSivXxi, `sab/checkin-tarde/${user.id}`);

    const submittedAt = new Date();
    const fecha = new Date();
    fecha.setHours(0, 0, 0, 0);

    const isLate = isLateSubmission(submittedAt, fecha, EVENING_DEADLINE);

    const checkIn = await prisma.checkInEvening.create({
      data: {
        userId: user.id,
        fecha,
        totalOperacionesEjecutadas,
        evidenciaSivXxiUrl,
        clientesNuevosJson: JSON.stringify(clientesNuevos),
        clientesAntiguosActivos,
        cuadreCajaCustodia,
        planAccionCuadre,
        submittedAt,
        isLate,
      },
    });

    const incidents = [...buildCheckInIncidents({ isLate, turno: "TARDE" }), ...cuadreIncidents];
    for (const inc of incidents) {
      await prisma.auditoriaIncidencia.create({
        data: {
          userId: user.id,
          tipo: inc.tipo,
          detalle: inc.detalle,
          reporteId: checkIn.id,
        },
      });
    }

    revalidatePath("/team");
    return {
      ok: true,
      message: isLate
        ? "Check-in registrado, pero fuera de horario (17:00). Se registró una incidencia en Auditoría."
        : "Check-in de la tarde registrado correctamente.",
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Error inesperado." };
  }
}
