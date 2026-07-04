"use client";

import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { submitCheckInMorning, type ActionState } from "../actions";

const initialState: ActionState = { ok: false, message: "" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary">
      {pending ? "Enviando..." : "Enviar check-in"}
    </button>
  );
}

export default function CheckInMananaPage() {
  const [state, formAction] = useFormState(submitCheckInMorning, initialState);

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <Link href="/team" className="text-sm text-brand-600 hover:underline">&larr; Volver</Link>
      <h1 className="text-2xl font-semibold mt-2 mb-1">Check-in 9:00 AM</h1>
      <p className="text-slate-500 text-sm mb-6">
        Este formulario es obligatorio. Si no adjuntas la evidencia documental, el envío quedará bloqueado.
      </p>

      <form action={formAction} className="card space-y-5">
        <div>
          <label className="label">Acciones post-5PM de ayer</label>
          <textarea name="accionesPost5pmAyer" required rows={3} className="input-field" />
        </div>
        <div>
          <label className="label">Evidencia documental (PDF/Excel) — post-5PM de ayer</label>
          <input type="file" name="evidenciaPost5pm" required accept=".pdf,.xls,.xlsx,.csv" className="input-field" />
        </div>

        <hr className="border-slate-200" />

        <div>
          <label className="label">Acciones 8:15–9:00 AM de hoy</label>
          <textarea name="acciones815a9amHoy" required rows={3} className="input-field" />
        </div>
        <div>
          <label className="label">Evidencia documental (PDF/Excel) — 8:15–9:00 AM de hoy</label>
          <input type="file" name="evidencia815a9am" required accept=".pdf,.xls,.xlsx,.csv" className="input-field" />
        </div>

        {state.message && (
          <p className={state.ok ? "text-emerald-600 text-sm" : "text-red-600 text-sm"}>{state.message}</p>
        )}

        <SubmitButton />
      </form>
    </div>
  );
}
