import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

// Rutas exclusivas del CEO (control financiero, auditoría, tesorería, Real Estate).
const CEO_ONLY_PREFIXES = ["/ceo", "/realestate"];

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    const isCeoOnly = CEO_ONLY_PREFIXES.some((prefix) => path.startsWith(prefix));
    if (isCeoOnly && token?.role !== "CEO") {
      return NextResponse.redirect(new URL("/team", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/login",
    },
  }
);

export const config = {
  matcher: ["/ceo/:path*", "/team/:path*", "/realestate/:path*"],
};
