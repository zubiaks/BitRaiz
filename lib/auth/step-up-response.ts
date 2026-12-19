import { NextResponse } from "next/server";
import {
  REAUTH_ERROR,
  REAUTH_MESSAGE,
  STEP_UP_MINUTES,
} from "@/lib/auth/step-up";

export function reauthRequiredResponse() {
  return NextResponse.json(
    {
      error: REAUTH_ERROR,
      message: REAUTH_MESSAGE,
      stepUpMinutes: STEP_UP_MINUTES,
    },
    { status: 403 },
  );
}
