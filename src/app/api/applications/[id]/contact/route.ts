import { NextRequest, NextResponse } from 'next/server';
import { updateContactStatus } from '@/lib/store';
import { getAuthFromRequest } from '@/lib/auth';
import { contactOutcomeSchema } from '@/lib/validations';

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

    const body = await req.json();
    const validated = contactOutcomeSchema.parse({
      applicationId: id,
      contactStatus: body.contactStatus,
      internalNotes: body.internalNotes,
    });

    const application = await updateContactStatus({
      applicationId: validated.applicationId,
      contactStatus: validated.contactStatus,
      internalNotes: validated.internalNotes,
      adminUser: auth,
    });

    return NextResponse.json({ success: true, application });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
