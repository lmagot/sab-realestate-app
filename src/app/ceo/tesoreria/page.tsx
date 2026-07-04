import { prisma } from "@/lib/prisma";
import { DividendoForm, TransferenciaForm } from "./TesoreriaForms";

export default async function TesoreriaPage() {
  const [dividendos, transferencias] = await Promise.all([
    prisma.dividendo.findMany({ orderBy: { fecha: "desc" }, take: 20 }),
    prisma.transferenciaSalida.findMany({ orderBy: { fecha: "desc" }, take: 20 }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold mb-1">Tesorería</h1>
        <p className="text-slate-500 text-sm">Dividendos pagados y transferencias de salida.</p>
      </div>

      <section className="space-y-4">
        <div className="card overflow-x-auto">
          <h2 className="font-medium mb-3">Dividendos pagados</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-200">
                <th className="pb-2">Cliente</th>
                <th className="pb-2">Monto</th>
                <th className="pb-2">Banco</th>
                <th className="pb-2">Vía</th>
                <th className="pb-2">Fecha</th>
                <th className="pb-2">Registrado por</th>
              </tr>
            </thead>
            <tbody>
              {dividendos.map((d) => (
                <tr key={d.id} className="border-b border-slate-100">
                  <td className="py-2">{d.cliente}</td>
                  <td className="py-2">S/ {Number(d.monto).toLocaleString("es-PE")}</td>
                  <td className="py-2">{d.banco}</td>
                  <td className="py-2">{d.via}</td>
                  <td className="py-2">{d.fecha.toLocaleDateString("es-PE")}</td>
                  <td className="py-2">{d.registradoPor}</td>
                </tr>
              ))}
              {dividendos.length === 0 && (
                <tr><td colSpan={6} className="py-4 text-center text-slate-400">Sin registros.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <DividendoForm />
      </section>

      <section className="space-y-4">
        <div className="card overflow-x-auto">
          <h2 className="font-medium mb-3">Transferencias de salida</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-200">
                <th className="pb-2">Destinatario</th>
                <th className="pb-2">Monto</th>
                <th className="pb-2">Banco</th>
                <th className="pb-2">Razón</th>
                <th className="pb-2">Fecha</th>
                <th className="pb-2">Registrado por</th>
              </tr>
            </thead>
            <tbody>
              {transferencias.map((t) => (
                <tr key={t.id} className="border-b border-slate-100">
                  <td className="py-2">{t.destinatario}</td>
                  <td className="py-2">S/ {Number(t.monto).toLocaleString("es-PE")}</td>
                  <td className="py-2">{t.banco}</td>
                  <td className="py-2">{t.razon}</td>
                  <td className="py-2">{t.fecha.toLocaleDateString("es-PE")}</td>
                  <td className="py-2">{t.registradoPor}</td>
                </tr>
              ))}
              {transferencias.length === 0 && (
                <tr><td colSpan={6} className="py-4 text-center text-slate-400">Sin registros.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <TransferenciaForm />
      </section>
    </div>
  );
}
