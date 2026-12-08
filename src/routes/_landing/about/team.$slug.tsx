import { createFileRoute, notFound } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { JsonLd } from "@/components/JsonLd";
import AnimatedBackground from "@/components/landing/AnimatedBackground";
import Navbar from "@/components/landing/Navbar";
import { ScrollToTop } from "@/components/landing/ScrollToTop";
import { NotFoundPage } from "@/components/NotFound";
import { SEO } from "@/components/SEO";
import { useSmoothScroll } from "@/hooks/useSmoothScroll";
import { findMember, listedMembers, memberPath } from "@/lib/cms/derive";
import { currentSiteContentQueryOptions, useSiteContent } from "@/lib/cms/queries";
import {
	memberDescription,
	memberImage,
	memberTitle,
	profilePageJsonLd,
} from "@/lib/teamSeo";

const TeamProfile = lazy(
	() => import("@/components/landing/about/TeamProfile"),
);
const Footer = lazy(() =>
	import("@/components/landing/sections/Footer").then((m) => ({
		default: m.Footer,
	})),
);

export const Route = createFileRoute("/_landing/about/team/$slug")({
	// Every member in the CMS has a page here, including ones added after the
	// last build. Members of a hidden group have no page.
	loader: async ({ context, params }) => {
		const { content } = await context.queryClient.ensureQueryData(
			currentSiteContentQueryOptions(),
		);
		const member = findMember(content, params.slug);
		if (!member || !listedMembers(content).includes(member)) throw notFound();
		return member.slug;
	},
	component: TeamMemberPage,
	// An unknown slug still answers 200 on the static host, so keep it out of the index.
	notFoundComponent: () => (
		<>
			<SEO title="Team member not found" noindex />
			<NotFoundPage />
		</>
	),
});

function TeamMemberPage() {
	const slug = Route.useLoaderData();
	const content = useSiteContent();
	useSmoothScroll();
	// Read from the live content so preview edits show without a reload.
	const member = findMember(content, slug);
	if (!member) return <NotFoundPage />;
	const image = memberImage(content, member);

	return (
		<main className="cursor-academic relative isolate min-h-screen bg-background text-secondary">
			<SEO
				title={memberTitle(content, member)}
				absoluteTitle
				description={memberDescription(content, member)}
				canonicalPath={memberPath(member)}
				image={image.src}
				imageAlt={image.alt}
				ogType="profile"
			/>
			<JsonLd data={profilePageJsonLd(content, member)} />
			<Navbar />
			<AnimatedBackground />

			<div className="pt-20">
				<Suspense fallback={<div className="min-h-[50vh]" />}>
					<TeamProfile member={member} />
					<Footer />
				</Suspense>
			</div>
			<ScrollToTop />
		</main>
	);
}
