import { getServerSession } from "next-auth";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SignOutButton } from "@/components/SignOutButton";

export default async function TeamHomePage() {
  const session = await getServerSession(authOptions);
  if (!session) return null;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const [morning, evening] = await Promise.all([
    prisma.checkInMorning.findFirst({
      where: { userId: session.user.id, fecha: { gte: startOfDay, lte: endOfDay } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.checkInEvening.findFirst({
      where: { userId: session.user.id, fecha: { gte: startOfDay, lte: endOfDay } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold">Hola, {session.user.name}</h1>
          <p className="text-slate-500 text-sm">Reportes diarios de operaciones — {new Date().toLocaleDateString("es-PE")}</p>
        </div>
        <SignOutButton />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-medium">Check-in 9:00 AM</h2>
            {morning ? (
              <span className={morning.isLate ? "badge-warning" : "badge-success"}>
                {morning.isLate ? "Enviado (tarde)" : "Enviado"}
              </span>
            ) : (
              <span className="badge-danger">Pendiente</span>
            )}
          </div>
          <p className="text-sm text-slate-500 mb-4">
            Acciones post-5PM de ayer + acciones 8:15–9:00 AM de hoy, con evidencia documental obligatoria.
          </p>
          <Link href="/team/checkin-manana" className="btn-primary">
            {morning ? "Ver / reenviar" : "Completar check-in"}
          </Link>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-medium">Check-in 5:00 PM</h2>
            {evening ? (
              <span className={evening.isLate ? "badge-warning" : "badge-success"}>
                {evening.isLate ? "Enviado (tarde)" : "Enviado"}
              </span>
            ) : (
              <span className="badge-danger">Pendiente</span>
            )}
          </div>
          <p className="text-sm text-slate-500 mb-4">
            Operaciones ejecutadas, reporte SIV XXI, clientes nuevos/antiguos y cuadre de caja/custodia.
          </p>
          <Link href="/team/checkin-tarde" className="btn-primary">
            {evening ? "Ver / reenviar" : "Completar check-in"}
          </Link>
        </div>
      </div>
    </div>
  );
}
