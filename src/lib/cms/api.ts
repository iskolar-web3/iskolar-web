import { type ApiResponse, BACKEND_URL, safeResponseJson } from "@/lib/api";
import {
	CMS_DOCUMENT_KEYS,
	type CmsContent,
	type CmsDocumentKey,
	cmsDocumentSchemas,
} from "./schema";
import { CMS_SEED } from "./seed";
import { type CmsIssue, type CmsWarning, stripHidden } from "./validate";

/**
 * The built in copy as visitors would get it, with hidden items removed. Shown
 * when the API cannot be reached; the API strips hidden items the same way.
 */
export const PUBLIC_SEED: CmsContent = stripHidden(CMS_SEED);

/** How long the public site waits for content before showing the built in copy. */
const CONTENT_TIMEOUT_MS = 4000;

export type SiteContentResult = {
	content: CmsContent;
	/** "fallback" when the API could not be reached and the built in copy is shown. */
	source: "api" | "fallback";
	/** Draft documents that fail validation; their published copy is shown instead. */
	invalidDrafts: CmsDocumentKey[];
};

export type CmsDocument = {
	documentKey: CmsDocumentKey;
	draft: unknown;
	published: unknown;
	draftRevision: number;
	draftUpdatedAt: string;
	draftUpdatedBy: string | null;
	publishedAt: string;
	publishedBy: string | null;
	hasUnpublishedChanges: boolean;
};

export type CmsVersionSummary = {
	id: string;
	documentKey: CmsDocumentKey;
	versionNumber: number;
	publishedAt: string;
	publishedBy: string | null;
};

export type CmsVersion = CmsVersionSummary & { content: unknown };

/** Error from an admin CMS call, with the server's issues or latest document when it sent them. */
export class CmsApiError extends Error {
	constructor(
		message: string,
		readonly status: number,
		readonly issues: CmsIssue[] = [],
		readonly document?: CmsDocument,
	) {
		super(message);
	}
}

async function fetchContentMap(
	path: string,
	init: RequestInit,
): Promise<Partial<Record<CmsDocumentKey, unknown>>> {
	const response = await fetch(`${BACKEND_URL}${path}`, init);
	if (!response.ok) throw new Error(`HTTP ${response.status}`);
	const result: ApiResponse<Partial<Record<CmsDocumentKey, unknown>>> =
		await safeResponseJson(response);
	return result.data ?? {};
}

/**
 * Checks each document on its own. A document that is missing or no longer
 * matches the content model is replaced by `fallback`, so one bad document
 * cannot take the whole site down.
 */
function parseDocuments(
	data: Partial<Record<CmsDocumentKey, unknown>>,
	fallback: CmsContent,
): { content: CmsContent; invalid: CmsDocumentKey[] } {
	const content = { ...fallback } as Record<CmsDocumentKey, unknown>;
	const invalid: CmsDocumentKey[] = [];
	for (const key of CMS_DOCUMENT_KEYS) {
		const parsed = cmsDocumentSchemas[key].safeParse(data[key]);
		// Hidden items never reach visitors, whatever the server sent.
		if (parsed.success) content[key] = stripHidden(parsed.data);
		else invalid.push(key);
	}
	return { content: content as CmsContent, invalid };
}

/** Published content for visitors. Never throws: falls back to the built in copy. */
export async function getPublishedContent(): Promise<SiteContentResult> {
	try {
		const data = await fetchContentMap("/cms/content", {
			signal: AbortSignal.timeout(CONTENT_TIMEOUT_MS),
		});
		const { content, invalid } = parseDocuments(data, PUBLIC_SEED);
		if (invalid.length > 0) {
			console.warn(
				"Site content failed validation, using built in copy:",
				invalid,
			);
		}
		return { content, source: "api", invalidDrafts: [] };
	} catch {
		return { content: PUBLIC_SEED, source: "fallback", invalidDrafts: [] };
	}
}

/**
 * Draft content for an admin in preview mode. A draft that would not pass
 * publishing shows its published copy, and is reported so the banner can say so.
 */
export async function getPreviewContent(): Promise<SiteContentResult> {
	const published = await getPublishedContent();
	try {
		const data = await fetchContentMap("/admin/cms/preview", {
			credentials: "include",
			cache: "no-store",
		});
		const { content, invalid } = parseDocuments(data, published.content);
		return { content, source: "api", invalidDrafts: invalid };
	} catch {
		return published;
	}
}

async function adminRequest<T>(path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(`${BACKEND_URL}${path}`, {
		credentials: "include",
		cache: "no-store",
		...init,
		headers: {
			...(init?.body ? { "Content-Type": "application/json" } : {}),
			...init?.headers,
		},
	});
	const result = await safeResponseJson<ApiResponse<unknown>>(response);
	if (!response.ok) {
		const data = (result as { data?: unknown }).data;
		const issues =
			data && typeof data === "object" && "issues" in data
				? (data.issues as CmsIssue[])
				: [];
		const document =
			data && typeof data === "object" && "documentKey" in data
				? (data as CmsDocument)
				: undefined;
		throw new CmsApiError(result.message, response.status, issues, document);
	}
	return (result as { data: T }).data;
}

export const getCmsDocuments = () =>
	adminRequest<CmsDocument[]>("/admin/cms/documents");

export const getCmsDocument = (key: CmsDocumentKey) =>
	adminRequest<CmsDocument>(`/admin/cms/documents/${key}`);

export const saveCmsDraft = (
	key: CmsDocumentKey,
	content: unknown,
	baseRevision: number,
) =>
	adminRequest<CmsDocument>(`/admin/cms/documents/${key}`, {
		method: "PUT",
		body: JSON.stringify({ content, baseRevision }),
	});

export const discardCmsDraft = (key: CmsDocumentKey, baseRevision: number) =>
	adminRequest<CmsDocument>(`/admin/cms/documents/${key}/discard`, {
		method: "POST",
		body: JSON.stringify({ baseRevision }),
	});

export const publishCmsDocuments = (
	documents: { key: CmsDocumentKey; revision: number }[],
) =>
	adminRequest<{ documents: CmsDocument[]; warnings: CmsWarning[] }>(
		"/admin/cms/publish",
		{ method: "POST", body: JSON.stringify({ documents }) },
	);

export const getCmsVersions = (key: CmsDocumentKey) =>
	adminRequest<CmsVersionSummary[]>(`/admin/cms/documents/${key}/versions`);

export const getCmsVersion = (id: string) =>
	adminRequest<CmsVersion>(`/admin/cms/versions/${id}`);

export const restoreCmsVersion = (
	key: CmsDocumentKey,
	id: string,
	baseRevision: number,
) =>
	adminRequest<CmsDocument>(
		`/admin/cms/documents/${key}/versions/${id}/restore`,
		{ method: "POST", body: JSON.stringify({ baseRevision }) },
	);
