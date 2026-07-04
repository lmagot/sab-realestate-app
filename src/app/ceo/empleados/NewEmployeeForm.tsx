"use client";

import { useFormState, useFormStatus } from "react-dom";
import { createEmployee } from "./actions";
import type { ActionState } from "../../team/actions";

const initialState: ActionState = { ok: false, message: "" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary">
      {pending ? "Guardando..." : "Agregar empleado"}
    </button>
  );
}

export function NewEmployeeForm() {
  const [state, formAction] = useFormState(createEmployee, initialState);

  return (
    <form action={formAction} className="card space-y-4">
      <h2 className="font-medium">Agregar empleado</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="label">Nombre</label>
          <input name="nombre" required className="input-field" />
        </div>
        <div>
          <label className="label">Cargo</label>
          <input name="cargo" className="input-field" />
        </div>
        <div>
          <label className="label">Sueldo bruto (mensual)</label>
          <input type="number" name="sueldoBruto" min={0} step="0.01" required className="input-field" />
        </div>
        <div>
          <label className="label">Multiplicador (default 1.45)</label>
          <input type="number" name="multiplicador" step="0.01" defaultValue={1.45} className="input-field" />
        </div>
        <div>
          <label className="label">Fecha de ingreso</label>
          <input type="date" name="fechaIngreso" required className="input-field" />
        </div>
      </div>
      {state.message && <p className={state.ok ? "text-emerald-600 text-sm" : "text-red-600 text-sm"}>{state.message}</p>}
      <SubmitButton />
    </form>
  );
}
