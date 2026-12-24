import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { source } from "@/lib/source";
import { DocsChromePage } from "@/components/DocsChromePage";
import { JsonLd } from "@/components/JsonLd";
import {
  AUTHOR,
  OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from "@/lib/site";

type PageProps = {
  params: Promise<{ slug: string[] }>;
};

type DocPageData = NonNullable<ReturnType<typeof source.getPage>>;

const isoDate = (value: unknown): string | undefined => {
  if (value == null) return undefined;
  const date = new Date(value as string | number | Date);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

/** Home > each parent page that exists > this page. */
function breadcrumbs(page: DocPageData) {
  const trail = [{ name: SITE_NAME, url: SITE_URL }];
  for (let depth = 1; depth < page.slugs.length; depth++) {
    const parent = source.getPage(page.slugs.slice(0, depth));
    if (parent) trail.push({ name: parent.data.title, url: `${SITE_URL}${parent.url}` });
  }
  trail.push({ name: page.data.title, url: `${SITE_URL}${page.url}` });
  return trail;
}

function pageJsonLd(page: DocPageData) {
  const url = `${SITE_URL}${page.url}`;
  const modified = isoDate(page.data.updated ?? page.data.lastModified);
  const publisher = { "@type": "Organization", name: AUTHOR.name, url: SITE_URL };
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        "@id": `${url}#article`,
        headline: page.data.title,
        description: page.data.description ?? SITE_DESCRIPTION,
        url,
        mainEntityOfPage: url,
        inLanguage: "en",
        image: `${SITE_URL}${page.data.ogImage ?? OG_IMAGE.url}`,
        author: publisher,
        publisher,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        ...(modified ? { dateModified: modified } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs(page).map((crumb, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: crumb.name,
          item: crumb.url,
        })),
      },
    ],
  };
}

export default async function DocPage({ params }: PageProps) {
  const { slug } = await params;
  const page = source.getPage(slug);
  if (!page) notFound();
  return (
    <>
      <JsonLd data={pageJsonLd(page)} />
      <DocsChromePage page={page} />
    </>
  );
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = source.getPage(slug);
  if (!page) return { title: "Not Found" };
  const title = page.data.seoTitle ?? page.data.title;
  const description = page.data.description ?? SITE_DESCRIPTION;
  const image = page.data.ogImage
    ? { url: page.data.ogImage, alt: title }
    : OG_IMAGE;
  return {
    title,
    description,
    alternates: { canonical: page.data.canonical ?? page.url },
    robots: page.data.noindex ? { index: false } : undefined,
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      title,
      description,
      url: page.url,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export function generateStaticParams() {
  return source.generateParams();
}
