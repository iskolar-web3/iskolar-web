import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { JsonLd } from "@/components/JsonLd";
import Navbar from "@/components/landing/Navbar";
import { products } from "@/components/landing/products";
import ProductsExperience from "@/components/landing/products-page/ProductsExperience";
import { ScrollToTop } from "@/components/landing/ScrollToTop";
import { SEO } from "@/components/SEO";
import { useSmoothScroll } from "@/hooks/useSmoothScroll";
import { breadcrumbJsonLd } from "@/lib/seo";

const Footer = lazy(() =>
	import("@/components/landing/sections/Footer").then((m) => ({
		default: m.Footer,
	})),
);

export const Route = createFileRoute("/_landing/products")({
	component: ProductsPage,
});

const SITE = "https://www.iskolar.io";

// Names come from products.ts, so the description follows the product list.
const productNames = new Intl.ListFormat("en", {
	style: "long",
	type: "conjunction",
}).format(products.map((p) => p.name));

const description = `Explore ${productNames}, the iSkolar products that support Filipino students from senior high to their first job.`;

function ProductsPage() {
	useSmoothScroll();

	return (
		<main className="cursor-academic relative isolate min-h-screen bg-background text-secondary">
			<SEO
				title="Products for Filipino Students"
				description={description}
				canonicalPath="/products"
			/>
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
								url: p.href?.startsWith("http")
									? p.href
									: `${SITE}${p.href ?? `/products#${p.id}`}`,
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
