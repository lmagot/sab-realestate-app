# SAB & Real Estate Operating App

Aplicación privada (SPA con backend, Next.js 14 App Router) para:

1. **Módulo SAB** — check-ins diarios obligatorios (9:00 AM / 5:00 PM) con evidencia documental bloqueante, auditoría automática de incidencias, motor financiero de costos de empleados y análisis de Pareto de clientes, y tesorería (dividendos / transferencias).
2. **Módulo Real Estate** — portafolio de propiedades, control de inquilinos e infraestructura técnica, **aislado** del módulo SAB (páginas, lógica y esquema de base de datos separados).

---

## 1. Arquitectura de datos y aislamiento

La base de datos es un único Postgres, pero dividido en **3 esquemas**:

| Esquema       | Contenido                                                                 |
|---------------|----------------------------------------------------------------------------|
| `core`        | `User` (login, rol CEO/EQUIPO) — lo mínimo compartido para autenticación   |
| `sab`         | Check-ins, `AuditoriaIncidencia`, `Employee`, `Client`, `Dividendo`, `TransferenciaSalida` |
| `real_estate` | `Propiedad`, `Inquilino`, `InfraestructuraTecnica`, `TipoCambioCache`       |

Ninguna tabla de `real_estate` tiene FK hacia `sab` ni viceversa — es aislamiento real a nivel de esquema, no solo de código. Esto se logra con el preview feature `multiSchema` de Prisma (ver `prisma/schema.prisma`, atributo `@@schema(...)` en cada modelo).

**Aislamiento adicional (opcional, recomendado en producción):** una vez creada la base de datos, puedes crear un rol de Postgres de solo-lectura o restringido por esquema:

```sql
CREATE ROLE realestate_app WITH LOGIN PASSWORD '...';
GRANT USAGE ON SCHEMA real_estate TO realestate_app;
GRANT ALL ON ALL TABLES IN SCHEMA real_estate TO realestate_app;
REVOKE ALL ON SCHEMA sab, core FROM realestate_app;
```

Esto es útil si en el futuro separas el módulo Real Estate en su propio servicio/despliegue.

---

## 2. Reglas de negocio implementadas

### Costo de empleados (Fully Loaded Cost)
`src/lib/finance.ts`

```
Fully Loaded Cost = Sueldo Bruto × Multiplicador (default 1.45)
Burn Rate Diario  = Fully Loaded Cost / 30
```

El 0.45 adicional se desglosa (de forma **ilustrativa**, ajustable) en: provisión de gratificación legal (~8.33%), provisión CTS/indemnización (~8.33%) y cargas sociales del empleador (resto). **Ajusta estos porcentajes y el multiplicador a la legislación laboral real que te aplique** (el multiplicador es configurable por empleado en la tabla `Employee`, no está hardcodeado).

### Pareto 80/20
`src/lib/pareto.ts`

Se ordenan los clientes de un mes por revenue descendente, se calcula el acumulado, y se marca `esTop20 = true` a los clientes que —en conjunto y en orden— construyen el 80% del revenue total (incluye al cliente que cruza el umbral). El sistema recalcula y persiste esta bandera cada vez que se registra revenue de un cliente (`recomputeParetoForMonth` en `src/app/ceo/clientes/actions.ts`).

### Auditoría de incidencias
`src/lib/incidents.ts`

- Check-in mañana: deadline 09:00. Check-in tarde: deadline 17:00. Fuera de esa ventana → incidencia `CHECKIN_TARDE`.
- Evidencia documental (PDF/Excel): **obligatoria y bloqueante** — si falta, el servidor rechaza el envío antes de guardar nada (`assertEvidence` / validaciones en `src/app/team/actions.ts`).
- Cuadre de caja/custodia negativo sin plan de acción: bloquea el envío. Con plan de acción, se guarda y se registra incidencia `CUADRE_NEGATIVO`.

Estas reglas están cubiertas por pruebas unitarias en `scripts/test-business-logic.ts` (`npx tsx scripts/test-business-logic.ts`).

### Real Estate (aislado)
`src/lib/realestate.ts` — ROI = renta anual / valor de compra + plusvalía (valor actual vs. valor de compra). Severidad de mora: OK / LEVE (≤ 1 canon) / GRAVE (> 1 canon).

### Tipo de cambio SUNAT en vivo
`src/lib/exchangeRate.ts` — la tarjeta de tipo de cambio en `/realestate` consulta la API de [Decolecta](https://decolecta.com) (que replica el tipo de cambio oficial SUNAT) y cachea el resultado del día en `TipoCambioCache` para no golpear la API en cada carga de página. Si la API externa falla, se muestra el último valor cacheado marcado como "desactualizado" en vez de romper la página.

**Por qué esta API y no la página de SUNAT directamente:** la página oficial de SUNAT (`e-consulta.sunat.gob.pe`) bloquea peticiones automatizadas (WAF) — solo responde a navegadores reales, no a un `fetch` de servidor. Decolecta expone el mismo dato oficial vía una API REST normal, pensada para esto.

**Setup (gratis):**
1. Regístrate en https://decolecta.com (o https://apis.net.pe), genera un token de API.
2. Agrégalo como variable de entorno `DECOLECTA_API_TOKEN` en Vercel (ver Paso 3 de despliegue) y en tu `.env` local.
3. No necesitas hacer nada más — la primera vez que alguien abra `/realestate` cada día, la app consulta y cachea el tipo de cambio automáticamente.

**Nota importante:** el tipo de cambio que publica SUNAT (y por lo tanto esta API) corresponde al cierre de la SBS del día **anterior** — no es un valor intradía en tiempo real. Es el mismo comportamiento que tiene la página oficial de SUNAT.

---

## 3. Roles y accesos

- **CEO** (rol `CEO`): acceso a `/ceo/*` (dashboard financiero, empleados, clientes/Pareto, tesorería, auditoría) y `/realestate/*`.
- **Equipo** (rol `EQUIPO`): acceso solo a `/team/*` (sus propios check-ins). El middleware (`src/middleware.ts`) redirige a cualquier no-CEO que intente entrar a `/ceo` o `/realestate`.

---

## 4. Cómo desplegar en Vercel

### Paso 1 — Base de datos Postgres
Necesitas un Postgres accesible desde internet que soporte múltiples esquemas (cualquier Postgres nativo sirve). Opciones rápidas integradas con Vercel:
- **Neon** (recomendado, tiene branching e integración nativa en Vercel → Storage → Marketplace Database Providers)
- **Supabase**
- **Vercel Postgres** (ahora vía Neon dentro del marketplace de Vercel)

Copia la cadena de conexión pooled como `DATABASE_URL` y la directa (sin pgbouncer) como `DIRECT_URL` (Neon y Supabase te dan ambas).

### Paso 2 — Vercel Blob (evidencias PDF/Excel)
En el dashboard de Vercel: **Storage → Create → Blob**. Copia el token como `BLOB_READ_WRITE_TOKEN`.

### Paso 3 — Variables de entorno
En Vercel → tu proyecto → Settings → Environment Variables, agrega (ver `.env.example`):
```
DATABASE_URL=...
DIRECT_URL=...
NEXTAUTH_SECRET=...       # genera con: openssl rand -base64 32
NEXTAUTH_URL=https://tu-dominio.vercel.app
BLOB_READ_WRITE_TOKEN=...
DECOLECTA_API_TOKEN=...   # gratis en https://decolecta.com — tipo de cambio SUNAT en vivo
```

### Paso 4 — Migraciones y seed (desde tu máquina, apuntando a la DB de producción)
```bash
npm install
npx prisma migrate dev --name init      # crea las tablas y los 3 esquemas
npm run seed                            # crea a Lucia (CEO) y al equipo con contraseña temporal
```
La contraseña temporal de todos los usuarios sembrados es `CambiaEsto123!` — pídeles cambiarla en el primer login (o construye una pantalla de cambio de contraseña antes de repartir accesos).

### Paso 5 — Deploy
```bash
vercel        # o conecta el repo de GitHub directamente en vercel.com/new
```
Vercel detecta Next.js automáticamente. El comando de build (`npm run build`) ya incluye `prisma generate`.

### Notas
- **Tamaño de archivos:** los server actions de check-in suben archivos directamente a Vercel Blob desde el servidor; esto funciona bien para PDFs/Excel de uso normal (configurado hasta 10MB en `next.config.mjs`). Si necesitas adjuntos más grandes, migra a subida directa desde el cliente con `@vercel/blob/client`.
- **Zona horaria:** los deadlines (09:00 / 17:00) se evalúan con la hora del servidor de Vercel (UTC por defecto). Si tu equipo opera en una zona horaria específica, ajusta `MORNING_DEADLINE` / `EVENING_DEADLINE` en `src/lib/incidents.ts` sumando/restando el offset, o fija `TZ` como variable de entorno del proyecto en Vercel.
- **Entorno de desarrollo de este scaffold:** el código fue escrito y sus reglas de negocio (Pareto, costo de empleados, ventanas de horario, bloqueo de evidencia, ROI inmobiliario) fueron verificadas con pruebas unitarias reales. La generación del cliente de Prisma y el build completo de Next.js requieren descargar binarios desde `binaries.prisma.sh`, bloqueado en el sandbox donde se escribió este código — **debes correr `npm install && npx prisma generate && npm run build` en tu máquina o en Vercel para la validación final**, donde ese dominio sí es accesible.

---

## 5. Estructura del proyecto

```
prisma/schema.prisma        Modelo de datos (3 esquemas aislados)
prisma/seed.ts               Usuarios y datos de ejemplo
src/lib/finance.ts            Motor financiero (Fully Loaded Cost, burn rate)
src/lib/pareto.ts              Motor de Pareto 80/20
src/lib/incidents.ts           Reglas de auditoría (horarios, evidencia, cuadre)
src/lib/realestate.ts          ROI y severidad de mora (aislado de SAB)
src/lib/auth.ts / middleware.ts NextAuth + control de acceso por rol
src/app/team/*                 Formularios de check-in (Equipo)
src/app/ceo/*                  Dashboard financiero, empleados, Pareto, tesorería, auditoría (CEO)
src/app/realestate/*           Módulo Real Estate aislado (CEO)
scripts/test-business-logic.ts Pruebas de las reglas de negocio críticas
```
