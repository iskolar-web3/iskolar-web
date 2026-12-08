// Build step: writes dist/about/team/<slug>/index.html for every team member.
//
// The app is a client rendered SPA, so its index.html says nothing about who a
// profile page is for. Crawlers that skip JavaScript (many answer engines) would
// only ever see the generic iSkolar tags. These files are the SPA shell with the
// member's own title, description, canonical URL, social tags, schema.org
// ProfilePage, and a plain text summary, so name and role are readable without
// running the app. At runtime react-helmet-async swaps the `data-rh` tags for
// its own, so nothing is duplicated.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { groupLabel, listedMembers, productOf } from "../src/lib/cms/derive";
import {
	CMS_DOCUMENT_KEYS,
	type CmsContent,
	type CmsDocumentKey,
	cmsDocumentSchemas,
	type TeamMember,
} from "../src/lib/cms/schema";
import { CMS_SEED } from "../src/lib/cms/seed";
import { stripHidden } from "../src/lib/cms/validate";
import {
	absoluteUrl,
	memberDescription,
	memberImage,
	memberTitle,
	memberUrl,
	profilePageJsonLd,
} from "../src/lib/teamSeo";

type ProfileContent = Pick<CmsContent, "team" | "products" | "teamProfile">;

const CONTENT_TIMEOUT_MS = 8000;

const escapeHtml = (value: string) =>
	value
		.replace(/&/g, "&amp;")
		.replace(/"/g, "&quot;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;");

// `<` is escaped so a value can never close the script tag early.
const safeJson = (data: unknown) =>
	JSON.stringify(data).replace(/</g, "\\u003c");

/** Replace the first `<meta ...key...>` tag, or add one before `</head>` if the shell has none. */
function setMeta(html: string, attr: "name" | "property", key: string, content: string) {
	const tag = `<meta ${attr}="${key}" content="${escapeHtml(content)}" data-rh="true" />`;
	const existing = new RegExp(`<meta\\s+${attr}="${key}"[^>]*>`);
	return existing.test(html)
		? html.replace(existing, () => tag)
		: html.replace("</head>", () => `    ${tag}\n  </head>`);
}

export function renderProfileHtml(
	shell: string,
	content: ProfileContent,
	member: TeamMember,
) {
	const title = memberTitle(content, member);
	const description = memberDescription(content, member);
	const url = memberUrl(member);
	const image = memberImage(content, member);
	const product = productOf(content, member);
	const backHref = content.teamProfile.backLinkHref;

	let html = shell.replace(
		/<title>[^<]*<\/title>/,
		() => `<title data-rh="true">${escapeHtml(title)}</title>`,
	);

	html = setMeta(html, "name", "description", description);
	html = setMeta(html, "name", "robots", "index,follow");
	html = setMeta(html, "property", "og:type", "profile");
	html = setMeta(html, "property", "og:url", url);
	html = setMeta(html, "property", "og:title", title);
	html = setMeta(html, "property", "og:description", description);
	html = setMeta(html, "name", "twitter:url", url);
	html = setMeta(html, "name", "twitter:title", title);
	html = setMeta(html, "name", "twitter:description", description);
	if (image) {
		const src = absoluteUrl(image.src);
		html = setMeta(html, "property", "og:image", src);
		html = setMeta(html, "property", "og:image:secure_url", src);
		html = setMeta(html, "property", "og:image:alt", image.alt);
		html = setMeta(html, "name", "twitter:image", src);
		html = setMeta(html, "name", "twitter:image:alt", image.alt);
	}

	const head = [
		`<link rel="canonical" href="${url}" data-rh="true" />`,
		`<script type="application/ld+json" data-rh="true">${safeJson(profilePageJsonLd(content, member))}</script>`,
	].join("\n    ");
	html = html.replace("</head>", () => `    ${head}\n  </head>`);

	// Readable without JavaScript. The app mounts into #app and ignores this.
	const summary = [
		`<h1>${escapeHtml(member.name)}</h1>`,
		`<p>${escapeHtml(member.role)} at iSkolar</p>`,
		`<p>${escapeHtml(description)}</p>`,
		product ? `<p>${escapeHtml(groupLabel(content, member))}</p>` : "",
		member.linkedin
			? `<p><a href="${escapeHtml(member.linkedin)}">${escapeHtml(member.name)} on LinkedIn</a></p>`
			: "",
		`<p><a href="${escapeHtml(backHref)}">Meet the whole iSkolar team</a></p>`,
	]
		.filter(Boolean)
		.join("");
	return html.replace("<body>", () => `<body>\n    <noscript>${summary}</noscript>`);
}

/**
 * Published website content from the API, so profiles added in the CMS get a
 * page at build time. Any document that cannot be fetched or no longer matches
 * the content model falls back to the built in copy.
 */
export async function loadProfileContent(
	backendUrl: string | undefined,
): Promise<{ content: CmsContent; source: "api" | "fallback" }> {
	const fallback = stripHidden(CMS_SEED);
	if (!backendUrl) return { content: fallback, source: "fallback" };
	try {
		const base = backendUrl.replace(/\/+$/, "");
		const response = await fetch(`${base}/cms/content`, {
			signal: AbortSignal.timeout(CONTENT_TIMEOUT_MS),
		});
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const body = (await response.json()) as {
			data?: Partial<Record<CmsDocumentKey, unknown>>;
		};
		const content = { ...fallback } as Record<CmsDocumentKey, unknown>;
		for (const key of CMS_DOCUMENT_KEYS) {
			const parsed = cmsDocumentSchemas[key].safeParse(body.data?.[key]);
			if (parsed.success) content[key] = parsed.data;
		}
		return { content: content as CmsContent, source: "api" };
	} catch {
		return { content: fallback, source: "fallback" };
	}
}

/** The sitemap with its team profile entries replaced by the current members. */
export function renderSitemap(sitemap: string, members: TeamMember[]) {
	const entries = members
		.map((member) =>
			[
				"  <url>",
				`    <loc>${escapeHtml(memberUrl(member))}</loc>`,
				"    <changefreq>monthly</changefreq>",
				"    <priority>0.5</priority>",
				"  </url>",
			].join("\n"),
		)
		.join("\n");
	const withoutTeam = sitemap.replace(
		/[ \t]*<url>\s*<loc>[^<]*\/about\/team\/[^<]*<\/loc>[\s\S]*?<\/url>\r?\n?/g,
		"",
	);
	return withoutTeam.replace("</urlset>", () =>
		entries ? `${entries}\n</urlset>` : "</urlset>",
	);
}

export function prerenderTeamProfiles(): Plugin {
	let outDir = "";
	let backendUrl: string | undefined;
	return {
		name: "prerender-team-profiles",
		apply: "build",
		configResolved(config) {
			outDir = resolve(config.root, config.build.outDir);
			backendUrl = process.env.VITE_BACKEND_URL ?? config.env.VITE_BACKEND_URL;
		},
		async closeBundle() {
			const { content, source } = await loadProfileContent(backendUrl);
			if (source === "fallback") {
				console.warn(
					"Could not load website content from the API; team profiles use the built in copy.",
				);
			}
			const members = listedMembers(content);
			const shell = await readFile(resolve(outDir, "index.html"), "utf-8");
			for (const member of members) {
				const dir = resolve(outDir, "about", "team", member.slug);
				await mkdir(dir, { recursive: true });
				await writeFile(
					resolve(dir, "index.html"),
					renderProfileHtml(shell, content, member),
				);
			}

			const sitemapPath = resolve(outDir, "sitemap.xml");
			const sitemap = await readFile(sitemapPath, "utf-8").catch(() => null);
			if (sitemap) await writeFile(sitemapPath, renderSitemap(sitemap, members));
		},
	};
}
