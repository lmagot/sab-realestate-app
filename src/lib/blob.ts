import { put } from "@vercel/blob";

const ALLOWED_EXTENSIONS = [".pdf", ".xls", ".xlsx", ".csv"];

/**
 * Sube un archivo de evidencia (PDF/Excel) a Vercel Blob y devuelve la URL
 * pública. Se usa desde los server actions de check-in — si el archivo no
 * viene (o está vacío), se debe rechazar ANTES de llamar a esta función
 * (ver `assertEvidence` en lib/incidents.ts), ya que la evidencia es
 * obligatoria y bloqueante.
 */
export async function uploadEvidence(file: File, pathPrefix: string): Promise<string> {
  if (!file || file.size === 0) {
    throw new Error("Archivo de evidencia vacío o no adjuntado.");
  }

  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    throw new Error(
      `Formato de archivo no permitido: ${file.name}. Solo se aceptan PDF o Excel (${ALLOWED_EXTENSIONS.join(", ")}).`
    );
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const key = `${pathPrefix}/${Date.now()}-${safeName}`;

  const blob = await put(key, file, {
    access: "public",
    addRandomSuffix: true,
  });

  return blob.url;
}
