"use client";

import { useFormState, useFormStatus } from "react-dom";
import { createInfraestructura } from "../actions";
import type { ActionState } from "../../team/actions";

const initialState: ActionState = { ok: false, message: "" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary">
      {pending ? "Guardando..." : "Agregar registro"}
    </button>
  );
}

const TIPOS = [
  { value: "MEDIDOR_LUZ", label: "Medidor de luz" },
  { value: "MEDIDOR_AGUA", label: "Medidor de agua" },
  { value: "MEDIDOR_GAS", label: "Medidor de gas" },
  { value: "PERMISO_MUNICIPAL", label: "Permiso municipal" },
  { value: "OTRO", label: "Otro" },
];

export function InfraForm({ propiedades }: { propiedades: { id: string; nombre: string }[] }) {
  const [state, formAction] = useFormState(createInfraestructura, initialState);
  return (
    <form action={formAction} className="card space-y-4">
      <h2 className="font-medium">Agregar infraestructura técnica</h2>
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
          <label className="label">Tipo</label>
          <select name="tipo" required className="input-field">
            {TIPOS.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Número (medidor/permiso)</label>
          <input name="numero" required className="input-field" />
        </div>
        <div>
          <label className="label">Fecha de vencimiento</label>
          <input type="date" name="fechaVencimiento" className="input-field" />
        </div>
        <div>
          <label className="label">Estado</label>
          <input name="estado" defaultValue="Vigente" className="input-field" />
        </div>
      </div>
      {state.message && <p className={state.ok ? "text-emerald-600 text-sm" : "text-red-600 text-sm"}>{state.message}</p>}
      <SubmitButton />
    </form>
  );
}
