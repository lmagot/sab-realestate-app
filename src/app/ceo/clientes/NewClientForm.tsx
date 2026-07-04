"use client";

import { useFormState, useFormStatus } from "react-dom";
import { upsertClientRevenue } from "./actions";
import type { ActionState } from "../../team/actions";

const initialState: ActionState = { ok: false, message: "" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary">
      {pending ? "Guardando..." : "Guardar / recalcular Pareto"}
    </button>
  );
}

export function NewClientForm({ defaultMes }: { defaultMes: string }) {
  const [state, formAction] = useFormState(upsertClientRevenue, initialState);

  return (
    <form action={formAction} className="card space-y-4">
      <h2 className="font-medium">Registrar / actualizar revenue mensual de un cliente</h2>
      <div className="grid sm:grid-cols-4 gap-4">
        <div>
          <label className="label">Nombre</label>
          <input name="nombre" required className="input-field" />
        </div>
        <div>
          <label className="label">RUT</label>
          <input name="rut" className="input-field" />
        </div>
        <div>
          <label className="label">Mes (YYYY-MM)</label>
          <input name="mes" required defaultValue={defaultMes} className="input-field" />
        </div>
        <div>
          <label className="label">Revenue mensual</label>
          <input type="number" name="revenueMensual" min={0} step="0.01" required className="input-field" />
        </div>
      </div>
      {state.message && <p className={state.ok ? "text-emerald-600 text-sm" : "text-red-600 text-sm"}>{state.message}</p>}
      <SubmitButton />
    </form>
  );
}
