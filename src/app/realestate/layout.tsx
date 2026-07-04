import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { SignOutButton } from "@/components/SignOutButton";

const NAV = [
  { href: "/realestate", label: "Portafolio" },
  { href: "/realestate/rentroll", label: "Rent Roll Maestro" },
  { href: "/realestate/tenants", label: "Inquilinos" },
  { href: "/realestate/infrastructure", label: "Infraestructura Técnica" },
  { href: "/ceo", label: "← Volver a SAB" },
];

// Módulo completamente aislado: página/layout propios, lógica propia
// (lib/realestate.ts) y tablas en el esquema "real_estate" de Postgres.
export default async function RealEstateLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <span className="font-semibold">Real Estate Portfolio</span>
            <nav className="flex gap-4 text-sm">
              {NAV.map((item) => (
                <Link key={item.href} href={item.href} className="text-slate-600 hover:text-brand-700">
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-500">{session?.user?.name}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
