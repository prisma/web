import { NextResponse } from "next/server";
import {
  assertNotListed,
  assertPublishedOnNpm,
  listingSlug,
  submissionIssue,
  submissionSchema,
  SubmissionError,
  toRegistryEntry,
} from "@/lib/extensions/submission";

const fieldErrors = (issues: { path: string; message: string }[], status: number) =>
  NextResponse.json({ error: "Check the highlighted fields.", issues }, { status });

/**
 * POST /api/extensions/submit: check a listing against the directory and npm,
 * and prepare the GitHub issue its author posts. Nothing is stored or sent.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "A JSON body is required." }, { status: 400 });
  }

  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    return fieldErrors(issues, 400);
  }

  try {
    const slug = listingSlug(parsed.data);
    assertNotListed({ package: parsed.data.package, slug });
    const npm = await assertPublishedOnNpm(parsed.data.package, parsed.data.repo);
    const today = new Date().toISOString().slice(0, 10);
    const entry = toRegistryEntry(parsed.data, today, npm.repository);
    return NextResponse.json({ slug, issue: submissionIssue(entry, npm) });
  } catch (error) {
    if (error instanceof SubmissionError) {
      // An error about one field goes under that field, like a schema error.
      return error.field
        ? fieldErrors([{ path: error.field, message: error.message }], error.status)
        : NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Extension submission failed", error);
    return NextResponse.json(
      { error: "Something went wrong while checking your listing. Try again later." },
      { status: 500 },
    );
  }
}
