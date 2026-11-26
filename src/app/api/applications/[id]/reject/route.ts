import { NextRequest, NextResponse } from 'next/server';
import { atomicRejectApplication } from '@/lib/store';
import { getAuthFromRequest } from '@/lib/auth';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const auth = await getAuthFromRequest(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: 'UNAUTHORIZED' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const reason = body?.reason;

    const application = await atomicRejectApplication(id, auth, reason);
    return NextResponse.json({
      success: true,
      message: 'Application rejected and seat atomically released',
      application,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
