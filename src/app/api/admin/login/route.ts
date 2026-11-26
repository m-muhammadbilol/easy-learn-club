import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminCredentials } from '@/lib/store';
import { createSessionToken } from '@/lib/auth';
import { adminLoginSchema } from '@/lib/validations';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = adminLoginSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { success: false, error: 'INVALID_INPUT', details: validated.error.format() },
        { status: 400 }
      );
    }

    const { email, password } = validated.data;
    const admin = await verifyAdminCredentials(email, password);

    if (!admin) {
      return NextResponse.json(
        { success: false, error: 'INVALID_CREDENTIALS', message: 'Invalid email or password' },
        { status: 401 }
      );
    }

    const token = createSessionToken(admin);

    const response = NextResponse.json({
      success: true,
      user: admin,
      token,
    });

    // Set secure HTTP-only cookie
    response.cookies.set({
      name: 'elc_admin_token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
