import { prisma } from "@/lib/prisma";

export default async function AuditoriaPage() {
  const incidencias = await prisma.auditoriaIncidencia.findMany({
    include: { user: true },
    orderBy: { fecha: "desc" },
    take: 100,
  });

  const porTipo = incidencias.reduce<Record<string, number>>((acc, i) => {
    acc[i.tipo] = (acc[i.tipo] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold mb-1">Auditoría de Incidencias</h1>
        <p className="text-slate-500 text-sm">
          Registro automático de faltas: check-ins fuera de hora o cuadres de caja/custodia negativos.
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="card">
          <p className="text-sm text-slate-500">Check-ins tarde</p>
          <p className="text-2xl font-semibold mt-1">{porTipo["CHECKIN_TARDE"] ?? 0}</p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-500">Sin evidencia</p>
          <p className="text-2xl font-semibold mt-1">{porTipo["SIN_EVIDENCIA"] ?? 0}</p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-500">Cuadre negativo</p>
          <p className="text-2xl font-semibold mt-1">{porTipo["CUADRE_NEGATIVO"] ?? 0}</p>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500 border-b border-slate-200">
              <th className="pb-2">Fecha</th>
              <th className="pb-2">Colaborador</th>
              <th className="pb-2">Tipo</th>
              <th className="pb-2">Detalle</th>
            </tr>
          </thead>
          <tbody>
            {incidencias.map((i) => (
              <tr key={i.id} className="border-b border-slate-100">
                <td className="py-2">{i.fecha.toLocaleString("es-PE")}</td>
                <td className="py-2">{i.user.name}</td>
                <td className="py-2">
                  <span className={i.tipo === "CUADRE_NEGATIVO" ? "badge-danger" : "badge-warning"}>
                    {i.tipo.replace("_", " ")}
                  </span>
                </td>
                <td className="py-2">{i.detalle}</td>
              </tr>
            ))}
            {incidencias.length === 0 && (
              <tr><td colSpan={4} className="py-6 text-center text-slate-400">Sin incidencias registradas.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
