import { prisma } from "@/lib/prisma";
import { InfraForm } from "./InfraForm";

export default async function InfrastructurePage() {
  const [registros, propiedades] = await Promise.all([
    prisma.infraestructuraTecnica.findMany({ include: { propiedad: true }, orderBy: { createdAt: "desc" } }),
    prisma.propiedad.findMany({ select: { id: true, nombre: true }, orderBy: { nombre: "asc" } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold mb-1">Infraestructura Técnica</h1>
        <p className="text-slate-500 text-sm">Medidores y permisos municipales por propiedad.</p>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500 border-b border-slate-200">
              <th className="pb-2">Propiedad</th>
              <th className="pb-2">Tipo</th>
              <th className="pb-2">Número</th>
              <th className="pb-2">Vencimiento</th>
              <th className="pb-2">Estado</th>
            </tr>
          </thead>
          <tbody>
            {registros.map((r) => (
              <tr key={r.id} className="border-b border-slate-100">
                <td className="py-2 font-medium">{r.propiedad.nombre}</td>
                <td className="py-2">{r.tipo.replace("_", " ")}</td>
                <td className="py-2">{r.numero}</td>
                <td className="py-2">{r.fechaVencimiento ? r.fechaVencimiento.toLocaleDateString("es-PE") : "—"}</td>
                <td className="py-2">{r.estado}</td>
              </tr>
            ))}
            {registros.length === 0 && (
              <tr><td colSpan={5} className="py-6 text-center text-slate-400">Sin registros de infraestructura.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <InfraForm propiedades={propiedades} />
    </div>
  );
}
