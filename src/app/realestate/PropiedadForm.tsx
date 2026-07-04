"use client";

import { useFormState, useFormStatus } from "react-dom";
import { createPropiedad } from "./actions";
import type { ActionState } from "../team/actions";

const initialState: ActionState = { ok: false, message: "" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary">
      {pending ? "Guardando..." : "Agregar propiedad"}
    </button>
  );
}

export function PropiedadForm() {
  const [state, formAction] = useFormState(createPropiedad, initialState);
  return (
    <form action={formAction} className="card space-y-4">
      <h2 className="font-medium">Agregar propiedad al portafolio</h2>
      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label className="label">Nombre</label>
          <input name="nombre" required className="input-field" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Dirección</label>
          <input name="direccion" required className="input-field" />
        </div>
        <div>
          <label className="label">Zonificación</label>
          <input name="zonificacion" required className="input-field" />
        </div>
        <div>
          <label className="label">Valor de compra</label>
          <input type="number" name="valorCompra" min={0} step="0.01" required className="input-field" />
        </div>
        <div>
          <label className="label">Valor actual (opcional)</label>
          <input type="number" name="valorActual" min={0} step="0.01" className="input-field" />
        </div>
        <div>
          <label className="label">Ingreso anual (renta)</label>
          <input type="number" name="ingresoAnual" min={0} step="0.01" className="input-field" />
        </div>
      </div>
      {state.message && <p className={state.ok ? "text-emerald-600 text-sm" : "text-red-600 text-sm"}>{state.message}</p>}
      <SubmitButton />
    </form>
  );
}
