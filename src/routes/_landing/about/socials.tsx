import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { JsonLd } from "@/components/JsonLd";
import AnimatedBackground from "@/components/landing/AnimatedBackground";
import Navbar from "@/components/landing/Navbar";
import { ScrollToTop } from "@/components/landing/ScrollToTop";
import { PageSEO } from "@/components/SEO";
import { useSmoothScroll } from "@/hooks/useSmoothScroll";
import { currentSiteContentQueryOptions, useSiteContent } from "@/lib/cms/queries";
import { breadcrumbJsonLd } from "@/lib/seo";

const SocialsSection = lazy(() => import("@/components/landing/about/Socials"));
const Footer = lazy(() =>
	import("@/components/landing/sections/Footer").then((m) => ({
		default: m.Footer,
	})),
);

export const Route = createFileRoute("/_landing/about/socials")({
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(currentSiteContentQueryOptions()),
	component: SocialsPage,
});

function SocialsPage() {
	const { seo, items } = useSiteContent().socials;
	const description = seo.description;
	// Communities (the Facebook group) are not iSkolar profiles, so they stay out
	// of sameAs, which should only list accounts the organization itself runs.
	const officialProfiles = items.filter((s) => s.kind === "profile");
	useSmoothScroll();

	return (
		<main className="cursor-academic relative isolate min-h-screen bg-background text-secondary">
			<PageSEO seo={seo} canonicalPath="/about/socials" />
			<JsonLd
				data={{
					"@context": "https://schema.org",
					"@type": "WebPage",
					name: "iSkolar Socials",
					url: "https://www.iskolar.io/about/socials",
					description,
					isPartOf: {
						"@type": "WebSite",
						name: "iSkolar",
						url: "https://www.iskolar.io",
					},
					breadcrumb: breadcrumbJsonLd([
						{ name: "Home", path: "/" },
						{ name: "About", path: "/about" },
						{ name: "Socials", path: "/about/socials" },
					]),
					mainEntity: {
						"@type": "Organization",
						name: "iSkolar",
						url: "https://www.iskolar.io",
						sameAs: officialProfiles.map((s) => s.href),
					},
				}}
			/>
			<Navbar />
			<AnimatedBackground />

			<div className="pt-20">
				<Suspense fallback={<div className="min-h-[50vh]" />}>
					<SocialsSection />
					<Footer />
				</Suspense>
			</div>
			<ScrollToTop />
		</main>
	);
}
