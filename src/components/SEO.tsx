import { Helmet } from "react-helmet-async";
import type { CmsSeo } from "@/lib/cms/schema";
import { SEO_DEFAULTS } from "@/lib/seo";

export interface SEOProps {
	title?: string;
	description?: string;
	image?: string;
	/** Describes the share image for people who cannot see it. */
	imageAlt?: string;
	canonicalPath?: string;
	noindex?: boolean;
	ogType?: "website" | "article" | "profile";
	/** Use `title` exactly as given, without the "iSkolar | " prefix. For pages that lead with a name. */
	absoluteTitle?: boolean;
}

export function SEO({
	title,
	description = SEO_DEFAULTS.defaultDescription,
	image = SEO_DEFAULTS.defaultImage,
	imageAlt,
	canonicalPath,
	noindex = false,
	ogType = "website",
	absoluteTitle = false,
}: SEOProps) {
	const fullTitle = title
		? absoluteTitle
			? title
			: `${SEO_DEFAULTS.siteName} | ${title}`
		: SEO_DEFAULTS.defaultTitle;

	const absoluteImage = image.startsWith("http")
		? image
		: `${SEO_DEFAULTS.baseUrl}${image}`;

	const canonicalUrl = canonicalPath
		? `${SEO_DEFAULTS.baseUrl}${canonicalPath}`
		: undefined;

	if (noindex) {
		return (
			<Helmet>
				<title>{fullTitle}</title>
				<meta name="robots" content="noindex,nofollow" />
			</Helmet>
		);
	}

	return (
		<Helmet>
			<title>{fullTitle}</title>
			<meta name="description" content={description} />
			<meta name="robots" content="index,follow" />
			{canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
			<meta property="og:type" content={ogType} />
			<meta property="og:site_name" content={SEO_DEFAULTS.siteName} />
			<meta property="og:title" content={fullTitle} />
			<meta property="og:description" content={description} />
			<meta property="og:image" content={absoluteImage} />
			{imageAlt && <meta property="og:image:alt" content={imageAlt} />}
			{canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
			<meta name="twitter:card" content="summary_large_image" />
			<meta name="twitter:title" content={fullTitle} />
			<meta name="twitter:description" content={description} />
			<meta name="twitter:image" content={absoluteImage} />
			{imageAlt && <meta name="twitter:image:alt" content={imageAlt} />}
		</Helmet>
	);
}

/** A page's SEO fields from the CMS: the title is used exactly as written. */
export function PageSEO({
	seo,
	...props
}: { seo: CmsSeo } & Omit<
	SEOProps,
	"title" | "description" | "image" | "imageAlt" | "absoluteTitle"
>) {
	return (
		<SEO
			{...props}
			title={seo.title}
			absoluteTitle
			description={seo.description}
			image={seo.image.src}
			imageAlt={seo.image.alt}
		/>
	);
}
