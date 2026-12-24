import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Footer, NavbarDocs } from "@/components/layout";
import { InlineMarkdown } from "@/components/InlineMarkdown";
import { OrbitScene, type OrbitPanel } from "@/components/interactive/OrbitScene";
import { ReadingPaths } from "@/components/interactive/ReadingPaths";
import { TopTen } from "@/components/interactive/TopTen";
import { TemplateViewer } from "@/components/interactive/TemplateViewer";
import { TokenBudgetCalculator } from "@/components/interactive/TokenBudgetCalculator";
import { chapters, guideData } from "@/lib/guide-data";
import { JsonLd } from "@/components/JsonLd";
import {
  AUTHOR,
  OG_IMAGE,
  REPO_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: SITE_TITLE },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    images: [OG_IMAGE],
  },
};

const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      alternateName: guideData.title,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#publisher` },
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#publisher`,
      name: AUTHOR.name,
      url: SITE_URL,
      sameAs: [AUTHOR.url, REPO_URL],
    },
  ],
};

function SectionHeading({
  id,
  eyebrow,
  title,
  lead,
}: {
  id: string;
  eyebrow: string;
  title: string;
  lead?: ReactNode;
}) {
  return (
    <div className="mb-8 flex max-w-2xl flex-col gap-3">
      <p className="eyebrow font-mono text-xs uppercase tracking-wider text-text-tertiary">
        {eyebrow}
      </p>
      <h2
        id={`${id}-title`}
        className="font-analog text-2xl font-medium tracking-tight text-text-primary sm:text-3xl"
      >
        {title}
      </h2>
      {lead && <p className="text-text-secondary">{lead}</p>}
    </div>
  );
}

const sectionClass =
  "scroll-mt-20 border-t border-line-structure px-4 py-14 sm:px-8 sm:py-20";

function Section({
  id,
  eyebrow,
  title,
  lead,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  lead?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={sectionClass}>
      <SectionHeading id={id} eyebrow={eyebrow} title={title} lead={lead} />
      {children}
    </section>
  );
}

export default function HomePage() {
  const { budget } = guideData;
  const hours = Math.round(guideData.totalMinutes / 60);
  const prefix = budget.systemPrompt + budget.toolSchemas;
  const stats = [
    [String(chapters.length), "chapters"],
    [`~${hours}h`, "to read it all"],
    [String(guideData.templates.length), "config templates"],
    [String(guideData.skills.length), "skills"],
  ];

  const chapterPanel = (number: number): OrbitPanel => {
    const chapter = chapters.find((c) => c.number === number);
    return chapter
      ? {
          kind: "chapter",
          number,
          title: chapter.title.split(":")[0],
          minutes: chapter.minutes,
        }
      : { kind: "blank" };
  };
  const tokens = (n: number) => n.toLocaleString("en-US");
  // Order follows the ring's slots: the first five face the reader on load.
  const orbitPanels: OrbitPanel[] = [
    chapterPanel(5),
    { kind: "stat", value: tokens(prefix), label: "tokens on every call" },
    { kind: "code", text: "hermes prompt-size" },
    chapterPanel(7),
    {
      kind: "stat",
      value: `\u2212${tokens(budget.toolSchemas - budget.toolSchemasTrimmed)}`,
      label: "with browser and tts off",
      accent: true,
    },
    chapterPanel(3),
    chapterPanel(13),
    { kind: "blank" },
    { kind: "blank" },
    chapterPanel(8),
    chapterPanel(15),
    { kind: "code", text: "hermes insights --days 7" },
    chapterPanel(11),
    { kind: "blank" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-surface-bg">
      <JsonLd data={homeJsonLd} />
      <NavbarDocs skipTo="#content" />
      <main id="content" className="flex-1">
        {/* Fills the first screen below the nav, so the next section only appears on scroll. */}
        <section className="home-hero flex min-h-[calc(100svh-var(--lf-nav-primary-height))] flex-col border-b border-line-structure bg-surface-1">
          <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-5 px-4 pt-14 text-center sm:px-8 sm:pt-16">
            <p className="eyebrow font-mono text-xs uppercase tracking-wider text-text-tertiary">
              Verified against Hermes Agent {guideData.version}
            </p>
            <h1 className="text-balance font-analog text-4xl font-medium leading-[1.05] text-text-primary sm:text-6xl">
              {guideData.tagline}
            </h1>
            <p className="max-w-xl text-pretty text-text-secondary">
              <InlineMarkdown text={guideData.lead} />
            </p>
            <div className="relative z-10 flex flex-wrap items-center justify-center gap-3">
              <Link href="/guide/00-introduction" className="ark-btn ark-btn-accent">
                Start the guide
                <ArrowRight aria-hidden />
              </Link>
              <Link href="/cheatsheet" className="ark-btn ark-btn-secondary">
                Cheat sheet
              </Link>
            </div>
          </div>
          <div className="mx-auto mt-4 w-full max-w-[1200px] sm:-mt-14">
            <OrbitScene
              alt="Marble bust of Hermes in a winged helmet and mirrored sunglasses, circled by a ring of guide chapters and token counts."
              panels={orbitPanels}
              left={stats.slice(0, 2).map(([value, label]) => ({ value, label }))}
              right={stats.slice(2).map(([value, label]) => ({ value, label }))}
            />
          </div>
          <dl className="grid grid-cols-2 gap-px border-t border-[var(--line-frame)] bg-[var(--line-table-divider)] md:sr-only">
            {stats.map(([value, label]) => (
              <div key={label} className="flex flex-col gap-0.5 bg-[var(--surface-table)] px-4 py-3.5">
                <dd className="font-mono text-2xl tracking-tighter text-text-primary">{value}</dd>
                <dt className="text-sm text-text-tertiary">{label}</dt>
              </div>
            ))}
          </dl>
        </section>

        <div className="mx-auto w-full max-w-5xl border-x border-line-structure bg-surface-1">
        <section id="start" aria-labelledby="start-title" className={sectionClass}>
          <ReadingPaths
            heading={
              <SectionHeading
                id="start"
                eyebrow="Reading paths"
                title="Where do we start?"
                lead="Pick the line that sounds like you. Each path is a short reading order through the guide."
              />
            }
          />
        </section>

        <Section
          id="budget"
          eyebrow="Token budget"
          title={guideData.closing}
          lead={
            <>
              A default install sends about {prefix.toLocaleString("en-US")}{" "}
              tokens on every call before your first word. See what that costs
              you, and what the two cheapest fixes save.
            </>
          }
        >
          <TokenBudgetCalculator />
        </Section>

        <TopTen />

        <Section
          id="templates"
          eyebrow="Config templates"
          title="Drop-in configs"
          lead="Every key exists in the pinned release. Copy what applies into config.yaml."
        >
          <TemplateViewer />
        </Section>

        <Section id="guide" eyebrow="Contents" title={guideData.title}>
          <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2">
            {guideData.parts.map((part) => (
              <div key={part.name}>
                <h3 className="mb-2 border-b border-line-structure pb-2 text-sm font-medium text-text-primary">
                  {part.name}
                </h3>
                <ul>
                  {part.chapters.map((chapter) => (
                    <li key={chapter.href}>
                      <Link
                        href={chapter.href}
                        className="group flex items-baseline gap-3 py-1.5 pointer-coarse:py-3 text-sm text-text-secondary transition-colors hover:text-text-primary"
                      >
                        <span className="w-5 font-mono text-xs text-text-tertiary">
                          {chapter.number}
                        </span>
                        <span className="flex-1">{chapter.title}</span>
                        <span className="font-mono text-xs text-text-tertiary">
                          {chapter.minutes} min
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <h3 className="mb-2 border-b border-line-structure pb-2 text-sm font-medium text-text-primary">
                Skills
              </h3>
              <ul>
                {guideData.skills.map((skill) => (
                  <li key={skill.href}>
                    <Link
                      href={skill.href}
                      className="flex flex-col py-1.5 pointer-coarse:py-2.5 text-sm text-text-secondary transition-colors hover:text-text-primary"
                    >
                      <span className="font-mono text-xs text-text-primary">
                        {skill.name}
                      </span>
                      {skill.description}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-12 flex flex-col gap-5 border-t border-line-structure pt-8 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-md text-pretty text-text-secondary">
              <span className="block font-analog text-xl font-medium tracking-tight text-text-primary">
                Start at the introduction.
              </span>
              Where to begin and the changes that matter most, in one short
              chapter.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/guide/00-introduction" className="ark-btn ark-btn-accent">
                Start the guide
                <ArrowRight aria-hidden />
              </Link>
              <Link href="/guide" className="ark-btn ark-btn-secondary">
                Browse the whole guide
              </Link>
            </div>
          </div>
        </Section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
