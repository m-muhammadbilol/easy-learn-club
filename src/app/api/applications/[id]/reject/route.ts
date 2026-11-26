import { NextRequest, NextResponse } from 'next/server';
import { atomicRejectApplication } from '@/lib/store';
import { getAuthFromRequest } from '@/lib/auth';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = getAuthFromRequest(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: 'UNAUTHORIZED' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const reason = body?.reason;

    const application = await atomicRejectApplication(params.id, auth, reason);
    return NextResponse.json({
      success: true,
      message: 'Application rejected and seat atomically released',
      application,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
