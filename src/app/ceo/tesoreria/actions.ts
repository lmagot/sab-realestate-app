"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { ActionState } from "../../team/actions";

export async function createDividendo(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const session = await getServerSession(authOptions);
    const cliente = String(formData.get("cliente") || "").trim();
    const monto = Number(formData.get("monto"));
    const banco = String(formData.get("banco") || "").trim();
    const via = String(formData.get("via") || "").trim();
    const fechaRaw = String(formData.get("fecha") || "");

    if (!cliente || !monto || monto <= 0 || !banco || !via || !fechaRaw) {
      return { ok: false, message: "Completa todos los campos del dividendo." };
    }

    await prisma.dividendo.create({
      data: {
        cliente,
        monto,
        banco,
        via,
        fecha: new Date(fechaRaw),
        registradoPor: session?.user.name ?? "N/D",
      },
    });

    revalidatePath("/ceo/tesoreria");
    return { ok: true, message: "Dividendo registrado." };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Error al registrar dividendo." };
  }
}

export async function createTransferencia(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const session = await getServerSession(authOptions);
    const destinatario = String(formData.get("destinatario") || "").trim();
    const monto = Number(formData.get("monto"));
    const banco = String(formData.get("banco") || "").trim();
    const razon = String(formData.get("razon") || "").trim();
    const fechaRaw = String(formData.get("fecha") || "");

    if (!destinatario || !monto || monto <= 0 || !banco || !razon || !fechaRaw) {
      return { ok: false, message: "Todos los campos son obligatorios. La razón es obligatoria por política interna." };
    }

    await prisma.transferenciaSalida.create({
      data: {
        destinatario,
        monto,
        banco,
        razon,
        fecha: new Date(fechaRaw),
        registradoPor: session?.user.name ?? "N/D",
      },
    });

    revalidatePath("/ceo/tesoreria");
    return { ok: true, message: "Transferencia registrada." };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Error al registrar transferencia." };
  }
}
