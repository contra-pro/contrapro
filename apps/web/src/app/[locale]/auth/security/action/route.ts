import { type NextRequest } from "next/server";
import { handlePlatformEmail } from "../../../../../auth/platform-email-handler";
export const runtime = "nodejs";
export const maxDuration = 90;
export async function GET(request: NextRequest, { params }: { params: Promise<{ locale: string }> }) { return handlePlatformEmail(request, (await params).locale); }
export async function POST(request: NextRequest, { params }: { params: Promise<{ locale: string }> }) { return handlePlatformEmail(request, (await params).locale); }
