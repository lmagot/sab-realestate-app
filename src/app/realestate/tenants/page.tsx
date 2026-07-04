import { prisma } from "@/lib/prisma";
import { moraSeverity } from "@/lib/realestate";
import { TenantForm } from "./TenantForm";

export default async function TenantsPage() {
  const [inquilinos, propiedades] = await Promise.all([
    prisma.inquilino.findMany({ include: { propiedad: true }, orderBy: { nombre: "asc" } }),
    prisma.propiedad.findMany({ select: { id: true, nombre: true }, orderBy: { nombre: "asc" } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold mb-1">Control de Inquilinos</h1>
        <p className="text-slate-500 text-sm">Canon, mora y estado de facturación por inquilino.</p>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500 border-b border-slate-200">
              <th className="pb-2">Inquilino</th>
              <th className="pb-2">Propiedad</th>
              <th className="pb-2">Canon mensual</th>
              <th className="pb-2">Día vencimiento</th>
              <th className="pb-2">Mora actual</th>
              <th className="pb-2">Severidad</th>
              <th className="pb-2">Facturación</th>
            </tr>
          </thead>
          <tbody>
            {inquilinos.map((t) => {
              const severity = moraSeverity(Number(t.moraActual), Number(t.canonMensual));
              return (
                <tr key={t.id} className="border-b border-slate-100">
                  <td className="py-2 font-medium">{t.nombre}</td>
                  <td className="py-2">{t.propiedad.nombre}</td>
                  <td className="py-2">S/ {Number(t.canonMensual).toLocaleString("es-PE")}</td>
                  <td className="py-2">{t.diaVencimiento}</td>
                  <td className="py-2">S/ {Number(t.moraActual).toLocaleString("es-PE")}</td>
                  <td className="py-2">
                    {severity === "OK" && <span className="badge-success">Al día</span>}
                    {severity === "LEVE" && <span className="badge-warning">Mora leve</span>}
                    {severity === "GRAVE" && <span className="badge-danger">Mora grave</span>}
                  </td>
                  <td className="py-2">
                    {t.facturacionAlDia ? <span className="badge-success">Al día</span> : <span className="badge-danger">Atrasada</span>}
                  </td>
                </tr>
              );
            })}
            {inquilinos.length === 0 && (
              <tr><td colSpan={7} className="py-6 text-center text-slate-400">Sin inquilinos registrados.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <TenantForm propiedades={propiedades} />
    </div>
  );
}
