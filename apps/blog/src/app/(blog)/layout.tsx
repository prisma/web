import { Footer } from "@/components/chrome/Footer";
import { NavigationWrapper } from "@/components/navigation-wrapper";
import { UtmPersistence } from "@/components/utm-persistence";
import { getNavLinks } from "@/lib/nav-links";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <UtmPersistence />
      {/* As on the site (apps/site/src/app/layout.tsx). */}
      <a
        href="#main-content"
        className="absolute top-3 left-3 z-100 -translate-y-[200%] rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background no-underline focus:translate-y-0"
      >
        Skip to content
      </a>
      <NavigationWrapper links={getNavLinks()} />
      <div id="main-content" tabIndex={-1} className="outline-none" />
      {children}
      <Footer />
    </>
  );
}
