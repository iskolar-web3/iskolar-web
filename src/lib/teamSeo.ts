// SEO for team profile pages. Shared by the profile route and the build time
// prerender, so relative imports only (no Vite env, no `@` alias).
import {
	fillTemplate,
	groupOf,
	listedMembers,
	memberPath,
	productOf,
} from "./cms/derive";
import type { CmsContent, TeamMember } from "./cms/schema";
import { breadcrumbJsonLd, ORG_ID, SITE_DESCRIPTION, SITE_URL } from "./jsonLd";

type TeamSiteContent = Pick<CmsContent, "team" | "products" | "teamProfile">;

const ORG_BLURB =
	"a Philippine EdTech company supporting students from senior high to their first job";

/** The group whose members are described as founders. */
const FOUNDERS_GROUP_ID = "founders";

export const memberUrl = (member: TeamMember) =>
	`${SITE_URL}${memberPath(member)}`;

/** Absolute URL of a site path or an uploaded image. */
export const absoluteUrl = (src: string) =>
	/^https?:\/\//.test(src) ? src : `${SITE_URL}${src}`;

/** Name first, so a search result reads "Justin Luzano, Chief Executive Officer at iSkolar". */
export const memberTitle = (content: TeamSiteContent, member: TeamMember) =>
	fillTemplate(content.teamProfile.titleTemplate, {
		name: member.name,
		role: member.role,
	});

export function memberDescription(
	content: TeamSiteContent,
	member: TeamMember,
) {
	if (member.bio) return member.bio;
	if (groupOf(content, member)?.id === FOUNDERS_GROUP_ID) {
		return `${member.name} is a founder of iSkolar, ${ORG_BLURB}, and serves as ${member.role}.`;
	}
	const product = productOf(content, member);
	if (product) {
		return `${member.name} serves as ${member.role} on the ${product.name} team at iSkolar, ${ORG_BLURB}.`;
	}
	return `${member.name} serves as ${member.role} at iSkolar, ${ORG_BLURB}.`;
}

/** Share image: the member's photo, or the template's fallback. */
export const memberImage = (content: TeamSiteContent, member: TeamMember) =>
	member.photo ?? content.teamProfile.fallbackImage;

const orgNode = {
	"@type": "Organization",
	"@id": ORG_ID,
	name: "iSkolar",
	url: SITE_URL,
};

/** schema.org Person for one member, tied to the iSkolar Organization by `worksFor`. */
export function personJsonLd(content: TeamSiteContent, member: TeamMember) {
	return {
		"@type": "Person",
		"@id": `${memberUrl(member)}#person`,
		name: member.name,
		jobTitle: member.role,
		description: memberDescription(content, member),
		url: memberUrl(member),
		...(member.photo && { image: absoluteUrl(member.photo.src) }),
		...(member.linkedin && { sameAs: [member.linkedin] }),
		worksFor: orgNode,
	};
}

/** Full JSON-LD document for a member's profile page. */
export function profilePageJsonLd(
	content: TeamSiteContent,
	member: TeamMember,
) {
	return {
		"@context": "https://schema.org",
		"@type": "ProfilePage",
		"@id": memberUrl(member),
		url: memberUrl(member),
		name: memberTitle(content, member),
		description: memberDescription(content, member),
		isPartOf: { "@type": "WebSite", name: "iSkolar", url: SITE_URL },
		breadcrumb: breadcrumbJsonLd([
			{ name: "Home", path: "/" },
			{ name: "About", path: "/about" },
			{ name: "Team", path: "/about#team" },
			{ name: member.name, path: memberPath(member) },
		]),
		mainEntity: personJsonLd(content, member),
	};
}

/** The Organization with its founders and team, for the About page. */
export function teamOrganizationJsonLd(content: TeamSiteContent) {
	const members = listedMembers(content);
	const isFounder = (member: TeamMember) =>
		member.groupId === FOUNDERS_GROUP_ID;
	return {
		...orgNode,
		logo: `${SITE_URL}/logo.jpg`,
		description: SITE_DESCRIPTION,
		founder: members
			.filter(isFounder)
			.map((member) => personJsonLd(content, member)),
		employee: members
			.filter((member) => !isFounder(member))
			.map((member) => personJsonLd(content, member)),
	};
}
