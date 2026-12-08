// What the website editor shows for each document: which fields, in what
// order, with which labels and hints. Validation itself lives in the shared
// content schema (lib/cms/schema.ts), so the editor and the server agree.
import { listedMembers, memberPath } from "@/lib/cms/derive";
import {
	CHAT_PAGES,
	type ChatPage,
	type CmsContent,
	type CmsDocumentKey,
	LOGO_STYLES,
	PRODUCT_STATUSES,
	SOCIAL_ICONS,
	SOCIAL_KINDS,
	TEAM_GROUP_KINDS,
	TIER_STYLES,
} from "@/lib/cms/schema";

export type Item = Record<string, unknown>;
export type Option = { value: string; label: string };

/** Everything a field may need from the rest of the site, e.g. products for a product picker. */
export type EditorContext = { content: CmsContent };

type Base = {
	key: string;
	label: string;
	help?: string;
	/** Hide the field unless the object it belongs to matches. */
	showIf?: (parent: Item) => boolean;
};

export type ListSpec = Base & {
	kind: "list";
	/** Singular, for "Add product" and "Delete product?". */
	itemName: string;
	fields: FieldSpec[];
	itemLabel: (item: Item, index: number, ctx: EditorContext) => string;
	newItem: () => Item;
	/** Lets one field follow another while the user types, e.g. a slug from a name. */
	onItemChange?: (prev: Item, next: Item, isNew: boolean) => Item;
};

export type FieldSpec =
	| (Base & {
			kind: "text";
			placeholder?: string;
			maxLength?: number;
			optional?: boolean;
	  })
	| (Base & {
			kind: "textarea";
			rows?: number;
			maxLength?: number;
			optional?: boolean;
	  })
	| (Base & { kind: "richtext"; optional?: boolean })
	/** A link target: https://, mailto:, /path or #anchor. */
	| (Base & { kind: "href"; optional?: boolean })
	/** A full https:// address. */
	| (Base & { kind: "url"; optional?: boolean })
	| (Base & { kind: "email" })
	| (Base & { kind: "date" })
	| (Base & { kind: "number"; min: number; max: number })
	| (Base & { kind: "boolean" })
	| (Base & {
			kind: "select";
			options: readonly Option[] | ((ctx: EditorContext) => Option[]);
	  })
	| (Base & { kind: "image"; optional?: boolean })
	| (Base & { kind: "toggleLink" })
	| (Base & { kind: "group"; fields: FieldSpec[] })
	| ListSpec;

export type SectionSpec = { title: string; help?: string; fields: FieldSpec[] };

export type DocumentSpec = {
	description: string;
	/** Page to open when previewing this document's draft. */
	previewPath: (content: CmsContent) => string;
	sections: SectionSpec[];
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function newId(): string {
	const random =
		typeof crypto !== "undefined" && "randomUUID" in crypto
			? crypto.randomUUID()
			: Math.random().toString(36).slice(2);
	return random.replace(/-/g, "").slice(0, 10);
}

export function slugify(value: string): string {
	return value
		.normalize("NFKD")
		.replace(/[̀-ͯ]/g, "")
		.toLowerCase()
		.replace(/&/g, " and ")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "");
}

const str = (value: unknown) => (typeof value === "string" ? value : "");

/**
 * On new items, `target` follows edits to `source` (a slug from a name) until
 * someone edits `target` by hand. Edits to other fields leave it alone.
 */
const follow =
	(source: string, target: string) =>
	(prev: Item, next: Item, isNew: boolean): Item =>
		isNew &&
		next[source] !== prev[source] &&
		str(prev[target]) === slugify(str(prev[source]))
			? { ...next, [target]: slugify(str(next[source])) }
			: next;

const text = (
	key: string,
	label: string,
	extra: Partial<Extract<FieldSpec, { kind: "text" }>> = {},
): FieldSpec => ({ kind: "text", key, label, ...extra });

const textarea = (
	key: string,
	label: string,
	extra: Partial<Extract<FieldSpec, { kind: "textarea" }>> = {},
): FieldSpec => ({ kind: "textarea", key, label, ...extra });

const image = (
	key: string,
	label: string,
	extra: Partial<Extract<FieldSpec, { kind: "image" }>> = {},
): FieldSpec => ({ kind: "image", key, label, ...extra });

const href = (
	key: string,
	label: string,
	extra: Partial<Extract<FieldSpec, { kind: "href" }>> = {},
): FieldSpec => ({ kind: "href", key, label, ...extra });

const toggleLink = (key: string, label: string, help?: string): FieldSpec => ({
	kind: "toggleLink",
	key,
	label,
	help,
});

const bool = (key: string, label: string, help?: string): FieldSpec => ({
	kind: "boolean",
	key,
	label,
	help,
});

const group = (
	key: string,
	label: string,
	fields: FieldSpec[],
	help?: string,
): FieldSpec => ({ kind: "group", key, label, fields, help });

const options = (values: readonly string[], labels: Record<string, string>) =>
	values.map((value) => ({ value, label: labels[value] ?? value }));

const emptyImage = () => ({ src: "", alt: "" });

const textList = (
	key: string,
	label: string,
	itemName: string,
	help?: string,
): ListSpec => ({
	kind: "list",
	key,
	label,
	help,
	itemName,
	fields: [textarea("text", "Text", { rows: 2 })],
	itemLabel: (item) => str(item.text) || `New ${itemName}`,
	newItem: () => ({ id: newId(), visible: true, text: "" }),
});

const seoSection: SectionSpec = {
	title: "Search & sharing",
	help: "How this page appears in browser tabs, search results, and link previews.",
	fields: [
		group("seo", "", [
			text("title", "Page title", {
				maxLength: 70,
				help: "Shown in the browser tab and as the search result title.",
			}),
			textarea("description", "Meta description", {
				rows: 3,
				maxLength: 300,
				help: "The summary under the title in search results.",
			}),
			image("image", "Social share image", {
				help: "Shown when the page is shared. 1200 × 630 pixels works best.",
			}),
		]),
	],
};

const sectionHeading = [
	text("eyebrow", "Eyebrow", { help: "The small label above the heading." }),
	text("heading", "Heading"),
];

// ---------------------------------------------------------------------------
// Pickers that read other documents
// ---------------------------------------------------------------------------

const productOptions = (ctx: EditorContext): Option[] =>
	ctx.content.products.items.map((p) => ({
		value: p.id,
		label: p.visible ? p.name : `${p.name} (hidden)`,
	}));

const tierOptions = (ctx: EditorContext): Option[] =>
	ctx.content.partners.tiers.map((t) => ({
		value: t.id,
		label: t.visible ? t.title : `${t.title} (hidden)`,
	}));

const groupOptions = (ctx: EditorContext): Option[] =>
	ctx.content.team.groups.map((g) => ({
		value: g.id,
		label: g.visible ? g.title : `${g.title} (hidden)`,
	}));

const CHAT_PAGE_LABELS: Record<ChatPage, string> = {
	default: "Every other page",
	home: "Home page",
	about: "About page",
	teamProfile: "Team profiles",
	socials: "Socials page",
	products: "Products page",
	privacy: "Privacy Policy",
	terms: "Terms & Conditions",
};

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

const navItemList: ListSpec = {
	kind: "list",
	key: "items",
	label: "Dropdown items",
	itemName: "dropdown item",
	fields: [
		text("label", "Label"),
		href("href", "Link"),
		text("hint", "Hint", {
			optional: true,
			help: "Small text under the label, e.g. a product's step.",
		}),
	],
	itemLabel: (item) => str(item.label) || "New dropdown item",
	newItem: () => ({
		id: newId(),
		visible: true,
		label: "",
		href: "",
		hint: "",
	}),
};

const linkList = (key: string, label: string): ListSpec => ({
	kind: "list",
	key,
	label,
	itemName: "link",
	fields: [text("label", "Label"), href("href", "Link")],
	itemLabel: (item) => str(item.label) || "New link",
	newItem: () => ({ id: newId(), visible: true, label: "", href: "" }),
});

const site: DocumentSpec = {
	description:
		"Shared across every page: the top navigation, the footer, and the chat assistant.",
	previewPath: () => "/",
	sections: [
		{
			title: "Header",
			fields: [
				group("header", "", [
					image("logo", "Logo"),
					{
						kind: "list",
						key: "links",
						label: "Navigation links",
						itemName: "navigation link",
						fields: [
							text("label", "Label"),
							href("href", "Link"),
							bool(
								"includeLiveProducts",
								"Add live products to the dropdown",
								"Every product marked Live is listed after the items below.",
							),
							navItemList,
						],
						itemLabel: (item) => str(item.label) || "New navigation link",
						newItem: () => ({
							id: newId(),
							visible: true,
							label: "",
							href: "",
							items: [],
							includeLiveProducts: false,
						}),
					},
					toggleLink("cta", "Call to action button"),
				]),
			],
		},
		{
			title: "Footer",
			fields: [
				group("footer", "", [
					image("logo", "Logo"),
					textarea("description", "Description", { rows: 3 }),
					{
						kind: "list",
						key: "columns",
						label: "Link columns",
						itemName: "column",
						fields: [
							text("heading", "Heading"),
							bool("includeLiveProducts", "Add live products to this column"),
							linkList("links", "Links"),
						],
						itemLabel: (item) => str(item.heading) || "New column",
						newItem: () => ({
							id: newId(),
							visible: true,
							heading: "",
							links: [],
							includeLiveProducts: false,
						}),
					},
					bool(
						"showSocialLinks",
						"Show social links",
						"Lists the socials marked “Show in footer” on the Socials page.",
					),
					text("contactHeading", "Contact heading"),
					{ kind: "email", key: "contactEmail", label: "Contact email" },
					text("copyright", "Copyright", {
						help: "{year} becomes the current year.",
					}),
					text("tagline", "Tagline", { optional: true }),
				]),
			],
		},
		{
			title: "Chat assistant",
			fields: [
				group("chat", "", [
					bool("enabled", "Show the chat assistant"),
					image("avatar", "Avatar"),
					{
						kind: "list",
						key: "teasers",
						label: "Teaser messages",
						help: "The bubbles that cycle beside the closed chat button. Pages without their own set use “Every other page”.",
						itemName: "teaser set",
						fields: [
							{
								kind: "select",
								key: "page",
								label: "Page",
								options: options(CHAT_PAGES, CHAT_PAGE_LABELS),
							},
							textList("messages", "Messages", "message"),
						],
						itemLabel: (item) =>
							CHAT_PAGE_LABELS[item.page as ChatPage] ?? "New teaser set",
						newItem: () => ({
							id: newId(),
							visible: true,
							page: "home",
							messages: [],
						}),
					},
				]),
			],
		},
	],
};

const products: DocumentSpec = {
	description:
		"The student path. Used by the home page, the Products page, the navigation, the footer, and the FAQ. Steps are numbered in this order.",
	previewPath: () => "/products",
	sections: [
		{
			title: "Products",
			fields: [
				{
					kind: "list",
					key: "items",
					label: "",
					itemName: "product",
					fields: [
						text("name", "Name"),
						text("id", "ID", {
							help: "Used for the home page anchor (/#id) and to link product teams. Changing it breaks links already shared.",
						}),
						text("stage", "Step label", { help: "e.g. “Choose a course”." }),
						text("tagline", "Short description"),
						textarea("description", "Long description", { rows: 4 }),
						text("audience", "Audience", { help: "Who the product is for." }),
						{
							kind: "select",
							key: "status",
							label: "Status",
							options: options(PRODUCT_STATUSES, {
								Live: "Live",
								Pilot: "Pilot",
								Soon: "Coming soon",
							}),
						},
						image("logo", "Logo"),
						image("image", "Screenshot", { optional: true }),
						toggleLink(
							"button",
							"Button",
							"Label and link of the product's button.",
						),
					],
					itemLabel: (item, index) =>
						`${index + 1}. ${str(item.name) || "New product"}`,
					newItem: () => ({
						id: "",
						visible: true,
						name: "",
						logo: emptyImage(),
						stage: "",
						tagline: "",
						description: "",
						audience: "",
						status: "Soon",
						button: { visible: false, label: "Visit", href: "" },
					}),
					onItemChange: follow("name", "id"),
				},
			],
		},
	],
};

const partners: DocumentSpec = {
	description:
		"Partner tiers and logos. Used by the home page (“Trusted by” strip and Ecosystem) and the About page.",
	previewPath: () => "/#ecosystem",
	sections: [
		{
			title: "Tiers",
			help: "Each tier is a card in the home page Ecosystem section.",
			fields: [
				{
					kind: "list",
					key: "tiers",
					label: "",
					itemName: "tier",
					fields: [
						text("title", "Card title", {
							help: "Plural, e.g. “Strategic Partners”.",
						}),
						text("name", "Singular name", {
							help: "Shown under each partner on the About page, e.g. “Strategic Partner”.",
						}),
						text("id", "ID"),
						textarea("description", "Description", { rows: 3 }),
						href("href", "Card link", {
							optional: true,
							help: "Leave empty for a card without a link.",
						}),
						{
							kind: "select",
							key: "style",
							label: "Layout",
							options: options(TIER_STYLES, {
								featured: "Featured (full width card)",
								stack: "Stacked logos",
								grid: "Logo grid",
							}),
						},
						bool(
							"showOnAbout",
							"Show on the About page",
							"Partners in this tier then need a description, link text, and website.",
						),
					],
					itemLabel: (item) => str(item.title) || "New tier",
					newItem: () => ({
						id: "",
						visible: true,
						name: "",
						title: "",
						description: "",
						href: "",
						style: "grid",
						showOnAbout: false,
					}),
					onItemChange: follow("title", "id"),
				},
			],
		},
		{
			title: "Partners",
			fields: [
				{
					kind: "list",
					key: "items",
					label: "",
					itemName: "partner",
					fields: [
						text("name", "Name"),
						{
							kind: "select",
							key: "tierId",
							label: "Tier",
							options: tierOptions,
						},
						image("logo", "Logo"),
						{
							kind: "select",
							key: "logoStyle",
							label: "Logo colors",
							options: options(LOGO_STYLES, {
								solid: "Solid blue",
								duotone: "Two tone blue",
							}),
						},
						bool(
							"wordmark",
							"Logo is a wordmark",
							"The logo already spells the name, so no label is drawn beside it.",
						),
						textarea("description", "Description", { rows: 3, optional: true }),
						text("linkLabel", "Website link text", { optional: true }),
						href("href", "Website URL", { optional: true }),
						bool("showInStrip", "Show in the “Trusted by” strip"),
						{
							kind: "number",
							key: "stripHeight",
							label: "Logo height in the strip",
							min: 4,
							max: 24,
							help: "In quarter rem steps: 8 is 2rem, 11 is 2.75rem.",
							showIf: (item) => item.showInStrip === true,
						},
					],
					itemLabel: (item, _index, ctx) => {
						const tier = ctx.content.partners.tiers.find(
							(t) => t.id === item.tierId,
						);
						const name = str(item.name) || "New partner";
						return tier ? `${name} · ${tier.name}` : name;
					},
					newItem: () => ({
						id: newId(),
						visible: true,
						name: "",
						tierId: "",
						logo: emptyImage(),
						logoStyle: "solid",
						wordmark: false,
						description: "",
						linkLabel: "",
						href: "",
						showInStrip: true,
						stripHeight: 8,
					}),
				},
			],
		},
	],
};

const team: DocumentSpec = {
	description:
		"Team groups and members. Every member gets a profile page at /about/team/<slug>.",
	previewPath: () => "/about#team",
	sections: [
		{
			title: "Groups",
			help: "Shown in this order on the About page. Product teams appear under their product.",
			fields: [
				{
					kind: "list",
					key: "groups",
					label: "",
					itemName: "group",
					fields: [
						text("title", "Title"),
						text("label", "Label on profiles", {
							optional: true,
							help: "e.g. “Founder”. Falls back to the title.",
						}),
						text("id", "ID"),
						{
							kind: "select",
							key: "kind",
							label: "Type",
							options: options(TEAM_GROUP_KINDS, {
								people: "People group",
								product: "Product team",
							}),
						},
						{
							kind: "select",
							key: "productId",
							label: "Product",
							options: productOptions,
							showIf: (item) => item.kind === "product",
						},
						{
							kind: "url",
							key: "url",
							label: "Product team URL",
							optional: true,
							showIf: (item) => item.kind === "product",
						},
					],
					itemLabel: (item) => str(item.title) || "New group",
					newItem: () => ({
						id: "",
						visible: true,
						title: "",
						label: "",
						kind: "people",
						productId: "",
						url: "",
					}),
					onItemChange: follow("title", "id"),
				},
			],
		},
		{
			title: "Members",
			fields: [
				{
					kind: "list",
					key: "members",
					label: "",
					itemName: "member",
					fields: [
						text("name", "Name"),
						text("role", "Role"),
						{
							kind: "select",
							key: "groupId",
							label: "Group",
							options: groupOptions,
						},
						text("slug", "URL slug", {
							help: "Profile page: /about/team/<slug>. Changing it breaks links already shared.",
						}),
						image("photo", "Photo", { optional: true }),
						textarea("bio", "Bio", {
							rows: 4,
							optional: true,
							help: "Used as the profile description. Leave empty for one written from the role.",
						}),
						{ kind: "url", key: "linkedin", label: "LinkedIn", optional: true },
					],
					itemLabel: (item, _index, ctx) => {
						const groupTitle = ctx.content.team.groups.find(
							(g) => g.id === item.groupId,
						)?.title;
						const name = str(item.name) || "New member";
						return groupTitle ? `${name} · ${groupTitle}` : name;
					},
					newItem: () => ({
						id: newId(),
						visible: true,
						slug: "",
						name: "",
						role: "",
						groupId: "",
						bio: "",
						linkedin: "",
					}),
					onItemChange: follow("name", "slug"),
				},
			],
		},
	],
};

const home: DocumentSpec = {
	description: "Copy for the home page sections.",
	previewPath: () => "/",
	sections: [
		seoSection,
		{
			title: "Hero",
			help: "The “Trusted by” logos come from Partners.",
			fields: [
				group("hero", "", [
					text("headline", "Headline"),
					text("headlineSecondLine", "Headline second line", {
						optional: true,
					}),
					textarea("subheadline", "Subheadline", { rows: 3 }),
					toggleLink("primaryButton", "Primary button"),
					toggleLink("secondaryButton", "Secondary button"),
				]),
				group("trustedBy", "", [text("heading", "“Trusted by” heading")]),
			],
		},
		{
			title: "Schools",
			fields: [
				group("schools", "", [
					text("heading", "Heading"),
					{
						kind: "list",
						key: "items",
						label: "School logos",
						itemName: "school",
						fields: [text("name", "Name"), image("logo", "Logo")],
						itemLabel: (item) => str(item.name) || "New school",
						newItem: () => ({
							id: newId(),
							visible: true,
							name: "",
							logo: emptyImage(),
						}),
					},
				]),
			],
		},
		{
			title: "Products",
			help: "The products themselves are edited under Products.",
			fields: [group("products", "", sectionHeading)],
		},
		{
			title: "Scholar Stories",
			fields: [
				group("stories", "", [
					...sectionHeading,
					textarea("adBlockerNote", "Ad blocker note", {
						rows: 2,
						help: "Shown when a LinkedIn post cannot be embedded.",
					}),
					{
						kind: "list",
						key: "items",
						label: "Testimonials",
						itemName: "testimonial",
						fields: [
							textarea("quote", "Quote", { rows: 4 }),
							text("name", "Name"),
							text("role", "Role", { optional: true }),
							{
								kind: "url",
								key: "postUrl",
								label: "Post link",
								help: "LinkedIn post links are embedded on the page.",
							},
						],
						itemLabel: (item) => str(item.name) || "New testimonial",
						newItem: () => ({
							id: newId(),
							visible: true,
							quote: "",
							name: "",
							role: "",
							postUrl: "",
						}),
					},
				]),
			],
		},
		{
			title: "Ecosystem",
			help: "Tiers and partners are edited under Partners.",
			fields: [
				group("ecosystem", "", [
					...sectionHeading,
					toggleLink("knowMore", "“Know more” link"),
				]),
			],
		},
		{
			title: "Press",
			fields: [
				group("press", "", [
					...sectionHeading,
					{
						kind: "list",
						key: "items",
						label: "Articles",
						itemName: "article",
						fields: [
							text("outlet", "Outlet"),
							textarea("headline", "Headline", { rows: 2 }),
							image("image", "Image"),
							text("linkLabel", "Link label"),
							href("href", "Article URL"),
						],
						itemLabel: (item) =>
							[str(item.outlet), str(item.headline)]
								.filter(Boolean)
								.join(" · ") || "New article",
						newItem: () => ({
							id: newId(),
							visible: true,
							outlet: "",
							headline: "",
							image: emptyImage(),
							linkLabel: "",
							href: "",
						}),
					},
				]),
			],
		},
		{
			title: "Get Started",
			fields: [
				group("getStarted", "", [
					...sectionHeading,
					textarea("description", "Description", { rows: 3 }),
					group("button", "Button", [
						href("href", "Link"),
						textList(
							"labels",
							"Labels",
							"label",
							"Shown one after another on the button.",
						),
					]),
				]),
			],
		},
		{
			title: "FAQs",
			fields: [
				group("faq", "", [
					...sectionHeading,
					text("contactText", "Contact text"),
					{ kind: "email", key: "contactEmail", label: "Contact email" },
					{
						kind: "list",
						key: "items",
						label: "Questions",
						itemName: "question",
						fields: [
							text("question", "Question"),
							textarea("answer", "Answer", {
								rows: 4,
								help: "{{availability}} becomes a sentence listing live, pilot, and upcoming products.",
							}),
						],
						itemLabel: (item) => str(item.question) || "New question",
						newItem: () => ({
							id: newId(),
							visible: true,
							question: "",
							answer: "",
						}),
					},
				]),
			],
		},
	],
};

const titledText = (key: string, label: string) =>
	group(key, label, [
		text("heading", "Heading"),
		textarea("text", "Text", { rows: 4 }),
	]);

const about: DocumentSpec = {
	description: "Copy for the About page.",
	previewPath: () => "/about",
	sections: [
		seoSection,
		{
			title: "Company Overview",
			fields: [
				group("overview", "", [
					text("heading", "Heading"),
					image("logo", "Logo"),
					textarea("intro", "Intro", { rows: 3 }),
					titledText("whoWeAre", "Who We Are"),
					titledText("whatWeDo", "What We Do"),
				]),
			],
		},
		{
			title: "Mission & Vision",
			fields: [
				group("missionVision", "", [
					text("heading", "Heading"),
					titledText("vision", "Vision"),
					titledText("mission", "Mission"),
				]),
			],
		},
		{
			title: "Sustainable Development Goals",
			fields: [
				group("sdgs", "", [
					text("heading", "Heading"),
					textarea("intro", "Intro", { rows: 3 }),
					{
						kind: "list",
						key: "cards",
						label: "Cards",
						itemName: "card",
						fields: [
							image("image", "Image"),
							text("title", "Title"),
							textarea("description", "Description", { rows: 3 }),
						],
						itemLabel: (item) => str(item.title) || "New card",
						newItem: () => ({
							id: newId(),
							visible: true,
							image: emptyImage(),
							title: "",
							description: "",
						}),
					},
				]),
			],
		},
		{
			title: "Partner Ecosystem",
			help: "Partners in tiers marked “Show on the About page” are listed here.",
			fields: [
				group("partners", "", [
					text("heading", "Heading"),
					textarea("intro", "Intro", { rows: 3 }),
				]),
			],
		},
		{
			title: "Team",
			help: "Groups and members are edited under Team members.",
			fields: [
				group("team", "", [
					text("heading", "Heading"),
					textarea("intro", "Intro", { rows: 3 }),
					text("productTeamsHeading", "Product teams heading"),
					textarea("productTeamsIntro", "Product teams intro", { rows: 3 }),
				]),
			],
		},
	],
};

const SOCIAL_ICON_LABELS: Record<string, string> = {
	facebook: "Facebook",
	community: "Facebook Community",
	instagram: "Instagram",
	linkedin: "LinkedIn",
	x: "X",
	threads: "Threads",
	substack: "Substack",
	youtube: "YouTube",
	tiktok: "TikTok",
	github: "GitHub",
	discord: "Discord",
};

const socials: DocumentSpec = {
	description: "The Socials page. Profiles can also be listed in the footer.",
	previewPath: () => "/about/socials",
	sections: [
		seoSection,
		{
			title: "Platforms",
			fields: [
				text("heading", "Heading"),
				{
					kind: "list",
					key: "items",
					label: "Platform cards",
					itemName: "platform",
					fields: [
						text("name", "Name"),
						{
							kind: "select",
							key: "icon",
							label: "Icon",
							options: options(SOCIAL_ICONS, SOCIAL_ICON_LABELS),
						},
						href("href", "URL"),
						text("cta", "Screen reader label", {
							help: "e.g. “Follow on Instagram”.",
						}),
						{
							kind: "select",
							key: "kind",
							label: "Type",
							options: options(SOCIAL_KINDS, {
								profile: "Official profile",
								community: "Community group",
							}),
						},
						bool("inFooter", "Show in footer"),
					],
					itemLabel: (item) => str(item.name) || "New platform",
					newItem: () => ({
						id: newId(),
						visible: true,
						icon: "facebook",
						name: "",
						href: "",
						cta: "",
						kind: "profile",
						inFooter: true,
					}),
				},
			],
		},
	],
};

const productsPage: DocumentSpec = {
	description:
		"Copy for the Products page. The products themselves are edited under Products.",
	previewPath: () => "/products",
	sections: [
		seoSection,
		{
			title: "Hero",
			fields: [
				text("heroHeading", "Heading"),
				textarea("heroDescription", "Description", { rows: 3 }),
				text("scrollPrompt", "Scroll prompt"),
			],
		},
		{
			title: "Closing",
			fields: [
				text("closingHeading", "Heading"),
				textarea("closingDescription", "Description", { rows: 3 }),
				toggleLink("closingButton", "Button"),
				text("backToTopLabel", "Back to top label"),
			],
		},
	],
};

const teamProfile: DocumentSpec = {
	description:
		"The layout every team member's profile page shares. Members are edited under Team members.",
	previewPath: (content) => {
		const first = listedMembers(content).find((m) => m.visible);
		return first ? memberPath(first) : "/about";
	},
	sections: [
		{
			title: "Profile pages",
			fields: [
				text("titleTemplate", "Page title", {
					help: "{name} and {role} are filled in for each member.",
				}),
				image("fallbackImage", "Share image for members without a photo"),
				text("backLinkLabel", "Back link label"),
				href("backLinkHref", "Back link target"),
				text("relatedHeading", "Related members heading", {
					help: "{team} becomes the member's team, e.g. “the Vocation team”.",
				}),
			],
		},
	],
};

const legal = (path: string): DocumentSpec => ({
	description:
		"Each publish is kept in the version history, so earlier wording can be viewed and restored.",
	previewPath: () => path,
	sections: [
		seoSection,
		{
			title: "Page",
			fields: [
				text("title", "Title"),
				textarea("intro", "Intro", { rows: 3 }),
				{
					kind: "date",
					key: "lastUpdated",
					label: "Last updated",
					help: "Change this whenever the terms change.",
				},
				text("backLinkLabel", "Back link label"),
			],
		},
		{
			title: "Sections",
			help: "Numbered in this order. Subsections are lettered (a), (b), ...",
			fields: [
				{
					kind: "list",
					key: "sections",
					label: "",
					itemName: "section",
					fields: [
						text("heading", "Heading"),
						{ kind: "richtext", key: "body", label: "Text", optional: true },
						{
							kind: "list",
							key: "subsections",
							label: "Subsections",
							itemName: "subsection",
							fields: [
								text("heading", "Heading"),
								{
									kind: "richtext",
									key: "body",
									label: "Text",
									optional: true,
								},
							],
							itemLabel: (item, index) =>
								`(${String.fromCharCode(97 + index)}) ${str(item.heading) || "New subsection"}`,
							newItem: () => ({
								id: newId(),
								visible: true,
								heading: "",
								body: "",
							}),
						},
					],
					itemLabel: (item, index) =>
						`${index + 1}. ${str(item.heading) || "New section"}`,
					newItem: () => ({
						id: newId(),
						visible: true,
						heading: "",
						body: "",
						subsections: [],
					}),
				},
			],
		},
		{
			title: "Contact",
			help: "The last numbered section.",
			fields: [
				text("contactHeading", "Heading"),
				textarea("contactText", "Text", { rows: 2 }),
				{ kind: "email", key: "contactEmail", label: "Email" },
			],
		},
	],
});

export const DOCUMENT_SPECS: Record<CmsDocumentKey, DocumentSpec> = {
	site,
	products,
	partners,
	team,
	home,
	about,
	socials,
	productsPage,
	teamProfile,
	privacy: legal("/privacy-policy"),
	terms: legal("/terms-conditions"),
};

/** Order and grouping of the documents on the overview page. */
export const DOCUMENT_GROUPS: { title: string; keys: CmsDocumentKey[] }[] = [
	{ title: "Shared content", keys: ["site", "products", "partners", "team"] },
	{
		title: "Pages",
		keys: ["home", "about", "socials", "productsPage", "teamProfile"],
	},
	{ title: "Legal", keys: ["privacy", "terms"] },
];
