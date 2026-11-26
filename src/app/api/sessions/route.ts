import { NextRequest, NextResponse } from 'next/server';
import { getSessions, createSession } from '@/lib/store';
import { getAuthFromRequest } from '@/lib/auth';
import { createSessionSchema } from '@/lib/validations';
import { ClubFormat, SessionLevel } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const format = (searchParams.get('format') as ClubFormat) || undefined;
    const level = (searchParams.get('level') as SessionLevel) || undefined;
    const status = searchParams.get('status') || undefined;

    const sessions = await getSessions({ format, level, status });
    return NextResponse.json({ success: true, sessions });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthFromRequest(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: 'UNAUTHORIZED' }, { status: 401 });
    }

    const body = await req.json();
    const validated = createSessionSchema.parse(body);

    const session = await createSession(validated, auth);
    return NextResponse.json({ success: true, session });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
