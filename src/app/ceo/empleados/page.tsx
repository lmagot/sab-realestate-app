import { prisma } from "@/lib/prisma";
import { calculateEmployeeCostBreakdown } from "@/lib/finance";
import { NewEmployeeForm } from "./NewEmployeeForm";

export default async function EmpleadosPage() {
  const employees = await prisma.employee.findMany({ orderBy: { nombre: "asc" } });

  const breakdown = employees.map((e) =>
    calculateEmployeeCostBreakdown({
      nombre: e.nombre,
      sueldoBruto: Number(e.sueldoBruto),
      multiplicador: Number(e.multiplicador),
    })
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold mb-1">Auditoría de Costos de Empleados</h1>
        <p className="text-slate-500 text-sm">
          Fully Loaded Cost = Sueldo Bruto × Multiplicador (cargas sociales + provisiones legales).
        </p>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500 border-b border-slate-200">
              <th className="pb-2">Nombre</th>
              <th className="pb-2">Sueldo Bruto</th>
              <th className="pb-2">Multiplicador</th>
              <th className="pb-2">Prov. Gratificación</th>
              <th className="pb-2">Prov. CTS</th>
              <th className="pb-2">Cargas Sociales</th>
              <th className="pb-2">Fully Loaded Cost</th>
              <th className="pb-2">Burn Rate Diario</th>
            </tr>
          </thead>
          <tbody>
            {breakdown.map((b) => (
              <tr key={b.nombre} className="border-b border-slate-100">
                <td className="py-2 font-medium">{b.nombre}</td>
                <td className="py-2">S/ {b.sueldoBruto.toLocaleString("es-PE")}</td>
                <td className="py-2">{b.multiplicador}x</td>
                <td className="py-2">S/ {b.provisionGratificacion.toLocaleString("es-PE")}</td>
                <td className="py-2">S/ {b.provisionCTS.toLocaleString("es-PE")}</td>
                <td className="py-2">S/ {b.cargasSociales.toLocaleString("es-PE")}</td>
                <td className="py-2 font-semibold">S/ {b.fullyLoadedCost.toLocaleString("es-PE")}</td>
                <td className="py-2">S/ {b.burnRateDiario.toLocaleString("es-PE")}</td>
              </tr>
            ))}
            {breakdown.length === 0 && (
              <tr>
                <td colSpan={8} className="py-6 text-center text-slate-400">
                  Aún no hay empleados registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <NewEmployeeForm />
    </div>
  );
}
