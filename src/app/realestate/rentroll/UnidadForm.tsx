"use client";

import { useFormState, useFormStatus } from "react-dom";
import { useState } from "react";
import { upsertUnidadRentable } from "../actions";
import type { ActionState } from "../../team/actions";

const initialState: ActionState = { ok: false, message: "" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary">
      {pending ? "Guardando..." : "Guardar unidad"}
    </button>
  );
}

const ESTADOS = [
  { value: "OCUPADO_EFECTIVO", label: "Ocupado (efectivo)" },
  { value: "OCUPADO_TRUEQUE", label: "Ocupado (trueque/canje)" },
  { value: "VACANTE", label: "Vacante" },
  { value: "USO_PROPIO", label: "Uso propio" },
];

export function UnidadForm({ propiedades }: { propiedades: { id: string; nombre: string }[] }) {
  const [state, formAction] = useFormState(upsertUnidadRentable, initialState);
  const [estado, setEstado] = useState("OCUPADO_EFECTIVO");
  const ocupaNecesitaNombre = estado === "OCUPADO_EFECTIVO" || estado === "OCUPADO_TRUEQUE";

  return (
    <form action={formAction} className="card space-y-4">
      <h2 className="font-medium">Agregar / actualizar unidad del rent roll</h2>
      <p className="text-xs text-slate-500">
        Usa el mismo código para actualizar una unidad existente en la misma propiedad (ej. volver a guardar &quot;404&quot; la
        sobrescribe en vez de duplicarla).
      </p>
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
          <label className="label">Código de unidad (piso/oficina)</label>
          <input name="codigo" required placeholder="ej. 404, 601/602, Piso 2" className="input-field" />
        </div>
        <div>
          <label className="label">m²</label>
          <input type="number" name="m2" min={0} step="0.01" required className="input-field" />
        </div>
        <div>
          <label className="label">Estado</label>
          <select name="estado" required className="input-field" value={estado} onChange={(e) => setEstado(e.target.value)}>
            {ESTADOS.map((e) => (
              <option key={e.value} value={e.value}>{e.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Ocupante {ocupaNecesitaNombre && "(obligatorio)"}</label>
          <input name="ocupanteNombre" required={ocupaNecesitaNombre} className="input-field" />
        </div>
        <div>
          <label className="label">RUC del ocupante</label>
          <input name="ocupanteRuc" className="input-field" />
        </div>
        <div>
          <label className="label">Moneda</label>
          <select name="moneda" defaultValue="DOLARES" className="input-field">
            <option value="DOLARES">Dólares</option>
            <option value="SOLES">Soles</option>
          </select>
        </div>
        <div>
          <label className="label">Renta base (o imputada / ask si aplica)</label>
          <input type="number" name="rentaBase" min={0} step="0.01" className="input-field" />
        </div>
        <div>
          <label className="label">¿IGV incluido?</label>
          <select name="igvIncluido" defaultValue="false" className="input-field">
            <option value="false">No</option>
            <option value="true">Sí</option>
          </select>
        </div>
        <div>
          <label className="label">Mantenimiento (línea separada, opcional)</label>
          <input type="number" name="mantenimiento" min={0} step="0.01" className="input-field" />
        </div>
        <div>
          <label className="label">¿Servicios (agua/luz) incluidos?</label>
          <select name="serviciosIncluidos" defaultValue="false" className="input-field">
            <option value="false">No, aparte</option>
            <option value="true">Sí, incluidos</option>
          </select>
        </div>
        <div>
          <label className="label">Estado del contrato</label>
          <select name="estadoContrato" defaultValue="NO_APLICA" className="input-field">
            <option value="VIGENTE">Vigente</option>
            <option value="POR_ACTUALIZAR">Por actualizar</option>
            <option value="VENCIDO">Vencido</option>
            <option value="NO_APLICA">No aplica (vacante/uso propio)</option>
          </select>
        </div>
        <div>
          <label className="label">Inicio de contrato</label>
          <input type="date" name="fechaInicioContrato" className="input-field" />
        </div>
        <div>
          <label className="label">Fin de contrato</label>
          <input type="date" name="fechaFinContrato" className="input-field" />
        </div>
        <div className="sm:col-span-3">
          <label className="label">Notas</label>
          <textarea name="notas" rows={2} className="input-field" />
        </div>
      </div>
      {state.message && <p className={state.ok ? "text-emerald-600 text-sm" : "text-red-600 text-sm"}>{state.message}</p>}
      <SubmitButton />
    </form>
  );
}
