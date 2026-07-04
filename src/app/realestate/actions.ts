"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { ActionState } from "../team/actions";

export async function createPropiedad(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const nombre = String(formData.get("nombre") || "").trim();
    const direccion = String(formData.get("direccion") || "").trim();
    const zonificacion = String(formData.get("zonificacion") || "").trim();
    const valorCompra = Number(formData.get("valorCompra"));
    const valorActual = Number(formData.get("valorActual"));
    const ingresoAnual = Number(formData.get("ingresoAnual")) || 0;

    if (!nombre || !direccion || !zonificacion || !valorCompra) {
      return { ok: false, message: "Completa nombre, dirección, zonificación y valor de compra." };
    }

    await prisma.propiedad.create({
      data: { nombre, direccion, zonificacion, valorCompra, valorActual: valorActual || valorCompra, ingresoAnual },
    });

    revalidatePath("/realestate");
    return { ok: true, message: `Propiedad ${nombre} agregada al portafolio.` };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Error al crear la propiedad." };
  }
}

export async function createInquilino(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const propiedadId = String(formData.get("propiedadId") || "");
    const nombre = String(formData.get("nombre") || "").trim();
    const canonMensual = Number(formData.get("canonMensual"));
    const diaVencimiento = Number(formData.get("diaVencimiento"));
    const moraActual = Number(formData.get("moraActual")) || 0;
    const facturacionAlDia = formData.get("facturacionAlDia") === "true";

    if (!propiedadId || !nombre || !canonMensual || !diaVencimiento) {
      return { ok: false, message: "Completa propiedad, nombre, canon mensual y día de vencimiento." };
    }

    await prisma.inquilino.create({
      data: { propiedadId, nombre, canonMensual, diaVencimiento, moraActual, facturacionAlDia },
    });

    revalidatePath("/realestate/tenants");
    return { ok: true, message: `Inquilino ${nombre} agregado.` };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Error al crear el inquilino." };
  }
}

export async function createInfraestructura(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const propiedadId = String(formData.get("propiedadId") || "");
    const tipo = String(formData.get("tipo") || "") as
      | "MEDIDOR_LUZ"
      | "MEDIDOR_AGUA"
      | "MEDIDOR_GAS"
      | "PERMISO_MUNICIPAL"
      | "OTRO";
    const numero = String(formData.get("numero") || "").trim();
    const fechaVencimientoRaw = String(formData.get("fechaVencimiento") || "");
    const estado = String(formData.get("estado") || "Vigente").trim();

    if (!propiedadId || !tipo || !numero) {
      return { ok: false, message: "Completa propiedad, tipo y número." };
    }

    await prisma.infraestructuraTecnica.create({
      data: {
        propiedadId,
        tipo,
        numero,
        estado,
        fechaVencimiento: fechaVencimientoRaw ? new Date(fechaVencimientoRaw) : null,
      },
    });

    revalidatePath("/realestate/infrastructure");
    return { ok: true, message: "Registro de infraestructura técnica agregado." };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Error al crear el registro." };
  }
}

export async function upsertUnidadRentable(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const propiedadId = String(formData.get("propiedadId") || "");
    const codigo = String(formData.get("codigo") || "").trim();
    const m2 = Number(formData.get("m2"));
    const estado = String(formData.get("estado") || "") as
      | "OCUPADO_EFECTIVO"
      | "OCUPADO_TRUEQUE"
      | "VACANTE"
      | "USO_PROPIO";
    const ocupanteNombre = String(formData.get("ocupanteNombre") || "").trim() || null;
    const ocupanteRuc = String(formData.get("ocupanteRuc") || "").trim() || null;
    const monedaRaw = String(formData.get("moneda") || "");
    const moneda = monedaRaw === "SOLES" || monedaRaw === "DOLARES" ? monedaRaw : null;
    const rentaBaseRaw = formData.get("rentaBase");
    const rentaBase = rentaBaseRaw && String(rentaBaseRaw).trim() !== "" ? Number(rentaBaseRaw) : null;
    const igvIncluido = formData.get("igvIncluido") === "true";
    const mantenimientoRaw = formData.get("mantenimiento");
    const mantenimiento = mantenimientoRaw && String(mantenimientoRaw).trim() !== "" ? Number(mantenimientoRaw) : null;
    const serviciosIncluidos = formData.get("serviciosIncluidos") === "true";
    const fechaInicioRaw = String(formData.get("fechaInicioContrato") || "");
    const fechaFinRaw = String(formData.get("fechaFinContrato") || "");
    const estadoContrato = String(formData.get("estadoContrato") || "NO_APLICA") as
      | "VIGENTE"
      | "POR_ACTUALIZAR"
      | "VENCIDO"
      | "NO_APLICA";
    const notas = String(formData.get("notas") || "").trim() || null;

    if (!propiedadId || !codigo || !m2 || m2 <= 0 || !estado) {
      return { ok: false, message: "Completa propiedad, código de unidad, m² y estado." };
    }
    if ((estado === "OCUPADO_EFECTIVO" || estado === "OCUPADO_TRUEQUE") && !ocupanteNombre) {
      return { ok: false, message: "Las unidades ocupadas (efectivo o trueque) necesitan el nombre del ocupante." };
    }

    await prisma.unidadRentable.upsert({
      where: { propiedadId_codigo: { propiedadId, codigo } },
      update: {
        m2,
        estado,
        ocupanteNombre,
        ocupanteRuc,
        moneda,
        rentaBase,
        igvIncluido,
        mantenimiento,
        serviciosIncluidos,
        fechaInicioContrato: fechaInicioRaw ? new Date(fechaInicioRaw) : null,
        fechaFinContrato: fechaFinRaw ? new Date(fechaFinRaw) : null,
        estadoContrato,
        notas,
      },
      create: {
        propiedadId,
        codigo,
        m2,
        estado,
        ocupanteNombre,
        ocupanteRuc,
        moneda,
        rentaBase,
        igvIncluido,
        mantenimiento,
        serviciosIncluidos,
        fechaInicioContrato: fechaInicioRaw ? new Date(fechaInicioRaw) : null,
        fechaFinContrato: fechaFinRaw ? new Date(fechaFinRaw) : null,
        estadoContrato,
        notas,
      },
    });

    revalidatePath("/realestate/rentroll");
    return { ok: true, message: `Unidad ${codigo} guardada en el rent roll.` };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Error al guardar la unidad." };
  }
}
