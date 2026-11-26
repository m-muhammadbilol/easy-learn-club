import { NextRequest, NextResponse } from 'next/server';
import { getAuthFromRequest } from '@/lib/auth';
import { deleteApplication } from '@/lib/store';

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await getAuthFromRequest(req);
    if (!auth || auth.role !== 'superadmin') {
      return NextResponse.json({ success: false, error: 'FORBIDDEN_SUPERADMIN_ONLY' }, { status: 403 });
    }
    const { id } = await params;
    await deleteApplication(id, auth);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    const message = error instanceof Error ? error.message : 'Could not delete application';
    return NextResponse.json({ success: false, error: message }, { status: message === 'APPLICATION_NOT_FOUND' ? 404 : 400 });
  }
}
