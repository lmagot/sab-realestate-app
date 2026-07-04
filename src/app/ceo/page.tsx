import { prisma } from "@/lib/prisma";
import { calculateTeamBurnRate } from "@/lib/finance";

function startOfMonth() {
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}
function startOfDay() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
}

export default async function CeoDashboardPage() {
  const [employees, dividendos, transferencias, incidenciasRecientes, equipo, checkinsHoyManana, checkinsHoyTarde] =
    await Promise.all([
      prisma.employee.findMany({ where: { activo: true } }),
      prisma.dividendo.aggregate({ _sum: { monto: true }, where: { fecha: { gte: startOfMonth() } } }),
      prisma.transferenciaSalida.aggregate({ _sum: { monto: true }, where: { fecha: { gte: startOfMonth() } } }),
      prisma.auditoriaIncidencia.findMany({
        where: { fecha: { gte: daysAgo(7) } },
        include: { user: true },
        orderBy: { fecha: "desc" },
        take: 10,
      }),
      prisma.user.findMany({ where: { role: "EQUIPO", active: true } }),
      prisma.checkInMorning.findMany({ where: { fecha: { gte: startOfDay() } } }),
      prisma.checkInEvening.findMany({ where: { fecha: { gte: startOfDay() } } }),
    ]);

  const team = calculateTeamBurnRate(
    employees.map((e) => ({
      nombre: e.nombre,
      sueldoBruto: Number(e.sueldoBruto),
      multiplicador: Number(e.multiplicador),
    }))
  );

  const morningDoneIds = new Set(checkinsHoyManana.map((c) => c.userId));
  const eveningDoneIds = new Set(checkinsHoyTarde.map((c) => c.userId));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold mb-1">Control Financiero</h1>
        <p className="text-slate-500 text-sm">Resumen ejecutivo — {new Date().toLocaleDateString("es-PE", { month: "long", year: "numeric" })}</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <p className="text-sm text-slate-500">Fully Loaded Cost (equipo)</p>
          <p className="text-2xl font-semibold mt-1">S/ {team.totalFullyLoadedCost.toLocaleString("es-PE")}</p>
          <p className="text-xs text-slate-400 mt-1">Burn rate diario: S/ {team.totalBurnRateDiario.toLocaleString("es-PE")}</p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-500">Dividendos pagados (mes)</p>
          <p className="text-2xl font-semibold mt-1">S/ {Number(dividendos._sum.monto ?? 0).toLocaleString("es-PE")}</p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-500">Transferencias de salida (mes)</p>
          <p className="text-2xl font-semibold mt-1">S/ {Number(transferencias._sum.monto ?? 0).toLocaleString("es-PE")}</p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-500">Incidencias (últimos 7 días)</p>
          <p className="text-2xl font-semibold mt-1">{incidenciasRecientes.length}</p>
        </div>
      </div>

      <div className="card">
        <h2 className="font-medium mb-4">Check-ins de hoy</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500 border-b border-slate-200">
              <th className="pb-2">Colaborador</th>
              <th className="pb-2">Check-in 9:00 AM</th>
              <th className="pb-2">Check-in 5:00 PM</th>
            </tr>
          </thead>
          <tbody>
            {equipo.map((u) => (
              <tr key={u.id} className="border-b border-slate-100">
                <td className="py-2">{u.name}</td>
                <td className="py-2">
                  {morningDoneIds.has(u.id) ? (
                    <span className="badge-success">Enviado</span>
                  ) : (
                    <span className="badge-danger">Pendiente</span>
                  )}
                </td>
                <td className="py-2">
                  {eveningDoneIds.has(u.id) ? (
                    <span className="badge-success">Enviado</span>
                  ) : (
                    <span className="badge-danger">Pendiente</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h2 className="font-medium mb-4">Últimas incidencias</h2>
        {incidenciasRecientes.length === 0 ? (
          <p className="text-sm text-slate-500">Sin incidencias en los últimos 7 días.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {incidenciasRecientes.map((inc) => (
              <li key={inc.id} className="flex justify-between border-b border-slate-100 pb-2">
                <span>
                  <strong>{inc.user.name}</strong> — {inc.tipo.replace("_", " ")}: {inc.detalle}
                </span>
                <span className="text-slate-400">{inc.fecha.toLocaleDateString("es-PE")}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
