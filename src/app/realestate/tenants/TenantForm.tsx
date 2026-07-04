"use client";

import { useFormState, useFormStatus } from "react-dom";
import { createInquilino } from "../actions";
import type { ActionState } from "../../team/actions";

const initialState: ActionState = { ok: false, message: "" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary">
      {pending ? "Guardando..." : "Agregar inquilino"}
    </button>
  );
}

export function TenantForm({ propiedades }: { propiedades: { id: string; nombre: string }[] }) {
  const [state, formAction] = useFormState(createInquilino, initialState);
  return (
    <form action={formAction} className="card space-y-4">
      <h2 className="font-medium">Agregar inquilino</h2>
      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label className="label">Propiedad</label>
          <select name="propiedadId" required className="input-field">
            <option value="">Selecciona...</option>
            {propiedades.map((p) => (
              <option key={p.id} value={p.id}>{p.nombre}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Nombre del inquilino</label>
          <input name="nombre" required className="input-field" />
        </div>
        <div>
          <label className="label">Canon mensual</label>
          <input type="number" name="canonMensual" min={0} step="0.01" required className="input-field" />
        </div>
        <div>
          <label className="label">Día de vencimiento (1-31)</label>
          <input type="number" name="diaVencimiento" min={1} max={31} required className="input-field" />
        </div>
        <div>
          <label className="label">Mora actual</label>
          <input type="number" name="moraActual" min={0} step="0.01" defaultValue={0} className="input-field" />
        </div>
        <div>
          <label className="label">Facturación al día</label>
          <select name="facturacionAlDia" defaultValue="true" className="input-field">
            <option value="true">Sí</option>
            <option value="false">No</option>
          </select>
        </div>
      </div>
      {state.message && <p className={state.ok ? "text-emerald-600 text-sm" : "text-red-600 text-sm"}>{state.message}</p>}
      <SubmitButton />
    </form>
  );
}
