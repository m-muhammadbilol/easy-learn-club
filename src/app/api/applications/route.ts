import { NextRequest, NextResponse } from 'next/server';
import { getApplications } from '@/lib/store';
import { getAuthFromRequest } from '@/lib/auth';
import { ApplicationStatus } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const auth = getAuthFromRequest(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: 'UNAUTHORIZED' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const status = (searchParams.get('status') as ApplicationStatus) || undefined;
    const sessionId = searchParams.get('sessionId') || undefined;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '50', 10);

    const result = await getApplications({ search, status, sessionId, page, limit });
    return NextResponse.json({
      success: true,
      applications: result.applications,
      total: result.total,
      page,
      limit,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
