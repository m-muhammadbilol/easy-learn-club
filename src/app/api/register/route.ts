import { NextRequest, NextResponse } from 'next/server';
import { atomicReserveSeat } from '@/lib/store';
import { studentRegistrationSchema } from '@/lib/validations';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = studentRegistrationSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'VALIDATION_FAILED',
          details: validated.error.format(),
        },
        { status: 400 }
      );
    }

    const { sessionId, studentName, studentAge, studentPhone } = validated.data;

    // Atomically reserve seat in database/store
    const result = await atomicReserveSeat({
      sessionId,
      studentName,
      studentAge,
      studentPhone,
    });

    return NextResponse.json({
      success: true,
      message: 'Seat atomically reserved successfully',
      applicationId: result.application.id,
      application: result.application,
      remainingCapacity: result.session.available_capacity,
    });
  } catch (error: any) {
    if (error.message === 'CAPACITY_FULL') {
      return NextResponse.json(
        {
          success: false,
          error: 'CAPACITY_FULL',
          message: 'This session has reached maximum capacity. No seats available.',
        },
        { status: 409 } // Conflict
      );
    }

    if (error.message === 'SESSION_NOT_FOUND') {
      return NextResponse.json(
        {
          success: false,
          error: 'SESSION_NOT_FOUND',
          message: 'The requested session does not exist.',
        },
        { status: 404 }
      );
    }

    console.error('Registration error:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'INTERNAL_ERROR',
        message: 'Internal server error while reserving seat.',
      },
      { status: 500 }
    );
  }
}
