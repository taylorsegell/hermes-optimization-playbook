import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Inter } from "next/font/google";
import { AppRootProvider } from "@/components/AppRootProvider";
import { KeyboardNav, type NavPage } from "@/components/KeyboardNav";
import { source } from "@/lib/source";
import { OG_IMAGE, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";
import "../style.css";
import "../src/overrides.css";

const interVariable = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const geistMono = localFont({
  src: "../public/fonts/GeistMono-Medium.woff2",
  variable: "--font-geist-mono",
  display: "swap",
  weight: "500",
});

// Heading face: Inter Display from Arkitect UI (SIL OFL, see public/fonts/Inter-OFL.txt),
// exposed under the CSS variable the upstream styles expect.
const headingFont = localFont({
  src: [
    { path: "../public/fonts/inter-display-normal-400.woff2", weight: "400" },
    { path: "../public/fonts/inter-display-normal-500.woff2", weight: "500" },
  ],
  variable: "--font-analog",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s - ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: { type: "website", siteName: SITE_NAME, images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
};

export const viewport: Viewport = {
  colorScheme: "dark light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      // Dark until the theme script says otherwise, so a page without
      // JavaScript still gets the default look.
      className={`dark ${interVariable.variable} ${geistMono.variable} ${headingFont.variable}`}
    >
      <body className="font-sans antialiased">
        <AppRootProvider i18n={{ locale: "en" }}>
          {children}
          <KeyboardNav pages={readingOrder()} />
        </AppRootProvider>
      </body>
    </html>
  );
}

/** Every guide page in sidebar order, for the previous/next shortcuts. */
function readingOrder(): NavPage[] {
  type Node = {
    type?: string;
    url?: string;
    name?: unknown;
    index?: Node;
    children?: Node[];
  };
  const out: NavPage[] = [];
  const add = (node?: Node) => {
    if (node?.url && !out.some((p) => p.url === node.url)) {
      out.push({ url: node.url, name: typeof node.name === "string" ? node.name : "" });
    }
  };
  const walk = (nodes: Node[] = []) => {
    for (const node of nodes) {
      if (node.type === "folder") {
        add(node.index);
        walk(node.children);
      } else if (node.type === "page") {
        add(node);
      }
    }
  };
  walk((source.getPageTree() as unknown as { children: Node[] }).children);
  return out;
}
