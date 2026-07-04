import { prisma } from "@/lib/prisma";

// ============================================================================
// Tipo de cambio SUNAT (USD -> PEN), en vivo.
//
// Fuente: API de Decolecta (https://apis.net.pe / https://decolecta.com),
// que replica el tipo de cambio oficial SUNAT. Requiere una API key gratuita
// (regístrate en https://decolecta.com, genera un token, y ponlo en la
// variable de entorno DECOLECTA_API_TOKEN — ver .env.example).
//
// Importante (documentado por la propia SUNAT/Decolecta): el tipo de cambio
// publicado un día corresponde al cierre de la SBS del día ANTERIOR. Es el
// mismo comportamiento que tiene la página oficial de SUNAT.
//
// Estrategia: se consulta la API una vez por día calendario y se guarda en
// TipoCambioCache (esquema real_estate). Si la API externa falla (rate
// limit, caída del servicio, etc.), se usa el último valor cacheado en vez
// de romper la página, marcándolo como "desactualizado".
// ============================================================================

const DECOLECTA_ENDPOINT = "https://api.decolecta.com/v1/tipo-cambio/sunat";

export interface TipoCambio {
  fecha: string; // YYYY-MM-DD
  compra: number;
  venta: number;
  fuente: string;
  stale: boolean; // true si viene de cache antiguo porque la API falló hoy
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

async function fetchFromDecolecta(date?: string): Promise<{ compra: number; venta: number; fecha: string }> {
  const token = process.env.DECOLECTA_API_TOKEN;
  if (!token) {
    throw new Error(
      "Falta configurar DECOLECTA_API_TOKEN. Regístrate gratis en https://decolecta.com para obtener un token."
    );
  }

  const url = date ? `${DECOLECTA_ENDPOINT}?date=${date}` : DECOLECTA_ENDPOINT;

  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      // Algunos endpoints de este proveedor validan el Referer del sitio registrado.
      Referer: "https://apis.net.pe/tipo-de-cambio-sunat-api",
    },
    // No cachear a nivel de fetch de Next.js: el cacheo lo maneja TipoCambioCache.
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Decolecta API respondió ${res.status}: ${body}`);
  }

  const data = (await res.json()) as {
    buy_price: string;
    sell_price: string;
    date: string;
    error?: string;
  };

  if (data.error) throw new Error(data.error);

  return {
    compra: Number(data.buy_price),
    venta: Number(data.sell_price),
    fecha: data.date,
  };
}

/**
 * Devuelve el tipo de cambio del día, usando cache en base de datos para no
 * golpear la API externa en cada carga de página. Si ya está cacheado hoy,
 * lo devuelve directo. Si no, lo consulta, lo guarda y lo devuelve. Si la
 * consulta externa falla, cae de vuelta al último valor cacheado disponible.
 */
export async function getTipoCambioDelDia(): Promise<TipoCambio> {
  const today = todayISO();

  const cachedToday = await prisma.tipoCambioCache.findUnique({ where: { fecha: today } });
  if (cachedToday) {
    return {
      fecha: cachedToday.fecha,
      compra: Number(cachedToday.compra),
      venta: Number(cachedToday.venta),
      fuente: cachedToday.fuente,
      stale: false,
    };
  }

  try {
    const fresh = await fetchFromDecolecta();
    const saved = await prisma.tipoCambioCache.upsert({
      where: { fecha: fresh.fecha },
      update: { compra: fresh.compra, venta: fresh.venta },
      create: { fecha: fresh.fecha, compra: fresh.compra, venta: fresh.venta },
    });
    return {
      fecha: saved.fecha,
      compra: Number(saved.compra),
      venta: Number(saved.venta),
      fuente: saved.fuente,
      stale: false,
    };
  } catch (err) {
    // Fallback: último valor cacheado que exista, aunque sea de otro día.
    const lastKnown = await prisma.tipoCambioCache.findFirst({ orderBy: { fecha: "desc" } });
    if (lastKnown) {
      return {
        fecha: lastKnown.fecha,
        compra: Number(lastKnown.compra),
        venta: Number(lastKnown.venta),
        fuente: lastKnown.fuente,
        stale: true,
      };
    }
    throw err;
  }
}

/** Convierte un monto en Soles a Dólares usando el tipo de cambio Venta del día. */
export function solesToUsd(montoSoles: number, tc: TipoCambio): number {
  return Math.round((montoSoles / tc.venta) * 100) / 100;
}
