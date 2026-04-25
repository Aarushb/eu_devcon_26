import { NextResponse, type NextRequest } from "next/server";

const COOKIE = "gr_session";
const ONE_YEAR = 60 * 60 * 24 * 365;

export function proxy(req: NextRequest) {
  if (req.cookies.get(COOKIE)) return NextResponse.next();
  const id = crypto.randomUUID();
  const res = NextResponse.next();
  res.cookies.set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: ONE_YEAR,
  });
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|static).*)"],
};
