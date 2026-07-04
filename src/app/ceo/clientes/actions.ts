"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { analyzePareto } from "@/lib/pareto";
import type { ActionState } from "../../team/actions";

export async function upsertClientRevenue(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const nombre = String(formData.get("nombre") || "").trim();
    const rut = String(formData.get("rut") || "").trim() || null;
    const mes = String(formData.get("mes") || "").trim(); // "YYYY-MM"
    const revenueMensual = Number(formData.get("revenueMensual"));

    if (!nombre || !mes || !revenueMensual || revenueMensual < 0) {
      return { ok: false, message: "Completa nombre, mes (YYYY-MM) y revenue mensual." };
    }

    await prisma.client.upsert({
      where: { nombre_mes: { nombre, mes } },
      update: { revenueMensual, rut },
      create: { nombre, rut, mes, revenueMensual },
    });

    await recomputeParetoForMonth(mes);

    revalidatePath("/ceo/clientes");
    return { ok: true, message: `Revenue de ${nombre} para ${mes} guardado. Pareto recalculado.` };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Error al guardar el cliente." };
  }
}

/**
 * Recalcula el análisis de Pareto (80/20) para un mes y persiste la
 * bandera esTop20 en cada cliente.
 */
export async function recomputeParetoForMonth(mes: string) {
  const clients = await prisma.client.findMany({ where: { mes } });
  const analysis = analyzePareto(
    mes,
    clients.map((c) => ({ id: c.id, nombre: c.nombre, revenueMensual: Number(c.revenueMensual) }))
  );

  await Promise.all(
    analysis.ranking.map((r) =>
      prisma.client.update({ where: { id: r.id }, data: { esTop20: r.esTop20 } })
    )
  );

  return analysis;
}
