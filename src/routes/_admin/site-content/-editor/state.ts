import {
	CMS_DOCUMENT_KEYS,
	type CmsContent,
	type CmsDocumentKey,
	cmsDocumentSchemas,
} from "@/lib/cms/schema";
import { CMS_SEED } from "@/lib/cms/seed";
import {
	type CmsIssue,
	type CmsPath,
	type CmsWarning,
	crossCheck,
	findCountMismatches,
	validateDocument,
} from "@/lib/cms/validate";
import type { DocumentSpec, EditorContext, FieldSpec, Item } from "./spec";

export const pathKey = (path: CmsPath) => path.join(".");

export function getIn(root: unknown, path: CmsPath): unknown {
	let value = root;
	for (const segment of path) {
		if (value === null || typeof value !== "object") return undefined;
		value = (value as Record<string | number, unknown>)[segment];
	}
	return value;
}

/** Copy of `root` with `value` at `path`. `undefined` removes an object key. */
export function setIn(root: unknown, path: CmsPath, value: unknown): unknown {
	if (path.length === 0) return value;
	const [head, ...rest] = path;
	if (Array.isArray(root)) {
		const copy = root.slice();
		copy[head as number] = setIn(copy[head as number], rest, value);
		return copy;
	}
	const base =
		root !== null && typeof root === "object"
			? (root as Record<string, unknown>)
			: {};
	const next = setIn(base[head as string], rest, value);
	if (next === undefined) {
		const { [head as string]: _removed, ...others } = base;
		return others;
	}
	return { ...base, [head as string]: next };
}

export type IssueMap = Map<string, string[]>;

export function toIssueMap(issues: CmsIssue[]): IssueMap {
	const map: IssueMap = new Map();
	for (const issue of issues) {
		const key = pathKey(issue.path);
		map.set(key, [...(map.get(key) ?? []), issue.message]);
	}
	return map;
}

/** Issues at `path` or anywhere inside it. */
export function countIssuesUnder(map: IssueMap, path: CmsPath): number {
	const prefix = pathKey(path);
	let count = 0;
	for (const [key, messages] of map) {
		if (key === prefix || key.startsWith(`${prefix}.`))
			count += messages.length;
	}
	return count;
}

/**
 * Every document parsed for the editor: drafts where they pass, else the
 * published copy, else the built in copy. Lets pickers and cross checks run
 * even while another document is half edited.
 */
export function usableContent(
	documents: {
		documentKey: CmsDocumentKey;
		draft: unknown;
		published: unknown;
	}[],
	overrides: Partial<Record<CmsDocumentKey, unknown>> = {},
): CmsContent {
	const content = { ...CMS_SEED } as Record<CmsDocumentKey, unknown>;
	for (const key of CMS_DOCUMENT_KEYS) {
		const doc = documents.find((d) => d.documentKey === key);
		const candidates = [
			key in overrides ? overrides[key] : undefined,
			doc?.draft,
			doc?.published,
		];
		for (const candidate of candidates) {
			const parsed = cmsDocumentSchemas[key].safeParse(candidate);
			if (parsed.success) {
				content[key] = parsed.data;
				break;
			}
		}
	}
	return content as CmsContent;
}

/**
 * What would stop `key` from publishing, judged against the other documents'
 * drafts, plus count phrases anywhere on the site that no longer match. A
 * change here (hiding a product) can make copy elsewhere (“six products”)
 * wrong, so warnings are not limited to this document. Paths point into the
 * unfiltered drafts; hidden items are skipped, not removed.
 */
export function checkDocument(
	key: CmsDocumentKey,
	value: unknown,
	documents: {
		documentKey: CmsDocumentKey;
		draft: unknown;
		published: unknown;
	}[],
): { issues: CmsIssue[]; warnings: CmsWarning[]; content: CmsContent } {
	const own = validateDocument(key, value);
	const content = usableContent(documents, { [key]: value });
	if (!own.success) return { issues: own.issues, warnings: [], content };
	const issues = crossCheck(content).filter((issue) => issue.document === key);
	return { issues, warnings: findCountMismatches(content), content };
}

// ---------------------------------------------------------------------------
// Human readable paths, e.g. "Members › Jane Cruz › URL slug"
// ---------------------------------------------------------------------------

function describeFields(
	fields: FieldSpec[],
	root: unknown,
	path: CmsPath,
	ctx: EditorContext,
	crumbs: string[],
): string[] {
	const [head, ...rest] = path;
	const field = fields.find((f) => f.key === head);
	if (!field) return crumbs;
	const own = field.label ? [...crumbs, field.label] : crumbs;
	const value = getIn(root, [head]);
	if (field.kind === "group") {
		return describeFields(field.fields, value, rest, ctx, own);
	}
	if (field.kind === "list" && rest.length > 0) {
		const [index, ...inner] = rest;
		const items = Array.isArray(value) ? (value as Item[]) : [];
		const item = items[index as number];
		const label = item
			? field.itemLabel(item, index as number, ctx)
			: `${field.itemName} ${Number(index) + 1}`;
		return inner.length > 0
			? describeFields(field.fields, item, inner, ctx, [...own, label])
			: [...own, label];
	}
	if (field.kind === "image" || field.kind === "toggleLink") {
		const part = rest[0];
		const names: Record<string, string> = {
			src: "image",
			alt: "alt text",
			label: "label",
			href: "link",
		};
		return part ? [...own, names[String(part)] ?? String(part)] : own;
	}
	return own;
}

export function describePath(
	spec: DocumentSpec,
	root: unknown,
	path: CmsPath,
	ctx: EditorContext,
): string {
	for (const section of spec.sections) {
		if (section.fields.some((f) => f.key === path[0])) {
			return [
				section.title,
				...describeFields(section.fields, root, path, ctx, []),
			]
				.filter(Boolean)
				.join(" › ");
		}
	}
	return path.join(" › ");
}

/** DOM id of the input for `path`, so an issue in the summary can jump to it. */
export const fieldId = (path: CmsPath) => `cms-${pathKey(path)}`;
