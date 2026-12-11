import { createPageMetadata } from "@/lib/page-metadata";
import { LegalPage } from "@/components/sections/legal-page";
import { partnersTosLastUpdated, partnersTosSections } from "@/data/partners-tos";

// The partner terms that partners accept when they sign up at
// partners.prisma.io. Tolt links here (Program settings → Sign-up → Terms
// link), so this path must stay stable. The text was ported in #7712 but no
// route rendered it, so the link returned 404.
export const metadata = createPageMetadata({
  title: "Partner Terms of Service",
  description: "Read the terms for Prisma's partner and affiliate program.",
  path: "/partners/tos",
  ogKicker: "Legal",
});

export default function PartnersTosPage() {
  return (
    <LegalPage
      title="Partner Terms of Service"
      effectiveDate={partnersTosLastUpdated}
      sections={partnersTosSections}
    />
  );
}
