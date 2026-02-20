import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export default async function proxy(req: NextRequest) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    const { pathname } = req.nextUrl;

    // Public paths that should be inaccessible to logged-in users
    const isPublicPath = pathname === '/login' || pathname === '/register';

    // Protected paths that require authentication
    const isProtectedPath = pathname === '/' ||
        pathname.startsWith('/analytics') ||
        pathname.startsWith('/debts') ||
        pathname.startsWith('/settings') ||
        pathname.startsWith('/transactions') ||
        pathname.startsWith('/management');

    if (token) {
        if (isPublicPath) {
            return NextResponse.redirect(new URL('/', req.url));
        }
    } else {
        if (isProtectedPath) {
            return NextResponse.redirect(new URL('/login', req.url));
        }
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - api/auth (NextAuth endpoints)
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * - manifest.json (manifest file)
         * - logo.svg
         */
        "/((?!api/auth|_next/static|_next/image|favicon.ico|manifest.json|logo.svg).*)",
    ],
};
