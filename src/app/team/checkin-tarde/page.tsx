"use client";

import { useFormState, useFormStatus } from "react-dom";
import { useState } from "react";
import Link from "next/link";
import { submitCheckInEvening, type ActionState } from "../actions";

const initialState: ActionState = { ok: false, message: "" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary">
      {pending ? "Enviando..." : "Enviar check-in"}
    </button>
  );
}

interface ClienteNuevo {
  nombre: string;
  rut: string;
}

export default function CheckInTardePage() {
  const [state, formAction] = useFormState(submitCheckInEvening, initialState);
  const [clientesNuevos, setClientesNuevos] = useState<ClienteNuevo[]>([{ nombre: "", rut: "" }]);
  const [cuadreOk, setCuadreOk] = useState<"true" | "false">("true");

  function updateCliente(idx: number, field: keyof ClienteNuevo, value: string) {
    setClientesNuevos((prev) => prev.map((c, i) => (i === idx ? { ...c, [field]: value } : c)));
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <Link href="/team" className="text-sm text-brand-600 hover:underline">&larr; Volver</Link>
      <h1 className="text-2xl font-semibold mt-2 mb-1">Check-in 5:00 PM</h1>
      <p className="text-slate-500 text-sm mb-6">
        Este formulario es obligatorio. Si no adjuntas el reporte SIV XXI, el envío quedará bloqueado.
      </p>

      <form action={formAction} className="card space-y-5">
        <div>
          <label className="label">Total de operaciones ejecutadas</label>
          <input type="number" name="totalOperacionesEjecutadas" min={0} required className="input-field" />
        </div>

        <div>
          <label className="label">Reporte SIV XXI (PDF/Excel)</label>
          <input type="file" name="evidenciaSivXxi" required accept=".pdf,.xls,.xlsx,.csv" className="input-field" />
        </div>

        <hr className="border-slate-200" />

        <div>
          <label className="label">Clientes nuevos registrados (Nombre / RUT)</label>
          <div className="space-y-2">
            {clientesNuevos.map((c, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  className="input-field"
                  placeholder="Nombre"
                  value={c.nombre}
                  onChange={(e) => updateCliente(idx, "nombre", e.target.value)}
                />
                <input
                  className="input-field"
                  placeholder="RUT"
                  value={c.rut}
                  onChange={(e) => updateCliente(idx, "rut", e.target.value)}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setClientesNuevos((prev) => prev.filter((_, i) => i !== idx))}
                >
                  Quitar
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="btn-secondary mt-2"
            onClick={() => setClientesNuevos((prev) => [...prev, { nombre: "", rut: "" }])}
          >
            + Agregar cliente nuevo
          </button>
          <input
            type="hidden"
            name="clientesNuevos"
            value={JSON.stringify(clientesNuevos.filter((c) => c.nombre.trim() || c.rut.trim()))}
          />
        </div>

        <div>
          <label className="label">Clientes antiguos activos</label>
          <input type="number" name="clientesAntiguosActivos" min={0} required className="input-field" />
        </div>

        <hr className="border-slate-200" />

        <div>
          <label className="label">¿Cuadre de caja/custodia correcto?</label>
          <div className="flex gap-4 mb-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="cuadreCajaCustodia"
                value="true"
                checked={cuadreOk === "true"}
                onChange={() => setCuadreOk("true")}
              />
              Sí
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="cuadreCajaCustodia"
                value="false"
                checked={cuadreOk === "false"}
                onChange={() => setCuadreOk("false")}
              />
              No
            </label>
          </div>
          {cuadreOk === "false" && (
            <div>
              <label className="label">Plan de acción (obligatorio)</label>
              <textarea name="planAccionCuadre" required rows={3} className="input-field" />
            </div>
          )}
        </div>

        {state.message && (
          <p className={state.ok ? "text-emerald-600 text-sm" : "text-red-600 text-sm"}>{state.message}</p>
        )}

        <SubmitButton />
      </form>
    </div>
  );
}
