import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
	renderProfileHtml,
	renderSitemap,
} from "../../../scripts/prerenderTeam";
import { listedMembers, productOf } from "../../lib/cms/derive";
import { CMS_SEED } from "../../lib/cms/seed";
import { stripHidden } from "../../lib/cms/validate";
import { SITE_URL } from "../../lib/jsonLd";
import {
	absoluteUrl,
	memberDescription,
	memberImage,
	memberTitle,
	memberUrl,
	profilePageJsonLd,
	teamOrganizationJsonLd,
} from "../../lib/teamSeo";

const publicDir = resolve(process.cwd(), "public");
// What the public site gets: hidden members and groups removed.
const content = stripHidden(CMS_SEED);
const members = listedMembers(content);

describe("team content", () => {
	it("gives every member a unique, URL safe slug", () => {
		const slugs = CMS_SEED.team.members.map((m) => m.slug);
		expect(new Set(slugs).size).toBe(slugs.length);
		for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
	});

	it("points every photo at a file that exists", () => {
		for (const m of CMS_SEED.team.members) {
			if (m.photo?.src.startsWith("/"))
				expect(existsSync(resolve(publicDir, `.${m.photo.src}`))).toBe(true);
		}
	});

	it("ties product team members to a real product", () => {
		const productGroups = new Set(
			content.team.groups.filter((g) => g.kind === "product").map((g) => g.id),
		);
		for (const m of content.team.members.filter((x) =>
			productGroups.has(x.groupId),
		)) {
			expect(productOf(content, m)).toBeDefined();
		}
	});

	it("lists every profile page in the static sitemap", () => {
		const sitemap = readFileSync(resolve(publicDir, "sitemap.xml"), "utf-8");
		for (const m of members) {
			expect(sitemap).toContain(`<loc>${memberUrl(m)}</loc>`);
		}
	});

	it("keeps dashes out of user facing copy", () => {
		for (const m of members) {
			expect(memberTitle(content, m)).not.toMatch(/[–—]/);
			expect(memberDescription(content, m)).not.toMatch(/[–—]/);
		}
	});
});

describe("team structured data", () => {
	it("describes each member as a Person who works for iSkolar", () => {
		for (const m of members) {
			const { mainEntity } = profilePageJsonLd(content, m);
			expect(mainEntity["@type"]).toBe("Person");
			expect(mainEntity.name).toBe(m.name);
			expect(mainEntity.jobTitle).toBe(m.role);
			expect(mainEntity.worksFor.name).toBe("iSkolar");
			if (m.linkedin) expect(mainEntity.sameAs).toEqual([m.linkedin]);
		}
	});

	it("lists founders and staff on the organization", () => {
		const org = teamOrganizationJsonLd(content);
		expect(org.founder).toHaveLength(
			members.filter((m) => m.groupId === "founders").length,
		);
		expect(org.founder.length + org.employee.length).toBe(members.length);
	});
});

describe("prerendered profile page", () => {
	const shell = `<!DOCTYPE html><html><head>
    <title>iSkolar</title>
    <meta name="description" content="generic" />
    <meta property="og:title" content="iSkolar" />
    <meta property="og:image" content="${SITE_URL}/preview.jpg" />
    <meta property="og:image:width" content="1920" />
  </head><body><div id="app"></div></body></html>`;
	const member = members[0];
	const html = renderProfileHtml(shell, content, member);

	it("swaps the generic head tags for the member's own", () => {
		expect(html).toContain(
			`<title data-rh="true">${memberTitle(content, member)}</title>`,
		);
		expect(html).toContain(`content="${memberDescription(content, member)}"`);
		expect(html).not.toContain('content="generic"');
		expect(html).toContain(`<link rel="canonical" href="${memberUrl(member)}"`);
		expect(html).toContain(absoluteUrl(memberImage(content, member).src));
		// Only the matching tag is replaced, not og:image:width.
		expect(html).toContain('<meta property="og:image:width" content="1920" />');
	});

	it("embeds a ProfilePage that parses as JSON", () => {
		const match = html.match(
			/<script type="application\/ld\+json" data-rh="true">(.*?)<\/script>/s,
		);
		expect(match).not.toBeNull();
		expect(JSON.parse(match?.[1] ?? "")["@type"]).toBe("ProfilePage");
	});

	it("keeps a text summary for crawlers without JavaScript and leaves #app empty", () => {
		expect(html).toContain("<noscript><h1>");
		expect(html).toContain('<div id="app"></div>');
	});
});

describe("built sitemap", () => {
	const sitemap = readFileSync(resolve(publicDir, "sitemap.xml"), "utf-8");

	it("replaces team entries with the current members and keeps the rest", () => {
		const [first, second] = members;
		const added = {
			...first,
			id: "new-person",
			slug: "new-person",
			name: "New Person",
		};
		const out = renderSitemap(sitemap, [second, added]);
		expect(out).toContain(`<loc>${SITE_URL}/about</loc>`);
		expect(out).toContain(`<loc>${memberUrl(second)}</loc>`);
		expect(out).toContain(`<loc>${SITE_URL}/about/team/new-person</loc>`);
		expect(out).not.toContain(`<loc>${memberUrl(first)}</loc>`);
		const teamEntries = sitemap.match(/\/about\/team\//g)?.length ?? 0;
		expect(out.match(/<url>/g)).toHaveLength(
			(sitemap.match(/<url>/g)?.length ?? 0) - teamEntries + 2,
		);
		expect(out.trimEnd().endsWith("</urlset>")).toBe(true);
	});
});
