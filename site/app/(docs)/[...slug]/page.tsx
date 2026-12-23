import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { source } from "@/lib/source";
import { DocsChromePage } from "@/components/DocsChromePage";
import { SITE_DESCRIPTION } from "@/lib/site";

type PageProps = {
  params: Promise<{ slug: string[] }>;
};

export default async function DocPage({ params }: PageProps) {
  const { slug } = await params;
  const page = source.getPage(slug);
  if (!page) notFound();
  return <DocsChromePage page={page} />;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = source.getPage(slug);
  if (!page) return { title: "Not Found" };
  return {
    title: page.data.seoTitle ?? page.data.title,
    description: page.data.description ?? SITE_DESCRIPTION,
    alternates: { canonical: page.data.canonical ?? page.url },
    robots: page.data.noindex ? { index: false } : undefined,
  };
}

export function generateStaticParams() {
  return source.generateParams();
}
