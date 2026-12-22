import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

// Content lives in MongoDB, which is not reachable while the Docker image is
// built. Prerendering would bake the sample content into every deployment.
export const dynamic = "force-dynamic";

export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <Navbar />
      <div id="main-content" className="flex-1">{children}</div>
      <Footer />
    </div>
  );
}
