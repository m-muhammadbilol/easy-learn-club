import { NextRequest } from 'next/server';
import crypto from 'crypto';
import { isAdminSessionActive } from '@/lib/store';

export interface AuthSession {
  id: string;
  email: string;
  full_name: string;
  role: 'superadmin' | 'admin';
}

function getJwtSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error('AUTH_SECRET must be configured');
  return secret;
}

export function createSessionToken(session: AuthSession): string {
  const payload = {
    ...session,
    exp: Date.now() + 14 * 24 * 60 * 60 * 1000, // 14 days
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getJwtSecret())
    .update(payloadB64)
    .digest('base64url');

  return `${payloadB64}.${signature}`;
}

export function verifySessionToken(token: string | null): AuthSession | null {
  if (!token || !token.includes('.')) return null;

  try {
    const [payloadB64, signature] = token.split('.');
    const expectedSignature = crypto
      .createHmac('sha256', getJwtSecret())
      .update(payloadB64)
      .digest('base64url');

    if (signature !== expectedSignature) {
      return null;
    }

    const jsonStr = Buffer.from(payloadB64, 'base64url').toString('utf8');
    const payload = JSON.parse(jsonStr);

    if (Date.now() > payload.exp) {
      return null;
    }

    return {
      id: payload.id,
      email: payload.email,
      full_name: payload.full_name,
      role: payload.role,
    };
  } catch (err) {
    return null;
  }
}

export async function getAuthFromRequest(req: NextRequest): Promise<AuthSession | null> {
  const authHeader = req.headers.get('authorization');
  let token: string | null = null;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else {
    // Check cookie
    const cookie = req.cookies.get('elc_admin_token');
    if (cookie) token = cookie.value;
  }
  const session = verifySessionToken(token);
  if (!session || !(await isAdminSessionActive(session.id))) return null;
  return session;
}
