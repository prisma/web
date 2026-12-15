import type { TermsSection } from "./terms";

// Section 23 of the Terms of Service: the Affiliate Program (added 2026-12-08).
// Modelled on how Railway handles it (no separate affiliate agreement; a short
// clause in the general terms that points to the program page for the
// numbers), written in Prisma's own words. The rates and payout details live
// on /affiliates and are incorporated by reference, so they can change there.
// Pending legal review before release, including a new effective date for
// the Terms. Kept in its own file so the clause is easy to review and edit.
//
// /partners/tos (Tolt's terms URL) redirects to this section's anchor,
// "23.-affiliate-program" (see next.config.mjs).
export const termsAffiliateSection: TermsSection = {
  title: "23. Affiliate Program",
  content: (
    <>
      <p>
        Prisma runs an affiliate program (the &quot;Affiliate Program&quot;) for people who
        recommend the Prisma Services to their audience. If you take part in it, this Section
        applies to you in addition to the rest of these Terms. The current commission rate, referral
        tracking period, payout schedule and minimum payout are set out on the Affiliate Program
        page at <a href="/affiliates">prisma.io/affiliates</a> (the &quot;Program Page&quot;), which
        forms part of this Section.
      </p>
      <ul>
        <li>
          <b>Joining:</b> You must apply, and Prisma decides on each application at its own
          discretion. You must be at least 18 years old. Prisma team members and residents of
          sanctioned countries cannot take part.
        </li>
        <li>
          <b>Referrals:</b> Commission is earned only on new customers who sign up through your own
          referral link. Accounts or workspaces that you own or control do not count as referrals.
        </li>
        <li>
          <b>Promotion:</b> You must make clear to your audience that you earn a commission, as
          required by applicable law and guidance such as the FTC&apos;s endorsement guidelines. You
          must not send spam, generate fraudulent or artificial traffic, or bid on Prisma&apos;s
          names or trademarks in paid search.
        </li>
        <li>
          <b>Commission and payouts:</b> You earn commission on what referred workspaces pay for as
          long as you remain in the Affiliate Program; it stops when you leave or are removed.
          Payouts are made through Tolt and are also subject to Tolt&apos;s payout terms. Prisma may
          withhold or reverse commission that results from fraud or from a breach of these Terms.
        </li>
        <li>
          <b>Removal and changes:</b> Prisma may remove you from the Affiliate Program if you breach
          these Terms. Prisma may also remove you if your referral link receives no clicks at all
          for six (6) consecutive months; this is at Prisma&apos;s discretion and does not happen
          automatically. Prisma may change or end the Affiliate Program; significant changes take
          effect thirty (30) days after they are posted on the Program Page.
        </li>
        <li>
          <b>Relationship:</b> Taking part in the Affiliate Program does not make you Prisma&apos;s
          agent or partner, or create a joint venture between you and Prisma.
        </li>
      </ul>
    </>
  ),
};
