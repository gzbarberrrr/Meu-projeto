import createIntlMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "@/i18n/routing";
import { updateSession } from "@/lib/supabase/proxy";
import { UTM_COOKIE, UTM_KEYS } from "@/lib/analytics/events";

const intl = createIntlMiddleware(routing);

/** Áreas que exigem sessão (sem o prefixo de idioma). */
const PROTECTED = ["/hoje", "/comer", "/mexer", "/sentir", "/eu", "/pergunta", "/comecar", "/completar-perfil", "/admin"];
/** Áreas que não fazem sentido com sessão iniciada. */
const GUEST_ONLY = ["/entrar", "/registar"];
/** Site de vendas e quiz: quem já tem conta segue para a app (sem subscrição, a app manda para os planos). */
const SALES = ["/", "/quiz"];

function stripLocale(pathname: string): { locale: string | null; path: string } {
  for (const locale of routing.locales) {
    if (pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)) {
      return { locale, path: pathname.slice(locale.length + 1) || "/" };
    }
  }
  return { locale: null, path: pathname };
}

/** Redireciona sem perder os cookies de sessão acabados de renovar. */
function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

const matches = (path: string, list: string[]) =>
  list.some((p) => path === p || path.startsWith(`${p}/`));

export default async function proxy(request: NextRequest) {
  const intlResponse = intl(request);
  // Se o next-intl redirecionou (ex.: deteção de idioma), devolver já.
  if (intlResponse.headers.get("location")) return intlResponse;

  const { response, userId } = await updateSession(request, intlResponse);
  const { locale, path } = stripLocale(request.nextUrl.pathname);
  const prefix = locale && locale !== routing.defaultLocale ? `/${locale}` : "";

  if (!userId && matches(path, PROTECTED)) {
    const url = request.nextUrl.clone();
    url.pathname = `${prefix}/entrar`;
    url.search = `?seguinte=${encodeURIComponent(path)}`;
    return redirectWithCookies(url, response);
  }

  if (userId && (matches(path, GUEST_ONLY) || SALES.includes(path))) {
    const url = request.nextUrl.clone();
    url.pathname = `${prefix}/hoje`;
    url.search = "";
    return redirectWithCookies(url, response);
  }

  rememberUtm(request, response);
  return response;
}

/** Guarda os UTM da primeira visita (primeiro contacto) até ao pagamento. */
function rememberUtm(request: NextRequest, response: NextResponse) {
  if (request.cookies.has(UTM_COOKIE)) return;
  const utm: Record<string, string> = {};
  for (const key of UTM_KEYS) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) utm[key] = value.slice(0, 100);
  }
  if (Object.keys(utm).length === 0) return;
  response.cookies.set(UTM_COOKIE, JSON.stringify(utm), {
    maxAge: 60 * 60 * 24 * 90,
    sameSite: "lax",
    path: "/",
  });
}

export const config = {
  // Tudo exceto API, rotas de autenticação, ficheiros internos e estáticos.
  matcher: ["/((?!api|auth|_next|_vercel|sw\\.js|manifest\\.webmanifest|icons|offline\\.html|.*\\..*).*)"],
};
