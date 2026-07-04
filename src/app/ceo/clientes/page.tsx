import { prisma } from "@/lib/prisma";
import { analyzePareto } from "@/lib/pareto";
import { NewClientForm } from "./NewClientForm";

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default async function ClientesPage({
  searchParams,
}: {
  searchParams: { mes?: string };
}) {
  const mes = searchParams.mes || currentMonth();
  const clients = await prisma.client.findMany({ where: { mes } });

  const analysis = analyzePareto(
    mes,
    clients.map((c) => ({ id: c.id, nombre: c.nombre, revenueMensual: Number(c.revenueMensual) }))
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold mb-1">Inteligencia Comercial — Análisis de Pareto</h1>
        <p className="text-slate-500 text-sm">
          Clientes que concentran el 80% del revenue mensual, calculado automáticamente.
        </p>
      </div>

      <form method="get" className="flex items-center gap-2">
        <label className="label mb-0">Mes:</label>
        <input type="text" name="mes" defaultValue={mes} className="input-field w-40" placeholder="YYYY-MM" />
        <button type="submit" className="btn-secondary">Ver mes</button>
      </form>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="card">
          <p className="text-sm text-slate-500">Revenue total del mes</p>
          <p className="text-2xl font-semibold mt-1">S/ {analysis.totalRevenue.toLocaleString("es-PE")}</p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-500">Clientes &quot;ballena&quot; (Top)</p>
          <p className="text-2xl font-semibold mt-1">
            {analysis.resumen.clientesTopCount} / {analysis.totalClientes}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            = {(analysis.resumen.clientesTopPctDeBase * 100).toFixed(1)}% de la base de clientes
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-500">% del revenue que generan</p>
          <p className="text-2xl font-semibold mt-1">{(analysis.resumen.revenueTopPct * 100).toFixed(1)}%</p>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500 border-b border-slate-200">
              <th className="pb-2">#</th>
              <th className="pb-2">Cliente</th>
              <th className="pb-2">Revenue</th>
              <th className="pb-2">% del total</th>
              <th className="pb-2">% acumulado</th>
              <th className="pb-2">Clasificación</th>
            </tr>
          </thead>
          <tbody>
            {analysis.ranking.map((c) => (
              <tr key={c.nombre} className="border-b border-slate-100">
                <td className="py-2">{c.rank}</td>
                <td className="py-2 font-medium">{c.nombre}</td>
                <td className="py-2">S/ {c.revenueMensual.toLocaleString("es-PE")}</td>
                <td className="py-2">{(c.revenuePct * 100).toFixed(1)}%</td>
                <td className="py-2">{(c.cumulativePct * 100).toFixed(1)}%</td>
                <td className="py-2">
                  {c.esTop20 ? (
                    <span className="badge-success">Top 20% (ballena)</span>
                  ) : (
                    <span className="badge-warning">Cliente marginal</span>
                  )}
                </td>
              </tr>
            ))}
            {analysis.ranking.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-400">
                  Sin datos de clientes para {mes}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <NewClientForm defaultMes={mes} />
    </div>
  );
}
