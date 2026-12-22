import PipelineContent from "./_components/PipelineContent";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "How qminh.com Ships Itself | Quang Minh",
  description:
    "An interactive walkthrough of the real CI/CD pipeline, tech stack, and infrastructure behind this website.",
  path: "/projects/qminh-flow",
});

export default function QminhFlowPage() {
  return <PipelineContent />;
}
