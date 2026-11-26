import { NextRequest, NextResponse } from 'next/server';
import { updateAdminProfile } from '@/lib/store';
import { getAuthFromRequest, createSessionToken } from '@/lib/auth';

export async function PATCH(req: NextRequest) {
  try {
    const auth = await getAuthFromRequest(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: 'UNAUTHORIZED' }, { status: 401 });
    }

    const body = await req.json();
    const { fullName, email, password } = body;

    const updated = await updateAdminProfile(
      auth.id,
      { fullName, email, password },
      auth
    );

    // Re-issue updated token
    const newToken = createSessionToken(updated);

    return NextResponse.json({
      success: true,
      user: updated,
      token: newToken,
      message: 'Profil va maxfiy so\'z muvaffaqiyatli yangilandi',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
