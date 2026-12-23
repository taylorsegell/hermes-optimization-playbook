import { source } from "@/lib/source";
import { SharedDocsLayout } from "@/components/layout";

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SharedDocsLayout tree={source.getPageTree()}>{children}</SharedDocsLayout>
  );
}
