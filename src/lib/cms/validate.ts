// Checks that span documents, plus the "six products" text check.
//
// SHARED FILE: an identical copy lives in server/src/cms/validate.ts. Edit both
// together. Zod only and relative imports only (see schema.ts).

import {
	CMS_DOCUMENT_KEYS,
	type CmsContent,
	type CmsDocumentKey,
	cmsDocumentSchemas,
} from "./schema";

export type CmsPath = (string | number)[];

export type CmsIssue = {
	document: CmsDocumentKey;
	path: CmsPath;
	message: string;
};

export type CmsWarning = CmsIssue & { text: string };

export type DocumentValidation =
	| { success: true; data: unknown; issues: [] }
	| { success: false; issues: CmsIssue[] };

/** Runs one document through its schema. `data` is the cleaned (trimmed) copy. */
export function validateDocument(
	document: CmsDocumentKey,
	value: unknown,
): DocumentValidation {
	const result = cmsDocumentSchemas[document].safeParse(value);
	if (result.success) return { success: true, data: result.data, issues: [] };
	return {
		success: false,
		issues: result.error.issues.map((issue) => ({
			document,
			path: issue.path.filter(
				(part): part is string | number => typeof part !== "symbol",
			),
			message: issue.message,
		})),
	};
}

/**
 * Rules between documents: every member's group exists, product teams point at
 * a real product, every partner sits in a real tier, and partners listed on the
 * About page have the copy and link that page shows.
 */
export function crossCheck(content: CmsContent): CmsIssue[] {
	const issues: CmsIssue[] = [];
	const productIds = new Set(content.products.items.map((p) => p.id));
	const groupIds = new Set(content.team.groups.map((g) => g.id));
	const tiers = new Map(content.partners.tiers.map((t) => [t.id, t]));

	content.team.groups.forEach((group, index) => {
		if (group.kind === "product" && !productIds.has(group.productId)) {
			issues.push({
				document: "team",
				path: ["groups", index, "productId"],
				message: "Pick the product this team builds.",
			});
		}
	});

	content.team.members.forEach((member, index) => {
		if (!groupIds.has(member.groupId)) {
			issues.push({
				document: "team",
				path: ["members", index, "groupId"],
				message: "Pick a group that exists.",
			});
		}
	});

	content.partners.items.forEach((partner, index) => {
		const tier = tiers.get(partner.tierId);
		if (!tier) {
			issues.push({
				document: "partners",
				path: ["items", index, "tierId"],
				message: "Pick a tier that exists.",
			});
			return;
		}
		if (!tier.showOnAbout) return;
		const required = ["description", "linkLabel", "href"] as const;
		for (const field of required) {
			if (partner[field] === "") {
				issues.push({
					document: "partners",
					path: ["items", index, field],
					message: `Required for partners shown on the About page.`,
				});
			}
		}
	});

	return issues;
}

/** Validates every document and the rules between them. */
export function validateContent(
	content: Record<CmsDocumentKey, unknown>,
):
	| { success: true; data: CmsContent }
	| { success: false; issues: CmsIssue[] } {
	const issues: CmsIssue[] = [];
	const data: Partial<Record<CmsDocumentKey, unknown>> = {};
	for (const key of CMS_DOCUMENT_KEYS) {
		const result = validateDocument(key, content[key]);
		if (result.success) data[key] = result.data;
		else issues.push(...result.issues);
	}
	if (issues.length > 0) return { success: false, issues };
	const parsed = data as CmsContent;
	const crossIssues = crossCheck(parsed);
	if (crossIssues.length > 0) return { success: false, issues: crossIssues };
	return { success: true, data: parsed };
}

// ---------------------------------------------------------------------------
// Hidden items
// ---------------------------------------------------------------------------

/** Removes every list item switched off with `visible: false`, at any depth. */
export function stripHidden<T>(value: T): T {
	if (Array.isArray(value)) {
		return value
			.filter(
				(item) =>
					!(
						item !== null &&
						typeof item === "object" &&
						"visible" in item &&
						item.visible === false
					),
			)
			.map((item) => stripHidden(item)) as T;
	}
	if (value !== null && typeof value === "object") {
		return Object.fromEntries(
			Object.entries(value).map(([key, item]) => [key, stripHidden(item)]),
		) as T;
	}
	return value;
}

// ---------------------------------------------------------------------------
// Count words in copy
// ---------------------------------------------------------------------------

const NUMBER_WORDS = [
	"zero",
	"one",
	"two",
	"three",
	"four",
	"five",
	"six",
	"seven",
	"eight",
	"nine",
	"ten",
	"eleven",
	"twelve",
	"thirteen",
	"fourteen",
	"fifteen",
	"sixteen",
	"seventeen",
	"eighteen",
	"nineteen",
	"twenty",
];

/** "six" for 6, digits past twenty. */
export function numberWord(value: number): string {
	return NUMBER_WORDS[value] ?? String(value);
}

// "six products", "Six connected products", "6 partners". Up to two words may
// sit between the number and the noun, but not "of", so "one of our products"
// is not read as a count.
const COUNT_PATTERN = new RegExp(
	`\\b(${NUMBER_WORDS.join("|")}|\\d{1,3})\\s+((?:(?!of\\b|the\\b|our\\b|your\\b|their\\b|its\\b)[a-z-]+\\s+){0,2}?)(products?|partners?|schools?)\\b`,
	"gi",
);

// Values that are never prose.
const SKIP_KEYS = new Set([
	"id",
	"href",
	"src",
	"slug",
	"postUrl",
	"linkedin",
	"url",
	"tierId",
	"groupId",
	"productId",
	"icon",
	"lastUpdated",
]);

function visibleCount(items: { visible: boolean }[]): number {
	return items.filter((item) => item.visible).length;
}

function walkStrings(
	value: unknown,
	path: CmsPath,
	visit: (text: string, path: CmsPath) => void,
) {
	if (typeof value === "string") {
		visit(value, path);
	} else if (Array.isArray(value)) {
		value.forEach((item, index) => {
			// Hidden items never reach visitors, so their copy cannot mislead.
			if (item && typeof item === "object" && item.visible === false) return;
			walkStrings(item, [...path, index], visit);
		});
	} else if (value && typeof value === "object") {
		for (const [key, item] of Object.entries(value)) {
			if (SKIP_KEYS.has(key)) continue;
			walkStrings(item, [...path, key], visit);
		}
	}
}

/**
 * Finds copy such as "six products" whose number no longer matches the list it
 * describes. Warnings only: they never block publishing.
 */
export function findCountMismatches(content: CmsContent): CmsWarning[] {
	const counts: Record<string, { count: number; noun: string }> = {
		product: {
			count: visibleCount(content.products.items),
			noun: "products",
		},
		partner: {
			count: visibleCount(content.partners.items),
			noun: "partners",
		},
		school: {
			count: visibleCount(content.home.schools.items),
			noun: "schools",
		},
	};

	const warnings: CmsWarning[] = [];
	for (const document of CMS_DOCUMENT_KEYS) {
		walkStrings(content[document], [], (text, path) => {
			for (const match of text.matchAll(COUNT_PATTERN)) {
				const [phrase, numberText, , noun] = match;
				const lower = numberText.toLowerCase();
				const stated = /^\d+$/.test(lower)
					? Number(lower)
					: NUMBER_WORDS.indexOf(lower);
				const expected = counts[noun.toLowerCase().replace(/s$/, "")];
				if (!expected || stated === expected.count) continue;
				warnings.push({
					document,
					path,
					text: phrase,
					message: `Says "${phrase}", but ${expected.count} ${expected.noun} are visible. Update this text if the count changed.`,
				});
			}
		});
	}
	return warnings;
}
