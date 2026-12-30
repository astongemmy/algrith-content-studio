import { NextResponse, type NextRequest } from 'next/server';

export const proxy = (request: NextRequest) => {
  const password = process.env.STUDIO_PASSWORD;

  const expected = `Basic ${Buffer.from(`studio:${password}`).toString('base64')}`;
  
  if (!password || request.headers.get('authorization') !== expected) {
    return new NextResponse('Authentication required', {
      status: 401,
      headers: {
        'WWW-Authenticate': 'Basic realm="Content Studio"'
      }
    });
  }

  const origin = request.headers.get('origin');
  
  if (request.method !== 'GET' && origin && new URL(origin).host !== request.headers.get('host')) {
    return new NextResponse('Cross-origin request blocked', {
      status: 403
    });
  }

  return NextResponse.next();
};

export const config = {
  matcher: ['/((?!_next/static|favicon.ico|api/media/).*)']
};