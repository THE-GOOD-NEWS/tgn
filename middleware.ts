import createMiddleware from "next-intl/middleware";
import { withAuth } from "next-auth/middleware";
import { locales } from "./i18n";
import { NextResponse } from "next/server";

const intlMiddleware = createMiddleware({
  locales,
  defaultLocale: "en",
  localePrefix: "always",
});

export default withAuth(
  function onSuccess(req) {
    const response = intlMiddleware(req);

    // Extract locale from pathname and add as header
    const pathname = req.nextUrl.pathname;
    const locale = pathname.split("/")[1] || "en";

    if (response) {
      response.headers.set("x-locale", locale);
      response.headers.set("x-pathname", pathname);
    }

    return response;
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const protectedRoutes = ["/account"];
        const path = req.nextUrl.pathname;
        // Strip leading locale prefix (/en or /ar) when matching routes
        const pathWithoutLocale =
          path.replace(/^\/(en|ar)(?=\/|$)/, "") || "/";

        const publicRoutes = [
          "/",
          "/login",
          "/signin",
          "/signup",
          "/create-admin",
          "/register",
        ];
        const isProtectedRoute = protectedRoutes.some((route) =>
          pathWithoutLocale.startsWith(route)
        );
        const isPublicRoute = publicRoutes.includes(pathWithoutLocale);

        if (isPublicRoute) {
          return true;
        }

        if (isProtectedRoute) {
          return !!token;
        }

        return true;
      },
    },
  }
);

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
