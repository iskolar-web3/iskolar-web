// Pure helpers that turn CMS content into what the pages render. Relative
// imports only: the build time prerender (scripts/prerenderTeam.ts) uses these.

import type {
	ChatPage,
	CmsContent,
	Partner,
	PartnerTier,
	Product,
	TeamGroup,
	TeamMember,
} from "./schema";

export { availabilityText, fillAnswer, listNames } from "./copy";

// Blue color treatments matched to the Hero trust strip, so partner logos read
// in the same brand blue everywhere they appear. BLUE_TINT flattens line and
// text logos to a solid silhouette; BLUE_DUOTONE keeps the detail of filled
// artwork while mapping it to blue.
export const BLUE_TINT =
	"brightness(0) saturate(100%) invert(27%) sepia(46%) saturate(1066%) hue-rotate(196deg) brightness(91%) contrast(88%)";
export const BLUE_DUOTONE =
	"grayscale(1) sepia(1) hue-rotate(190deg) saturate(2.2) brightness(0.95)";

export const logoFilter = (partner: Pick<Partner, "logoStyle">) =>
	partner.logoStyle === "duotone" ? BLUE_DUOTONE : BLUE_TINT;

export const isExternalHref = (href: string) => /^https?:\/\//.test(href);

/** "academy.iskolar.io" for "https://academy.iskolar.io/". */
export const urlLabel = (url: string) =>
	url.replace(/^https?:\/\//, "").replace(/\/$/, "");

/** Replaces `{name}` style placeholders. Unknown placeholders are left as they are. */
export function fillTemplate(
	template: string,
	values: Record<string, string>,
): string {
	return template.replace(/\{(\w+)\}/g, (match, key: string) =>
		key in values ? values[key] : match,
	);
}

/**
 * Makes a link relative to the page it sits on: "/#faqs" becomes "#faqs" on
 * the home page and "/about#team" becomes "#team" on the About page, so the
 * click scrolls instead of reloading.
 */
export function hrefForPage(href: string, pathname: string): string {
	const hashIndex = href.indexOf("#");
	if (hashIndex <= 0) return href;
	const normalize = (path: string) => path.replace(/\/$/, "") || "/";
	return normalize(href.slice(0, hashIndex)) === normalize(pathname)
		? href.slice(hashIndex)
		: href;
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

/** Products that have launched: the navbar, footer, and Products page list. */
export const liveProducts = (content: Pick<CmsContent, "products">) =>
	content.products.items.filter((product) => product.status === "Live");

export const productById = (
	content: Pick<CmsContent, "products">,
	id: string,
): Product | undefined =>
	content.products.items.find((product) => product.id === id);

// ---------------------------------------------------------------------------
// Partners
// ---------------------------------------------------------------------------

export type PartnerTierWithPartners = PartnerTier & { partners: Partner[] };

export function partnerTiers(
	content: Pick<CmsContent, "partners">,
): PartnerTierWithPartners[] {
	return content.partners.tiers.map((tier) => ({
		...tier,
		partners: content.partners.items.filter((p) => p.tierId === tier.id),
	}));
}

/** Partners listed one by one on the About page, with their tier. */
export function aboutPartners(content: Pick<CmsContent, "partners">) {
	const tiers = new Map(content.partners.tiers.map((t) => [t.id, t]));
	return content.partners.items.flatMap((partner) => {
		const tier = tiers.get(partner.tierId);
		return tier?.showOnAbout ? [{ partner, tier }] : [];
	});
}

export type TrustLogo = {
	id: string;
	src: string;
	alt: string;
	/** Height in rem. */
	height: number;
	filter: string;
	// Icon only marks of featured partners show the name beside them.
	label?: string;
};

/** Logos in the home page "Trusted by" strip, in partner order. */
export function trustLogos(content: Pick<CmsContent, "partners">): TrustLogo[] {
	const tiers = new Map(content.partners.tiers.map((t) => [t.id, t]));
	return content.partners.items.flatMap((partner) => {
		const tier = tiers.get(partner.tierId);
		if (!tier || !partner.showInStrip) return [];
		const featured = tier.style === "featured";
		return [
			{
				id: partner.id,
				src: partner.logo.src,
				alt: partner.logo.alt,
				height: partner.stripHeight / 4,
				filter: featured ? BLUE_TINT : logoFilter(partner),
				label: featured && !partner.wordmark ? partner.name : undefined,
			},
		];
	});
}

// ---------------------------------------------------------------------------
// Team
// ---------------------------------------------------------------------------

export const memberPath = (member: Pick<TeamMember, "slug">) =>
	`/about/team/${member.slug}`;

export const findMember = (content: Pick<CmsContent, "team">, slug: string) =>
	content.team.members.find((member) => member.slug === slug);

export const groupOf = (
	content: Pick<CmsContent, "team">,
	member: TeamMember,
): TeamGroup | undefined =>
	content.team.groups.find((group) => group.id === member.groupId);

/** The product a member builds, for members of a product team. */
export function productOf(
	content: Pick<CmsContent, "team" | "products">,
	member: TeamMember,
): Product | undefined {
	const group = groupOf(content, member);
	return group?.kind === "product"
		? productById(content, group.productId)
		: undefined;
}

/** Short label for a member's group, e.g. "Founder" or "Vocation Team". */
export function groupLabel(
	content: Pick<CmsContent, "team">,
	member: TeamMember,
): string {
	const group = groupOf(content, member);
	return group ? group.label || group.title : "";
}

export type TeamSection = {
	group: TeamGroup;
	product?: Product;
	members: TeamMember[];
};

/**
 * Groups with their members, in order. Product teams whose product is hidden
 * or gone are left out, since their header shows the product.
 */
export function teamSections(content: Pick<CmsContent, "team" | "products">) {
	const sections: TeamSection[] = content.team.groups.map((group) => ({
		group,
		product:
			group.kind === "product"
				? productById(content, group.productId)
				: undefined,
		members: content.team.members.filter((m) => m.groupId === group.id),
	}));
	return {
		people: sections.filter((s) => s.group.kind === "people"),
		products: sections.filter((s) => s.group.kind === "product" && s.product),
	};
}

/** Members who belong to a group that is shown. */
export function listedMembers(content: Pick<CmsContent, "team">) {
	const groups = new Set(content.team.groups.map((g) => g.id));
	return content.team.members.filter((m) => groups.has(m.groupId));
}

// ---------------------------------------------------------------------------
// Stories
// ---------------------------------------------------------------------------

/**
 * LinkedIn embed URL for a post link. The post id sits in the link as
 * "activity-123", "share-123", or "urn:li:ugcPost:123".
 */
export function linkedInEmbedUrl(postUrl: string): string | undefined {
	const match = postUrl.match(/(activity|share|ugcPost)[-:](\d{10,})/);
	if (!match || !postUrl.includes("linkedin.com")) return undefined;
	return `https://www.linkedin.com/embed/feed/update/urn:li:${match[1]}:${match[2]}`;
}

export const copyrightText = (text: string, now = new Date()) =>
	fillTemplate(text, { year: String(now.getFullYear()) });

// ---------------------------------------------------------------------------
// Chat widget
// ---------------------------------------------------------------------------

/** Which teaser set a path uses. Pages without their own set use "default". */
export function chatPageFor(pathname: string): ChatPage {
	const path = pathname.replace(/\/$/, "") || "/";
	if (path === "/") return "home";
	if (path === "/about") return "about";
	if (path === "/about/socials") return "socials";
	if (path.startsWith("/about/team/")) return "teamProfile";
	if (path === "/products") return "products";
	if (path === "/privacy-policy") return "privacy";
	if (path === "/terms-conditions") return "terms";
	return "default";
}

export function chatTeasers(
	content: Pick<CmsContent, "site">,
	pathname: string,
): string[] {
	const sets = content.site.chat.teasers;
	const page = chatPageFor(pathname);
	const set =
		sets.find((s) => s.page === page) ?? sets.find((s) => s.page === "default");
	return set ? set.messages.map((message) => message.text) : [];
}
