import { NextRequest, NextResponse } from 'next/server';
import { getAdminUsers, createAdminUser, toggleAdminStatus, deleteAdminUser } from '@/lib/store';
import { getAuthFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthFromRequest(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: 'UNAUTHORIZED' }, { status: 401 });
    }

    // Only superadmin can list other admins
    if (auth.role !== 'superadmin') {
      return NextResponse.json({ success: false, error: 'FORBIDDEN' }, { status: 403 });
    }

    const admins = await getAdminUsers();
    return NextResponse.json({ success: true, admins });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthFromRequest(req);
    if (!auth || auth.role !== 'superadmin') {
      return NextResponse.json(
        {
          success: false,
          error: 'FORBIDDEN_SUPERADMIN_ONLY',
          message: 'Faqat Bosh Administrator (Superadmin) yangi admin hisobini yarata oladi. Siz hozir oddiy admin hisobidasiz.',
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { email, fullName, password } = body;

    if (!email || !fullName || !password) {
      return NextResponse.json(
        { success: false, error: 'Email, Full Name, and Password are required' },
        { status: 400 }
      );
    }

    const newAdmin = await createAdminUser(
      { email, fullName, role: 'admin', password },
      auth
    );

    return NextResponse.json({ success: true, user: newAdmin });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await getAuthFromRequest(req);
    if (!auth || auth.role !== 'superadmin') {
      return NextResponse.json({ success: false, error: 'FORBIDDEN_SUPERADMIN_ONLY' }, { status: 403 });
    }

    const body = await req.json();
    const { adminId } = body;

    if (!adminId) {
      return NextResponse.json({ success: false, error: 'adminId is required' }, { status: 400 });
    }

    const updated = await toggleAdminStatus(adminId, auth);
    return NextResponse.json({ success: true, user: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await getAuthFromRequest(req);
    if (!auth || auth.role !== 'superadmin') {
      return NextResponse.json({ success: false, error: 'FORBIDDEN_SUPERADMIN_ONLY' }, { status: 403 });
    }
    const { adminId } = await req.json();
    if (!adminId || typeof adminId !== 'string') {
      return NextResponse.json({ success: false, error: 'adminId is required' }, { status: 400 });
    }
    await deleteAdminUser(adminId, auth);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
