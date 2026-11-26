import { NextRequest, NextResponse } from 'next/server';
import { atomicApproveApplication } from '@/lib/store';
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

    const application = await atomicApproveApplication(params.id, auth);
    return NextResponse.json({ success: true, application });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
