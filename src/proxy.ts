import { NextResponse, type NextRequest } from 'next/server';

// Pages that embed the live video identification call (Daily's prebuilt iframe).
const VIDEO_CALL_PATHS = [/^\/verify(\/|$)/, /^\/dashboard\/verification\/inquiries\/[^/]+\/?$/];
const DAILY_ORIGINS = 'https://*.daily.co';
// The public scam-report form embeds Cloudflare Turnstile (script + challenge iframe).
const TURNSTILE_ORIGIN = 'https://challenges.cloudflare.com';
const TURNSTILE_PATHS = [/^\/report-crypto-scam\/?$/];

export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const hostsCall = VIDEO_CALL_PATHS.some((pattern) => pattern.test(request.nextUrl.pathname));
  const hostsTurnstile = TURNSTILE_PATHS.some((pattern) => pattern.test(request.nextUrl.pathname));

  // Add Security Headers
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  // Camera and microphone stay off everywhere except for the Daily call frame on the call pages.
  response.headers.set(
    'Permissions-Policy',
    hostsCall
      ? `camera=("${DAILY_ORIGINS}"), microphone=("${DAILY_ORIGINS}"), display-capture=(), geolocation=()`
      : 'camera=(), microphone=(), geolocation=()'
  );

  // Strict CSP for production
  if (process.env.NODE_ENV === 'production') {
    const apiDomains = [
      process.env.NEXT_PUBLIC_CONTROL_API_URL,
      process.env.NEXT_PUBLIC_SANDBOX_API_URL,
      process.env.NEXT_PUBLIC_PRODUCTION_API_URL,
    ].filter(Boolean).map((value) => new URL(value as string).origin).join(' ');
    // Only call pages may frame Daily; everything else still frames nothing but our own origin.
    const frameSrc = hostsCall
      ? `frame-src 'self' ${DAILY_ORIGINS}; `
      : hostsTurnstile
        ? `frame-src 'self' ${TURNSTILE_ORIGIN}; `
        : '';
    const scriptExtra = hostsTurnstile ? ` ${TURNSTILE_ORIGIN}` : '';
    response.headers.set(
      'Content-Security-Policy',
      `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'${scriptExtra}; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' ${apiDomains}; ${frameSrc}frame-ancestors 'self';`
    );
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  return response;
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
