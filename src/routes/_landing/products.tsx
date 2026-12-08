import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { JsonLd } from "@/components/JsonLd";
import Navbar from "@/components/landing/Navbar";
import ProductsExperience from "@/components/landing/products-page/ProductsExperience";
import { ScrollToTop } from "@/components/landing/ScrollToTop";
import { PageSEO } from "@/components/SEO";
import { useSmoothScroll } from "@/hooks/useSmoothScroll";
import { currentSiteContentQueryOptions, useSiteContent } from "@/lib/cms/queries";
import { isExternalHref } from "@/lib/cms/derive";
import type { Product } from "@/lib/cms/schema";
import { breadcrumbJsonLd } from "@/lib/seo";

const Footer = lazy(() =>
	import("@/components/landing/sections/Footer").then((m) => ({
		default: m.Footer,
	})),
);

export const Route = createFileRoute("/_landing/products")({
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(currentSiteContentQueryOptions()),
	component: ProductsPage,
});

const SITE = "https://www.iskolar.io";

// The product's own page when its button links somewhere on the web or this
// site, otherwise its stop on the Products page.
function productUrl(product: Product): string {
	const { visible, href } = product.button;
	if (visible && isExternalHref(href)) return href;
	if (visible && href.startsWith("/")) return `${SITE}${href}`;
	return `${SITE}/products#${product.id}`;
}

function ProductsPage() {
	const content = useSiteContent();
	const products = content.products.items;
	const { seo } = content.productsPage;
	const description = seo.description;
	useSmoothScroll();

	return (
		<main className="cursor-academic relative isolate min-h-screen bg-background text-secondary">
			<PageSEO seo={seo} canonicalPath="/products" />
			<JsonLd
				data={{
					"@context": "https://schema.org",
					"@type": "CollectionPage",
					name: "iSkolar Products",
					url: `${SITE}/products`,
					description,
					isPartOf: {
						"@type": "WebSite",
						name: "iSkolar",
						url: SITE,
					},
					breadcrumb: breadcrumbJsonLd([
						{ name: "Home", path: "/" },
						{ name: "Products", path: "/products" },
					]),
					mainEntity: {
						"@type": "ItemList",
						numberOfItems: products.length,
						itemListElement: products.map((p, index) => ({
							"@type": "ListItem",
							position: index + 1,
							item: {
								"@type": "SoftwareApplication",
								name: p.name,
								description: `${p.tagline} ${p.description}`,
								url: productUrl(p),
								applicationCategory: "EducationalApplication",
								audience: { "@type": "Audience", audienceType: p.audience },
								provider: {
									"@type": "Organization",
									name: "iSkolar",
									url: SITE,
								},
							},
						})),
					},
				}}
			/>
			<Navbar />

			<ProductsExperience />

			{/* The footer rises over the deep water like a sheet. */}
			<div className="relative z-10 -mt-10 rounded-t-[2.5rem] bg-background">
				<Suspense fallback={<div className="min-h-[40vh]" />}>
					<Footer />
				</Suspense>
			</div>
			<ScrollToTop />
		</main>
	);
}
