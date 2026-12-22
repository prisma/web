import { NextResponse } from "next/server";
import { getMonthlyDownloads } from "@/lib/extensions/downloads";
import { prefillFromManifest } from "@/lib/extensions/npm-manifest";
import { fetchNpmManifest, SubmissionError, submissionSchema } from "@/lib/extensions/submission";

/**
 * GET /api/extensions/npm?package=<name>: what the submission form can fill
 * in from the package's latest package.json, and its npm downloads over the
 * last 30 days for the preview card (null when npm has no count). The form asks here rather than
 * the registry because the site's Content Security Policy does not allow the
 * browser to connect to registry.npmjs.org.
 */
export async function GET(request: Request) {
  const name = submissionSchema.shape.package.safeParse(
    new URL(request.url).searchParams.get("package") ?? "",
  );
  if (!name.success) {
    return NextResponse.json({ error: name.error.issues[0].message }, { status: 400 });
  }
  try {
    const [manifest, downloads] = await Promise.all([
      fetchNpmManifest(name.data),
      getMonthlyDownloads(name.data),
    ]);
    return NextResponse.json(
      manifest === null
        ? { found: false }
        : { found: true, prefill: prefillFromManifest(manifest), downloads },
      { headers: { "cache-control": "public, max-age=60, s-maxage=300" } },
    );
  } catch (error) {
    const status = error instanceof SubmissionError ? error.status : 502;
    return NextResponse.json({ error: "Could not reach the npm registry." }, { status });
  }
}
