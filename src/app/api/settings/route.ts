import { NextRequest, NextResponse } from 'next/server';
import { getClubSettings, updateClubSettings } from '@/lib/store';
import { getAuthFromRequest } from '@/lib/auth';

export async function GET() {
  try {
    const settings = await getClubSettings();
    return NextResponse.json({ success: true, settings });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await getAuthFromRequest(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: 'UNAUTHORIZED' }, { status: 401 });
    }

    if (auth.role !== 'superadmin') {
      return NextResponse.json(
        {
          success: false,
          error: 'FORBIDDEN_SUPERADMIN_ONLY',
          message: 'Faqat Bosh Administrator (Superadmin) aloqa ma\'lumotlarini o\'zgartira oladi',
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const updated = await updateClubSettings(body, auth);
    return NextResponse.json({ success: true, settings: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
