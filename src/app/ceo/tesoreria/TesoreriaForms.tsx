"use client";

import { useFormState, useFormStatus } from "react-dom";
import { createDividendo, createTransferencia } from "./actions";
import type { ActionState } from "../../team/actions";

const initialState: ActionState = { ok: false, message: "" };

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary">
      {pending ? "Guardando..." : label}
    </button>
  );
}

export function DividendoForm() {
  const [state, formAction] = useFormState(createDividendo, initialState);
  return (
    <form action={formAction} className="card space-y-4">
      <h2 className="font-medium">Registrar dividendo pagado</h2>
      <div className="grid sm:grid-cols-4 gap-4">
        <div>
          <label className="label">Cliente</label>
          <input name="cliente" required className="input-field" />
        </div>
        <div>
          <label className="label">Monto</label>
          <input type="number" name="monto" min={0} step="0.01" required className="input-field" />
        </div>
        <div>
          <label className="label">Banco</label>
          <input name="banco" required className="input-field" />
        </div>
        <div>
          <label className="label">Vía</label>
          <input name="via" placeholder="Transferencia, cheque..." required className="input-field" />
        </div>
        <div>
          <label className="label">Fecha</label>
          <input type="date" name="fecha" required className="input-field" />
        </div>
      </div>
      {state.message && <p className={state.ok ? "text-emerald-600 text-sm" : "text-red-600 text-sm"}>{state.message}</p>}
      <SubmitButton label="Registrar dividendo" />
    </form>
  );
}

export function TransferenciaForm() {
  const [state, formAction] = useFormState(createTransferencia, initialState);
  return (
    <form action={formAction} className="card space-y-4">
      <h2 className="font-medium">Registrar transferencia de salida</h2>
      <div className="grid sm:grid-cols-4 gap-4">
        <div>
          <label className="label">Destinatario</label>
          <input name="destinatario" required className="input-field" />
        </div>
        <div>
          <label className="label">Monto</label>
          <input type="number" name="monto" min={0} step="0.01" required className="input-field" />
        </div>
        <div>
          <label className="label">Banco</label>
          <input name="banco" required className="input-field" />
        </div>
        <div>
          <label className="label">Fecha</label>
          <input type="date" name="fecha" required className="input-field" />
        </div>
        <div className="sm:col-span-4">
          <label className="label">Razón (obligatoria)</label>
          <textarea name="razon" required rows={2} className="input-field" />
        </div>
      </div>
      {state.message && <p className={state.ok ? "text-emerald-600 text-sm" : "text-red-600 text-sm"}>{state.message}</p>}
      <SubmitButton label="Registrar transferencia" />
    </form>
  );
}
