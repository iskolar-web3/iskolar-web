// Content model for the public website CMS.
//
// SHARED FILE: an identical copy lives in server/src/cms/schema.ts. Edit both
// together. Zod only and relative imports only, because the Vite build step
// (scripts/prerenderTeam.ts) loads it where the `@` alias does not exist.
//
// Every document is stored twice on the server: a draft the admin edits and
// the published copy visitors see. Drafts are saved as is; these schemas are
// the publish gate, and the admin editor runs them live to show errors inline.

import { z } from "zod";

export const CMS_DOCUMENT_KEYS = [
	"site",
	"products",
	"partners",
	"team",
	"home",
	"about",
	"socials",
	"productsPage",
	"teamProfile",
	"privacy",
	"terms",
] as const;

export type CmsDocumentKey = (typeof CMS_DOCUMENT_KEYS)[number];

export const cmsDocumentKeySchema = z.enum(CMS_DOCUMENT_KEYS);

// ---------------------------------------------------------------------------
// Field rules
// ---------------------------------------------------------------------------

const REQUIRED = "This field is required.";

/** Lowercase words joined by single dashes, e.g. `justin-luzano`. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isHttpUrl(value: string): boolean {
	try {
		const url = new URL(value);
		// localhost covers images uploaded on a development server.
		return (
			(url.protocol === "https:" || url.protocol === "http:") &&
			(url.hostname.includes(".") || url.hostname === "localhost")
		);
	} catch {
		return false;
	}
}

/**
 * A link target: a full http(s) URL, a mailto: address, a path on this site
 * ("/about", "/#faqs"), or an anchor on the current page ("#team").
 * Anything else (javascript:, protocol relative //host, spaces) is refused.
 */
export function isValidHref(value: string): boolean {
	if (/\s/.test(value)) return false;
	if (value.startsWith("#")) return /^#[A-Za-z][\w-]*$/.test(value);
	if (value.startsWith("/")) return !value.startsWith("//");
	if (value.startsWith("mailto:"))
		return EMAIL_PATTERN.test(value.slice("mailto:".length));
	return isHttpUrl(value);
}

/** An image source: a file on this site ("/team/CEO.jpg") or an uploaded https URL. */
export function isValidImageSrc(value: string): boolean {
	if (/\s/.test(value)) return false;
	if (value.startsWith("/")) return !value.startsWith("//");
	return isHttpUrl(value);
}

const requiredText = z.string().trim().min(1, REQUIRED);
const optionalText = z.string().trim();

const hrefSchema = z.string().trim().min(1, REQUIRED).refine(isValidHref, {
	message:
		"Enter a full URL (https://...), an email link (mailto:...), or a site path starting with / or #.",
});

const optionalHrefSchema = z
	.string()
	.trim()
	.refine((value) => value === "" || isValidHref(value), {
		message:
			"Enter a full URL (https://...), an email link (mailto:...), or a site path starting with / or #.",
	});

const externalUrlSchema = z
	.string()
	.trim()
	.refine((value) => value === "" || isHttpUrl(value), {
		message: "Enter a full URL starting with https://.",
	});

const emailSchema = z
	.string()
	.trim()
	.min(1, REQUIRED)
	.regex(EMAIL_PATTERN, "Enter a valid email address.");

const slugSchema = z
	.string()
	.trim()
	.min(1, REQUIRED)
	.regex(SLUG_PATTERN, "Use lowercase letters, numbers, and single dashes.");

/** Stable key of a list item, used for ordering and React keys. Not shown to visitors. */
const itemId = z.string().min(1);

export const imageSchema = z.object({
	src: z
		.string()
		.trim()
		.min(1, "Upload an image or enter its path.")
		.refine(isValidImageSrc, {
			message: "Use a site path (/images/x.png) or a full https:// URL.",
		}),
	alt: z.string().trim().min(1, "Alt text is required."),
});
export type CmsImage = z.infer<typeof imageSchema>;

/** A button or link that can be switched off. Label and target are only required while it is on. */
export const toggleLinkSchema = z
	.object({
		visible: z.boolean(),
		label: optionalText,
		href: optionalText,
	})
	.superRefine((value, ctx) => {
		if (value.visible && value.label === "") {
			ctx.addIssue({ code: "custom", path: ["label"], message: REQUIRED });
		}
		if (value.visible && value.href === "") {
			ctx.addIssue({ code: "custom", path: ["href"], message: REQUIRED });
		} else if (value.href !== "" && !isValidHref(value.href)) {
			ctx.addIssue({
				code: "custom",
				path: ["href"],
				message:
					"Enter a full URL (https://...), an email link (mailto:...), or a site path starting with / or #.",
			});
		}
	});
export type CmsToggleLink = z.infer<typeof toggleLinkSchema>;

export const seoSchema = z.object({
	title: requiredText.max(70, "Keep the page title under 70 characters."),
	description: requiredText.max(
		300,
		"Keep the meta description under 300 characters.",
	),
	image: imageSchema,
});
export type CmsSeo = z.infer<typeof seoSchema>;

/** Adds an issue for every list item whose `field` repeats an earlier one. */
function uniqueField<T>(
	field: keyof T & string,
	message: string,
	normalize: (value: unknown) => string = (value) => String(value),
) {
	return (list: T[], ctx: Pick<z.RefinementCtx, "addIssue">) => {
		const seen = new Set<string>();
		list.forEach((item, index) => {
			const value = normalize(item[field]);
			if (value === "") return;
			if (seen.has(value)) {
				ctx.addIssue({ code: "custom", path: [index, field], message });
			}
			seen.add(value);
		});
	};
}

const uniqueIds = uniqueField<{ id: string }>("id", "Two items share this id.");

/** A list of items that can be added, edited, deleted, reordered, and hidden. */
function list<T extends z.ZodRawShape>(shape: T) {
	return z
		.array(z.object({ id: itemId, visible: z.boolean(), ...shape }))
		.superRefine((items, ctx) =>
			// TypeScript cannot see `id` through the generic shape.
			uniqueIds(items as unknown as { id: string }[], ctx),
		);
}

const textItems = list({ text: requiredText });

// ---------------------------------------------------------------------------
// Shared content
// ---------------------------------------------------------------------------

const navItemSchema = z.object({
	id: itemId,
	visible: z.boolean(),
	label: requiredText,
	href: hrefSchema,
	hint: optionalText.optional(),
});

const navLinkSchema = z.object({
	id: itemId,
	visible: z.boolean(),
	label: requiredText,
	href: hrefSchema,
	items: z.array(navItemSchema).superRefine(uniqueIds),
	/** Appends every live product after the items, with its step as the hint. */
	includeLiveProducts: z.boolean(),
});

const footerColumnSchema = z.object({
	id: itemId,
	visible: z.boolean(),
	heading: requiredText,
	links: list({ label: requiredText, href: hrefSchema }),
	includeLiveProducts: z.boolean(),
});

export const CHAT_PAGES = [
	"default",
	"home",
	"about",
	"teamProfile",
	"socials",
	"products",
	"privacy",
	"terms",
] as const;
export type ChatPage = (typeof CHAT_PAGES)[number];

export const siteSchema = z.object({
	header: z.object({
		logo: imageSchema,
		links: z.array(navLinkSchema).superRefine(uniqueIds),
		cta: toggleLinkSchema,
	}),
	footer: z.object({
		logo: imageSchema,
		description: requiredText,
		columns: z.array(footerColumnSchema).superRefine(uniqueIds),
		showSocialLinks: z.boolean(),
		contactHeading: requiredText,
		contactEmail: emailSchema,
		/** `{year}` becomes the current year. */
		copyright: requiredText,
		tagline: optionalText,
	}),
	chat: z.object({
		enabled: z.boolean(),
		avatar: imageSchema,
		teasers: z
			.array(
				z.object({
					id: itemId,
					visible: z.boolean(),
					page: z.enum(CHAT_PAGES),
					messages: textItems,
				}),
			)
			.superRefine(uniqueIds)
			.superRefine(
				uniqueField<{ page: string }>(
					"page",
					"This page already has its own teaser set.",
				),
			),
	}),
});
export type SiteContent = z.infer<typeof siteSchema>;

export const PRODUCT_STATUSES = ["Live", "Pilot", "Soon"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const productSchema = z.object({
	/** Anchor on the home page (/#pathfinder) and key for product teams. */
	id: slugSchema,
	visible: z.boolean(),
	name: requiredText,
	logo: imageSchema,
	/** Step of the student path, e.g. "Choose a course". */
	stage: requiredText,
	tagline: requiredText,
	description: requiredText,
	audience: requiredText,
	status: z.enum(PRODUCT_STATUSES),
	image: imageSchema.optional(),
	button: toggleLinkSchema,
});
export type Product = z.infer<typeof productSchema>;

export const productsSchema = z.object({
	items: z
		.array(productSchema)
		.superRefine(
			uniqueField<{ id: string }>("id", "Another product uses this id."),
		),
});
export type ProductsContent = z.infer<typeof productsSchema>;

export const TIER_STYLES = ["featured", "stack", "grid"] as const;
export const LOGO_STYLES = ["solid", "duotone"] as const;

export const partnerTierSchema = z.object({
	id: slugSchema,
	visible: z.boolean(),
	/** Singular, shown under each partner on the About page. */
	name: requiredText,
	/** Plural card title on the home page. */
	title: requiredText,
	description: requiredText,
	/** Where the home page card leads. Leave empty for a card without a link. */
	href: optionalHrefSchema,
	style: z.enum(TIER_STYLES),
	showOnAbout: z.boolean(),
});
export type PartnerTier = z.infer<typeof partnerTierSchema>;

export const partnerSchema = z.object({
	id: itemId,
	visible: z.boolean(),
	name: requiredText,
	tierId: requiredText,
	logo: imageSchema,
	logoStyle: z.enum(LOGO_STYLES),
	/** Wordmarks already spell the name, so no label is drawn beside them. */
	wordmark: z.boolean(),
	description: optionalText,
	linkLabel: optionalText,
	href: optionalHrefSchema,
	showInStrip: z.boolean(),
	/** Logo height in the "Trusted by" strip, in quarter rem steps (11 = 2.75rem). */
	stripHeight: z.number().int().min(4).max(24),
});
export type Partner = z.infer<typeof partnerSchema>;

export const partnersSchema = z.object({
	tiers: z
		.array(partnerTierSchema)
		.superRefine(
			uniqueField<{ id: string }>("id", "Another tier uses this id."),
		),
	items: z.array(partnerSchema).superRefine(uniqueIds),
});
export type PartnersContent = z.infer<typeof partnersSchema>;

export const TEAM_GROUP_KINDS = ["people", "product"] as const;

export const teamGroupSchema = z.object({
	id: slugSchema,
	visible: z.boolean(),
	title: requiredText,
	/** Short label on each profile, e.g. "Founder". Falls back to the title. */
	label: optionalText,
	kind: z.enum(TEAM_GROUP_KINDS),
	productId: optionalText,
	url: externalUrlSchema,
});
export type TeamGroup = z.infer<typeof teamGroupSchema>;

export const teamMemberSchema = z.object({
	id: itemId,
	visible: z.boolean(),
	/** /about/team/<slug>. Changing it breaks links already shared. */
	slug: slugSchema,
	name: requiredText,
	role: requiredText,
	groupId: requiredText,
	photo: imageSchema.optional(),
	bio: optionalText,
	linkedin: externalUrlSchema,
});
export type TeamMember = z.infer<typeof teamMemberSchema>;

export const teamSchema = z.object({
	groups: z
		.array(teamGroupSchema)
		.superRefine(
			uniqueField<{ id: string }>("id", "Another group uses this id."),
		),
	members: z
		.array(teamMemberSchema)
		.superRefine(uniqueIds)
		.superRefine(
			uniqueField<{ slug: string }>(
				"slug",
				"Another member already uses this URL slug.",
			),
		),
});
export type TeamContent = z.infer<typeof teamSchema>;

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

const sectionHeading = z.object({
	eyebrow: requiredText,
	heading: requiredText,
});

export const homeSchema = z.object({
	seo: seoSchema,
	hero: z.object({
		headline: requiredText,
		headlineSecondLine: optionalText,
		subheadline: requiredText,
		primaryButton: toggleLinkSchema,
		secondaryButton: toggleLinkSchema,
	}),
	schools: z.object({
		heading: requiredText,
		items: list({ name: requiredText, logo: imageSchema }),
	}),
	trustedBy: z.object({ heading: requiredText }),
	products: sectionHeading,
	stories: sectionHeading.extend({
		adBlockerNote: requiredText,
		items: list({
			quote: requiredText,
			name: requiredText,
			role: optionalText,
			postUrl: externalUrlSchema,
		}),
	}),
	ecosystem: sectionHeading.extend({ knowMore: toggleLinkSchema }),
	press: sectionHeading.extend({
		items: list({
			outlet: requiredText,
			headline: requiredText,
			image: imageSchema,
			linkLabel: requiredText,
			href: hrefSchema,
		}),
	}),
	getStarted: sectionHeading.extend({
		description: requiredText,
		button: z.object({
			href: hrefSchema,
			/** Shown one after another on the button. */
			labels: textItems.refine(
				(labels) => labels.some((label) => label.visible),
				"Keep at least one visible label.",
			),
		}),
	}),
	faq: sectionHeading.extend({
		contactText: requiredText,
		contactEmail: emailSchema,
		items: list({ question: requiredText, answer: requiredText }),
	}),
});
export type HomeContent = z.infer<typeof homeSchema>;

const titledText = z.object({ heading: requiredText, text: requiredText });

export const aboutSchema = z.object({
	seo: seoSchema,
	overview: z.object({
		heading: requiredText,
		logo: imageSchema,
		intro: requiredText,
		whoWeAre: titledText,
		whatWeDo: titledText,
	}),
	missionVision: z.object({
		heading: requiredText,
		vision: titledText,
		mission: titledText,
	}),
	sdgs: z.object({
		heading: requiredText,
		intro: requiredText,
		cards: list({
			image: imageSchema,
			title: requiredText,
			description: requiredText,
		}),
	}),
	partners: z.object({ heading: requiredText, intro: requiredText }),
	team: z.object({
		heading: requiredText,
		intro: requiredText,
		productTeamsHeading: requiredText,
		productTeamsIntro: requiredText,
	}),
});
export type AboutContent = z.infer<typeof aboutSchema>;

export const SOCIAL_ICONS = [
	"facebook",
	"community",
	"instagram",
	"linkedin",
	"x",
	"threads",
	"substack",
	"youtube",
	"tiktok",
	"github",
	"discord",
] as const;
export type SocialIcon = (typeof SOCIAL_ICONS)[number];

export const SOCIAL_KINDS = ["profile", "community"] as const;

export const socialsSchema = z.object({
	seo: seoSchema,
	heading: requiredText,
	items: list({
		icon: z.enum(SOCIAL_ICONS),
		name: requiredText,
		href: hrefSchema,
		/** Read by screen readers, e.g. "Follow on Instagram". */
		cta: requiredText,
		/** Profiles the organization runs go into its structured data; communities do not. */
		kind: z.enum(SOCIAL_KINDS),
		inFooter: z.boolean(),
	}),
});
export type SocialsContent = z.infer<typeof socialsSchema>;
export type Social = SocialsContent["items"][number];

export const productsPageSchema = z.object({
	seo: seoSchema,
	heroHeading: requiredText,
	heroDescription: requiredText,
	scrollPrompt: requiredText,
	closingHeading: requiredText,
	closingDescription: requiredText,
	closingButton: toggleLinkSchema,
	backToTopLabel: requiredText,
});
export type ProductsPageContent = z.infer<typeof productsPageSchema>;

export const teamProfileSchema = z.object({
	/** `{name}` and `{role}` are filled in per member. */
	titleTemplate: requiredText,
	/** Share image for members without a photo. */
	fallbackImage: imageSchema,
	backLinkLabel: requiredText,
	backLinkHref: hrefSchema,
	/** `{team}` becomes "the Vocation team", "Core Team", and so on. */
	relatedHeading: requiredText,
});
export type TeamProfileContent = z.infer<typeof teamProfileSchema>;

const legalBlock = {
	heading: requiredText,
	/** Rich text: blank lines split paragraphs, "- " starts a bullet, **bold**, [label](https://...). */
	body: optionalText,
};

export const legalSchema = z.object({
	seo: seoSchema,
	title: requiredText,
	intro: requiredText,
	lastUpdated: z
		.string()
		.regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.")
		.refine((value) => !Number.isNaN(Date.parse(value)), "Pick a date."),
	sections: list({ ...legalBlock, subsections: list(legalBlock) }),
	contactHeading: requiredText,
	contactText: requiredText,
	contactEmail: emailSchema,
	backLinkLabel: requiredText,
});
export type LegalContent = z.infer<typeof legalSchema>;

// ---------------------------------------------------------------------------
// Whole site
// ---------------------------------------------------------------------------

export const cmsDocumentSchemas = {
	site: siteSchema,
	products: productsSchema,
	partners: partnersSchema,
	team: teamSchema,
	home: homeSchema,
	about: aboutSchema,
	socials: socialsSchema,
	productsPage: productsPageSchema,
	teamProfile: teamProfileSchema,
	privacy: legalSchema,
	terms: legalSchema,
} as const satisfies Record<CmsDocumentKey, z.ZodType>;

export type CmsContent = {
	[K in CmsDocumentKey]: z.infer<(typeof cmsDocumentSchemas)[K]>;
};

export const CMS_DOCUMENT_LABELS: Record<CmsDocumentKey, string> = {
	site: "Header, footer & chat",
	products: "Products",
	partners: "Partners",
	team: "Team members",
	home: "Home page",
	about: "About page",
	socials: "Socials page",
	productsPage: "Products page",
	teamProfile: "Team profile template",
	privacy: "Privacy Policy",
	terms: "Terms & Conditions",
};
