import { NextResponse } from "next/server";
import { getNeonVsSupabaseFacts } from "../neon-vs-supabase/facts";

/** Machine-readable comparison facts, each value with a source URL and dateChecked. */
export function GET() {
  return NextResponse.json(getNeonVsSupabaseFacts(), {
    headers: {
      "Cache-Control": "public, max-age=300, s-maxage=3600",
    },
  });
}
