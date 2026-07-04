import { prisma } from "@/lib/prisma";
import { getTipoCambioDelDia } from "@/lib/exchangeRate";
import { calcularPrecioM2, calcularOcupacion, calcularCostoOportunidad, type UnidadRentableInput } from "@/lib/rentRoll";
import { TipoCambioCard } from "../TipoCambioCard";
import { UnidadForm } from "./UnidadForm";

const ESTADO_LABEL: Record<string, string> = {
  OCUPADO_EFECTIVO: "Ocupado (efectivo)",
  OCUPADO_TRUEQUE: "Ocupado (trueque)",
  VACANTE: "Vacante",
  USO_PROPIO: "Uso propio",
};

const ESTADO_BADGE: Record<string, string> = {
  OCUPADO_EFECTIVO: "badge-success",
  OCUPADO_TRUEQUE: "badge-warning",
  VACANTE: "badge-danger",
  USO_PROPIO: "badge-warning",
};

const CONTRATO_LABEL: Record<string, string> = {
  VIGENTE: "Vigente",
  POR_ACTUALIZAR: "Por actualizar",
  VENCIDO: "Vencido",
  NO_APLICA: "—",
};

export default async function RentRollPage() {
  const [unidades, propiedades] = await Promise.all([
    prisma.unidadRentable.findMany({ include: { propiedad: true }, orderBy: [{ propiedadId: "asc" }, { codigo: "asc" }] }),
    prisma.propiedad.findMany({ select: { id: true, nombre: true }, orderBy: { nombre: "asc" } }),
  ]);

  let tipoCambio: Awaited<ReturnType<typeof getTipoCambioDelDia>> | null = null;
  let tipoCambioError: string | null = null;
  try {
    tipoCambio = await getTipoCambioDelDia();
  } catch (err) {
    tipoCambioError = err instanceof Error ? err.message : "No se pudo obtener el tipo de cambio.";
  }

  const unidadesInput: UnidadRentableInput[] = unidades.map((u) => ({
    codigo: u.codigo,
    m2: Number(u.m2),
    estado: u.estado,
    ocupanteNombre: u.ocupanteNombre,
    moneda: u.moneda,
    rentaBase: u.rentaBase != null ? Number(u.rentaBase) : null,
  }));

  const ocupacion = calcularOcupacion(unidadesInput);
  const costoOportunidad = tipoCambio ? calcularCostoOportunidad(unidadesInput, tipoCambio) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold mb-1">Rent Roll Maestro</h1>
        <p className="text-slate-500 text-sm">
          Una fila por unidad rentable, sin excepción: ocupada en efectivo, en trueque/canje, vacante, o de uso propio.
        </p>
      </div>

      <TipoCambioCard tipoCambio={tipoCambio} error={tipoCambioError} />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <p className="text-sm text-slate-500">m² totales</p>
          <p className="text-2xl font-semibold mt-1">{ocupacion.totalM2.toLocaleString("es-PE")}</p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-500">Ocupado (efectivo)</p>
          <p className="text-2xl font-semibold mt-1">{(ocupacion.pctPorEstado.OCUPADO_EFECTIVO * 100).toFixed(1)}%</p>
          <p className="text-xs text-slate-400 mt-1">{ocupacion.m2PorEstado.OCUPADO_EFECTIVO} m²</p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-500">Vacante</p>
          <p className="text-2xl font-semibold mt-1">{(ocupacion.pctPorEstado.VACANTE * 100).toFixed(1)}%</p>
          <p className="text-xs text-slate-400 mt-1">{ocupacion.m2PorEstado.VACANTE} m²</p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-500">Uso propio + trueque</p>
          <p className="text-2xl font-semibold mt-1">
            {((ocupacion.pctPorEstado.USO_PROPIO + ocupacion.pctPorEstado.OCUPADO_TRUEQUE) * 100).toFixed(1)}%
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {ocupacion.m2PorEstado.USO_PROPIO + ocupacion.m2PorEstado.OCUPADO_TRUEQUE} m²
          </p>
        </div>
      </div>

      {costoOportunidad && (
        <div className="card">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
            <div>
              <h2 className="font-medium">Costo de oportunidad total</h2>
              <p className="text-xs text-slate-500">
                Uso propio + trueque + vacantes, convertido a US$ con el tipo de cambio del día. Dinero que hoy no pasa
                por caja.
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-semibold text-amber-700">
                US$ {costoOportunidad.totalMensualUsd.toLocaleString("es-PE")}/mes
              </p>
              <p className="text-sm text-slate-500">
                ≈ US$ {costoOportunidad.totalAnualUsd.toLocaleString("es-PE")}/año
              </p>
            </div>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-200">
                <th className="pb-2">Unidad</th>
                <th className="pb-2">Estado</th>
                <th className="pb-2">Ocupante</th>
                <th className="pb-2">m²</th>
                <th className="pb-2">Monto imputado (US$)</th>
              </tr>
            </thead>
            <tbody>
              {costoOportunidad.items.map((i) => (
                <tr key={i.codigo} className="border-b border-slate-100">
                  <td className="py-2 font-medium">{i.codigo}</td>
                  <td className="py-2">
                    <span className={ESTADO_BADGE[i.estado]}>{ESTADO_LABEL[i.estado]}</span>
                  </td>
                  <td className="py-2">{i.ocupanteNombre ?? "—"}</td>
                  <td className="py-2">{i.m2}</td>
                  <td className="py-2">
                    US$ {i.montoUsd.toLocaleString("es-PE")}
                    {i.estimado && <span className="text-amber-600 text-xs ml-1">(estimado)</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {costoOportunidad.huboEstimaciones && (
            <p className="text-xs text-amber-700 mt-3">
              Al menos una unidad no tiene renta/ask registrado, así que se estimó con el $/m² promedio de las
              unidades comparables ocupadas en efectivo del mismo edificio. Carga un ask real para esa unidad para
              afinar el número.
            </p>
          )}
        </div>
      )}

      <div className="card overflow-x-auto">
        <h2 className="font-medium mb-3">Detalle por unidad</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500 border-b border-slate-200">
              <th className="pb-2">Unidad</th>
              <th className="pb-2">Propiedad</th>
              <th className="pb-2">m²</th>
              <th className="pb-2">Estado</th>
              <th className="pb-2">Ocupante</th>
              <th className="pb-2">Renta</th>
              <th className="pb-2">$/m²</th>
              <th className="pb-2">Mantenimiento</th>
              <th className="pb-2">Servicios</th>
              <th className="pb-2">Contrato</th>
              <th className="pb-2">Nota</th>
            </tr>
          </thead>
          <tbody>
            {unidades.map((u) => {
              const precioM2 = calcularPrecioM2({
                codigo: u.codigo,
                m2: Number(u.m2),
                estado: u.estado,
                rentaBase: u.rentaBase != null ? Number(u.rentaBase) : null,
              });
              return (
                <tr key={u.id} className="border-b border-slate-100 align-top">
                  <td className="py-2 font-medium">{u.codigo}</td>
                  <td className="py-2">{u.propiedad.nombre}</td>
                  <td className="py-2">{Number(u.m2)}</td>
                  <td className="py-2">
                    <span className={ESTADO_BADGE[u.estado]}>{ESTADO_LABEL[u.estado]}</span>
                  </td>
                  <td className="py-2">{u.ocupanteNombre ?? "—"}</td>
                  <td className="py-2">
                    {u.rentaBase != null
                      ? `${u.moneda === "SOLES" ? "S/" : "US$"} ${Number(u.rentaBase).toLocaleString("es-PE")}${u.igvIncluido ? " + IGV" : ""}`
                      : "Sin dato"}
                  </td>
                  <td className="py-2">{precioM2 != null ? precioM2.toLocaleString("es-PE") : "—"}</td>
                  <td className="py-2">{u.mantenimiento != null ? Number(u.mantenimiento).toLocaleString("es-PE") : "—"}</td>
                  <td className="py-2">{u.serviciosIncluidos ? "Incluidos" : "Aparte"}</td>
                  <td className="py-2">{CONTRATO_LABEL[u.estadoContrato]}</td>
                  <td className="py-2 max-w-xs text-xs text-slate-500">{u.notas ?? ""}</td>
                </tr>
              );
            })}
            {unidades.length === 0 && (
              <tr><td colSpan={11} className="py-6 text-center text-slate-400">Sin unidades registradas todavía.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <UnidadForm propiedades={propiedades} />
    </div>
  );
}
