import { NextRequest, NextResponse } from 'next/server';
import { deleteSession } from '@/lib/store';
import { getAuthFromRequest } from '@/lib/auth';

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = getAuthFromRequest(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: 'UNAUTHORIZED' }, { status: 401 });
    }

    await deleteSession(params.id, auth);
    return NextResponse.json({ success: true, message: 'Session deleted successfully' });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
