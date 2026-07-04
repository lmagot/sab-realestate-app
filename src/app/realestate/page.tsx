import { prisma } from "@/lib/prisma";
import { calculatePropiedadROI } from "@/lib/realestate";
import { getTipoCambioDelDia } from "@/lib/exchangeRate";
import { PropiedadForm } from "./PropiedadForm";
import { TipoCambioCard } from "./TipoCambioCard";

export default async function PortafolioPage() {
  const propiedades = await prisma.propiedad.findMany({ orderBy: { nombre: "asc" } });

  let tipoCambio: Awaited<ReturnType<typeof getTipoCambioDelDia>> | null = null;
  let tipoCambioError: string | null = null;
  try {
    tipoCambio = await getTipoCambioDelDia();
  } catch (err) {
    tipoCambioError = err instanceof Error ? err.message : "No se pudo obtener el tipo de cambio.";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold mb-1">Portafolio de Propiedades</h1>
        <p className="text-slate-500 text-sm">ROI (renta + plusvalía) y zonificación de cada propiedad.</p>
      </div>

      <TipoCambioCard tipoCambio={tipoCambio} error={tipoCambioError} />

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500 border-b border-slate-200">
              <th className="pb-2">Propiedad</th>
              <th className="pb-2">Dirección</th>
              <th className="pb-2">Zonificación</th>
              <th className="pb-2">Valor compra</th>
              <th className="pb-2">Valor actual</th>
              <th className="pb-2">ROI renta anual</th>
              <th className="pb-2">Plusvalía</th>
              <th className="pb-2">ROI total</th>
              <th className="pb-2">Estado</th>
            </tr>
          </thead>
          <tbody>
            {propiedades.map((p) => {
              const roi = calculatePropiedadROI({
                valorCompra: Number(p.valorCompra),
                valorActual: Number(p.valorActual),
                ingresoAnual: Number(p.ingresoAnual),
              });
              return (
                <tr key={p.id} className="border-b border-slate-100">
                  <td className="py-2 font-medium">{p.nombre}</td>
                  <td className="py-2">{p.direccion}</td>
                  <td className="py-2">{p.zonificacion}</td>
                  <td className="py-2">S/ {Number(p.valorCompra).toLocaleString("es-PE")}</td>
                  <td className="py-2">S/ {Number(p.valorActual).toLocaleString("es-PE")}</td>
                  <td className="py-2">{(roi.roiRentaAnual * 100).toFixed(1)}%</td>
                  <td className="py-2">{(roi.plusvaliaPct * 100).toFixed(1)}%</td>
                  <td className="py-2 font-semibold">{(roi.roiTotalPct * 100).toFixed(1)}%</td>
                  <td className="py-2">{p.estado.replace("_", " ")}</td>
                </tr>
              );
            })}
            {propiedades.length === 0 && (
              <tr><td colSpan={9} className="py-6 text-center text-slate-400">Sin propiedades registradas.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <PropiedadForm />
    </div>
  );
}
