"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { DEFAULT_MULTIPLICADOR } from "@/lib/finance";
import type { ActionState } from "../../team/actions";

export async function createEmployee(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const nombre = String(formData.get("nombre") || "").trim();
    const cargo = String(formData.get("cargo") || "").trim() || null;
    const sueldoBruto = Number(formData.get("sueldoBruto"));
    const multiplicador = Number(formData.get("multiplicador")) || DEFAULT_MULTIPLICADOR;
    const fechaIngresoRaw = String(formData.get("fechaIngreso") || "");

    if (!nombre || !sueldoBruto || sueldoBruto <= 0 || !fechaIngresoRaw) {
      return { ok: false, message: "Completa nombre, sueldo bruto y fecha de ingreso." };
    }

    await prisma.employee.create({
      data: {
        nombre,
        cargo,
        sueldoBruto,
        multiplicador,
        fechaIngreso: new Date(fechaIngresoRaw),
      },
    });

    revalidatePath("/ceo/empleados");
    return { ok: true, message: `Empleado ${nombre} agregado.` };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Error al crear empleado." };
  }
}

export async function toggleEmployeeActivo(id: string, activo: boolean) {
  await prisma.employee.update({ where: { id }, data: { activo } });
  revalidatePath("/ceo/empleados");
}
