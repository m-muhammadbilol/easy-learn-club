import { NextRequest, NextResponse } from 'next/server';
import { getAuditLogs } from '@/lib/store';
import { getAuthFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthFromRequest(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: 'UNAUTHORIZED' }, { status: 401 });
    }

    if (auth.role !== 'superadmin') {
      return NextResponse.json({ success: false, error: 'FORBIDDEN_SUPERADMIN_ONLY' }, { status: 403 });
    }

    const logs = await getAuditLogs();
    return NextResponse.json({ success: true, logs });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
