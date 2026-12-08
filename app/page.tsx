import ColorMixerApp from "../color-mixer-app";
import { MixingGuide } from "../components/mixing-guide";

/*
 * The host graph. blode.co/color-mixer is a path on blode.co behind a rewrite,
 * not a site of its own, so the Person, Organization and WebSite nodes are
 * referenced by @id and never redefined here. The Person id was
 * `blode.co/#matthew-blode`, which matched nothing blode.co publishes and so
 * resolved to a second, empty person. Contract:
 * blode-co/apps/web/.claude/knowledge/zone-conventions.md
 */
const personId = "https://blode.co/#person";
const orgId = "https://blode.co/#organization";
const websiteId = "https://blode.co/#website";
const breadcrumbId = "https://blode.co/color-mixer/#breadcrumb";
const appId = "https://blode.co/color-mixer/#app";
const description =
  "A free online colour mixer that blends like real paint, so blue and yellow make green. Mix artist pigments in your browser. Requires WebGPU.";

// One @graph with stable @ids, so each entity is defined once and referenced
// by @id rather than duplicated inline.
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "https://blode.co/color-mixer/#webpage",
      name: "Online Colour Mixer",
      // No trailing slash, matching alternates.canonical in app/layout.tsx.
      url: "https://blode.co/color-mixer",
      description,
      inLanguage: "en-GB",
      isPartOf: { "@id": websiteId },
      creator: { "@id": personId },
      publisher: { "@id": orgId },
      breadcrumb: { "@id": breadcrumbId },
      mainEntity: { "@id": appId },
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: "https://blode.co/color-mixer/opengraph-image",
      },
    },
    // No aggregateRating or review: the only ones available would be ours, and
    // Google's review policy forbids self-written ratings. That leaves the node
    // ineligible for the software app rich result, which is fine; it is here to
    // say what the page is, and every claim in it is visible on the page.
    {
      "@type": "WebApplication",
      "@id": appId,
      name: "Colour Mixer",
      url: "https://blode.co/color-mixer",
      description,
      applicationCategory: "DesignApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires a browser with WebGPU",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      featureList: [
        "Pigment mixing with Mixbox",
        "Artist palette with Colour Index names",
        "Paint and smudge brushes",
      ],
      creator: { "@id": personId },
      inLanguage: "en-GB",
    },
    // Starts at the blode.co root, not at this zone. The root crumb is named
    // for the person rather than "Home": it is the one piece of chrome this
    // page shows above the fold. `components/zone-breadcrumb` renders the same
    // trail visibly and Google treats a mismatch as a markup error, so the two
    // change together.
    {
      "@type": "BreadcrumbList",
      "@id": breadcrumbId,
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Matthew Blode",
          item: "https://blode.co/",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Projects",
          item: "https://blode.co/projects",
        },
        {
          "@type": "ListItem",
          position: 3,
          name: "Colour Mixer",
          item: "https://blode.co/color-mixer",
        },
      ],
    },
  ],
};

export default function Page() {
  return (
    <>
      <script
        // Constants only; keeps the schema.org data from the previous document shell.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        type="application/ld+json"
      />
      <main>
        <ColorMixerApp />
        <MixingGuide />
      </main>
    </>
  );
}
