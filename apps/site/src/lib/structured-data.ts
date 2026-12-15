import { SITE_CONTACT_EMAIL } from "@prisma-docs/ui/data/site-footer";
import { getBaseUrl } from "@/lib/url";
import { SITE_NAME, SITE_ORGANIZATION_DESCRIPTION } from "@/lib/site-metadata";

type FaqEntry = {
  question: string;
  answer: string;
};

type ListEntry = {
  name: string;
  url: string;
  description?: string;
};

function absoluteUrl(pathOrUrl: string): string {
  return new URL(pathOrUrl, getBaseUrl()).toString();
}

function toPlainText(value: string): string {
  return (
    value
      .replace(/<[^>]+>/g, " ")
      // The product-page FAQ (lib/faq-answer.tsx) carries a tiny inline syntax
      // the FAQPage JSON-LD must not inherit: links keep the anchor words, code
      // chips keep their contents, both drop their markup. Fences keep the code.
      .replace(/```(?:\w+)?\n?([\s\S]*?)```/g, " $1 ")
      .replace(
        /\[((?:[^[\]\\`]|`[^`]*`)+)\]\((?:\/[^\s)]*|#[^\s)]+|https?:\/\/[^\s)]+)\)(?:\{newtab\})?/g,
        "$1",
      )
      .replace(/`([^`]+)`/g, "$1")
      .replace(/&amp;quot;/g, '"')
      .replace(/&amp;#39;|&amp;apos;/g, "'")
      .replace(/&amp;nbsp;/g, " ")
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

export function createSiteStructuredData() {
  const baseUrl = getBaseUrl();
  // Describes the organization and the site, not the homepage's product
  // pitch; the meta description (SITE_HOME_DESCRIPTION) stays in layout.tsx.
  const description = SITE_ORGANIZATION_DESCRIPTION;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${baseUrl}#organization`,
        name: SITE_NAME,
        url: baseUrl,
        description,
        logo: absoluteUrl("/images/logo.svg"),
        email: SITE_CONTACT_EMAIL,
        contactPoint: [
          {
            "@type": "ContactPoint",
            contactType: "customer support",
            email: "support@prisma.io",
            url: absoluteUrl("/contact"),
            availableLanguage: "English",
          },
          {
            "@type": "ContactPoint",
            contactType: "general enquiries",
            email: SITE_CONTACT_EMAIL,
            availableLanguage: "English",
          },
        ],
        // Prisma Data, Inc.'s Delaware address, as the Terms of Service state it
        // for the copyright agent (lib/legal/terms.tsx).
        address: {
          "@type": "PostalAddress",
          streetAddress: "251 Little Falls Drive",
          addressLocality: "Wilmington",
          addressRegion: "DE",
          postalCode: "19808",
          addressCountry: "US",
        },
        sameAs: [
          "https://github.com/prisma",
          "https://twitter.com/prisma",
          "https://www.linkedin.com/company/prisma-io",
          "https://www.youtube.com/prismadata",
          "https://www.facebook.com/prisma.io/",
        ],
      },
      {
        // The single WebSite entity for prisma.io. Docs and blog deliberately
        // do not declare their own — competing WebSite nodes on one domain give
        // Google more than one candidate for the site name.
        "@type": "WebSite",
        "@id": `${baseUrl}#website`,
        name: SITE_NAME,
        alternateName: "Prisma.io",
        url: baseUrl,
        description,
        publisher: {
          "@id": `${baseUrl}#organization`,
        },
      },
    ],
  };
}

export function createFaqStructuredData(pagePath: string, faqs: FaqEntry[], name: string) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${absoluteUrl(pagePath)}#faq`,
    name,
    url: absoluteUrl(pagePath),
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: toPlainText(faq.answer),
      },
    })),
  };
}

export function createSoftwareApplicationStructuredData({
  path,
  name,
  description,
  applicationCategory = "DeveloperApplication",
  operatingSystem = "Cross-platform",
  license,
  downloadUrl,
  image,
  author,
  offers,
}: {
  path: string;
  name: string;
  description: string;
  applicationCategory?: string;
  /** `null` leaves the property out, for a hosted service that runs on none of the user's systems. */
  operatingSystem?: string | null;
  license?: string;
  downloadUrl?: string;
  /** Screenshot path or URL. */
  image?: string;
  /** Who built it, when it is not Prisma. */
  author?: { name: string; url: string };
  /**
   * Defaults to a free offer. `null` leaves offers out, for a page that does
   * not state a price the markup could repeat.
   */
  offers?: {
    "@type": "Offer";
    price: string;
    priceCurrency: string;
    name?: string;
    description?: string;
  } | null;
}) {
  const url = absoluteUrl(path);
  const baseUrl = getBaseUrl();

  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${url}#software`,
    name,
    description,
    url,
    applicationCategory,
    ...(operatingSystem !== null && { operatingSystem }),
    ...(license && { license }),
    ...(downloadUrl && { downloadUrl }),
    ...(image && { image: absoluteUrl(image) }),
    ...(author && { author: { "@type": "Person", name: author.name, url: author.url } }),
    ...(offers !== null && {
      offers: offers ?? {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    }),
    provider: {
      "@id": `${baseUrl}#organization`,
    },
  };
}

export function createCollectionPageStructuredData({
  path,
  name,
  description,
  items,
}: {
  path: string;
  name: string;
  description: string;
  items: ListEntry[];
}) {
  const url = absoluteUrl(path);

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#collection`,
    name,
    description,
    url,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(item.url),
        name: item.name,
        description: item.description,
      })),
    },
  };
}

/**
 * BreadcrumbList JSON-LD for a page, from the site root down. Each item is a
 * name and a site path; the last item is the page itself.
 */
export function createBreadcrumbStructuredData(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
