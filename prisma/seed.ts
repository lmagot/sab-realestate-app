import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("CambiaEsto123!", 10);

  const lucia = await prisma.user.upsert({
    where: { email: "lucia@sab.pe" },
    update: {},
    create: { name: "Lucia", email: "lucia@sab.pe", passwordHash, role: Role.CEO },
  });

  const miguel = await prisma.user.upsert({
    where: { email: "miguel@sab.pe" },
    update: {},
    create: { name: "Miguel", email: "miguel@sab.pe", passwordHash, role: Role.EQUIPO },
  });

  const haydee = await prisma.user.upsert({
    where: { email: "haydee@sab.pe" },
    update: {},
    create: { name: "Haydee", email: "haydee@sab.pe", passwordHash, role: Role.EQUIPO },
  });

  const justina = await prisma.user.upsert({
    where: { email: "justina@sab.pe" },
    update: {},
    create: { name: "Justina", email: "justina@sab.pe", passwordHash, role: Role.EQUIPO },
  });

  await prisma.employee.upsert({
    where: { userId: miguel.id },
    update: {},
    create: { userId: miguel.id, nombre: "Miguel", cargo: "Agente SAB", sueldoBruto: 3000, fechaIngreso: new Date("2023-01-15") },
  });
  await prisma.employee.upsert({
    where: { userId: haydee.id },
    update: {},
    create: { userId: haydee.id, nombre: "Haydee", cargo: "Agente SAB", sueldoBruto: 2500, fechaIngreso: new Date("2022-06-01") },
  });
  await prisma.employee.upsert({
    where: { userId: justina.id },
    update: {},
    create: { userId: justina.id, nombre: "Justina", cargo: "Operaciones", sueldoBruto: 2800, fechaIngreso: new Date("2024-03-10") },
  });

  const mes = new Date().toISOString().slice(0, 7);
  const clientesSeed = [
    { nombre: "Cliente Ballena A", rut: "76.111.222-3", revenueMensual: 5000 },
    { nombre: "Cliente Ballena B", rut: "76.222.333-4", revenueMensual: 3200 },
    { nombre: "Cliente Regular C", rut: "76.333.444-5", revenueMensual: 600 },
    { nombre: "Cliente Regular D", rut: "76.444.555-6", revenueMensual: 400 },
    { nombre: "Cliente Marginal E", rut: "76.555.666-7", revenueMensual: 120 },
  ];
  for (const c of clientesSeed) {
    await prisma.client.upsert({
      where: { nombre_mes: { nombre: c.nombre, mes } },
      update: {},
      create: { ...c, mes },
    });
  }

  // Edificio Magot (Comandante Espinar 560) — valor en libros según balance
  // "Propiedad de Inversión" de la SAB al 31/12/2025 (S/ 6,039,529, sin deuda
  // asociada). ingresoAnual se recalcula con el ingreso real de caja
  // (Ocupado-Efectivo), no incluye uso propio/trueque/vacantes.
  const propiedad = await prisma.propiedad.upsert({
    where: { id: "edificio-magot" },
    update: {},
    create: {
      id: "edificio-magot",
      nombre: "Edificio Magot",
      direccion: "Comandante Espinar 560, Miraflores",
      zonificacion: "Comercial / Oficinas",
      valorCompra: 6039529,
      valorActual: 6039529, // sin tasación reciente — ver Real_Estate_CEO_Framework.md, punto 11
      ingresoAnual: 232811.92, // suma anualizada de unidades OCUPADO_EFECTIVO (ver rent roll abajo)
    },
  });

  // Rent Roll Maestro: una fila por unidad, sin excepción — incluye ocupadas
  // en efectivo, ocupada en trueque (Andes, 401), uso propio (Piso 2), y
  // vacantes (404, 405, 701/702).
  type UnidadSeed = {
    codigo: string;
    m2: number;
    estado: "OCUPADO_EFECTIVO" | "OCUPADO_TRUEQUE" | "VACANTE" | "USO_PROPIO";
    ocupanteNombre?: string;
    ocupanteRuc?: string;
    moneda?: "SOLES" | "DOLARES";
    rentaBase?: number;
    igvIncluido?: boolean;
    mantenimiento?: number;
    fechaInicioContrato?: Date;
    fechaFinContrato?: Date;
    estadoContrato?: "VIGENTE" | "POR_ACTUALIZAR" | "VENCIDO" | "NO_APLICA";
    notas?: string;
  };

  const unidades: UnidadSeed[] = [
    {
      codigo: "Piso 2",
      m2: 250,
      estado: "USO_PROPIO",
      ocupanteNombre: "SAB (uso propio)",
      moneda: "DOLARES",
      rentaBase: 5500, // imputado al mismo $/m² que Piso 3 (301, Ennex)
      estadoContrato: "NO_APLICA",
      notas: "Costo de oportunidad — no genera ingreso de caja.",
    },
    {
      codigo: "301",
      m2: 250,
      estado: "OCUPADO_EFECTIVO",
      ocupanteNombre: "Ennex SAC",
      moneda: "DOLARES",
      rentaBase: 5500,
      estadoContrato: "VIGENTE",
      fechaFinContrato: new Date("2028-04-30"),
      notas: "Contrato a 2028.",
    },
    {
      codigo: "401",
      m2: 122,
      estado: "OCUPADO_TRUEQUE",
      ocupanteNombre: "Andes Consulting E.I.R.L.",
      ocupanteRuc: "20506724415",
      moneda: "SOLES",
      rentaBase: 8024, // S/6,800 + IGV, imputado (no paga en efectivo)
      igvIncluido: true,
      estadoContrato: "POR_ACTUALIZAR",
      notas: "Ocupa a cambio de servicios a Lucia/SAB, calidad inconsistente. Falta actualizar contrato.",
    },
    {
      codigo: "402",
      m2: 15,
      estado: "OCUPADO_EFECTIVO",
      ocupanteNombre: "Marina Rondón Raffo",
      moneda: "DOLARES",
      rentaBase: 480,
      estadoContrato: "VIGENTE",
    },
    {
      codigo: "403",
      m2: 15,
      estado: "OCUPADO_EFECTIVO",
      ocupanteNombre: "Terna Perú S.A.C.",
      moneda: "DOLARES",
      rentaBase: 512,
      estadoContrato: "VIGENTE",
    },
    {
      codigo: "404",
      m2: 14,
      estado: "VACANTE",
      moneda: "DOLARES",
      rentaBase: 450,
      mantenimiento: 30,
      notas: "Ask publicado. Agua y luz aparte. Confirmar hace cuánto está vacía.",
    },
    {
      codigo: "405",
      m2: 35,
      estado: "VACANTE",
      moneda: "DOLARES",
      rentaBase: 927,
      notas: "Ask publicado. Confirmado vacante.",
    },
    {
      codigo: "501",
      m2: 70,
      estado: "OCUPADO_EFECTIVO",
      ocupanteNombre: "Científica Inca S.A.C.",
      moneda: "DOLARES",
      rentaBase: 1331.6,
      estadoContrato: "VIGENTE",
    },
    {
      codigo: "502",
      m2: 180,
      estado: "OCUPADO_EFECTIVO",
      ocupanteNombre: "Numahouse E.I.R.L.",
      moneda: "DOLARES",
      rentaBase: 2700,
      estadoContrato: "VIGENTE",
    },
    {
      codigo: "601/602",
      m2: 250,
      estado: "OCUPADO_EFECTIVO",
      ocupanteNombre: "Newson S.A.",
      moneda: "DOLARES",
      rentaBase: 4901.36,
      estadoContrato: "POR_ACTUALIZAR",
    },
    {
      codigo: "701/702",
      m2: 250,
      estado: "VACANTE",
      notas: "Tu unidad vacante más grande — sin ask real todavía. Se estima con el $/m² promedio del edificio.",
    },
  ];

  for (const u of unidades) {
    await prisma.unidadRentable.upsert({
      where: { propiedadId_codigo: { propiedadId: propiedad.id, codigo: u.codigo } },
      update: {},
      create: { propiedadId: propiedad.id, ...u },
    });
  }

  await prisma.infraestructuraTecnica.upsert({
    where: { id: "medidor-luz-magot" },
    update: {},
    create: {
      id: "medidor-luz-magot",
      propiedadId: propiedad.id,
      tipo: "MEDIDOR_LUZ",
      numero: "MED-00123",
      estado: "Vigente",
    },
  });

  console.log("Seed completado.");
  console.log("Usuarios creados (contraseña para todos: CambiaEsto123! — CÁMBIALA tras el primer login):");
  console.log(`  CEO:    ${lucia.email}`);
  console.log(`  Equipo: ${miguel.email}, ${haydee.email}, ${justina.email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
