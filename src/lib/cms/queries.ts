import { queryOptions, useQuery } from "@tanstack/react-query";
import {
	getCmsDocument,
	getCmsDocuments,
	getCmsVersions,
	getPreviewContent,
	getPublishedContent,
	PUBLIC_SEED,
	type SiteContentResult,
} from "./api";
import { isPreviewMode, usePreviewMode } from "./preview";
import type { CmsContent, CmsDocumentKey } from "./schema";

export const cmsKeys = {
	all: ["cms"] as const,
	content: (preview: boolean) =>
		[...cmsKeys.all, "content", preview ? "draft" : "published"] as const,
	documents: () => [...cmsKeys.all, "documents"] as const,
	document: (key: CmsDocumentKey) =>
		[...cmsKeys.all, "documents", key] as const,
	versions: (key: CmsDocumentKey) => [...cmsKeys.all, "versions", key] as const,
};

export function siteContentQueryOptions(preview: boolean) {
	return queryOptions({
		queryKey: cmsKeys.content(preview),
		queryFn: preview ? getPreviewContent : getPublishedContent,
		// Preview follows the editor: refetch whenever the tab regains focus.
		staleTime: preview ? 0 : 5 * 60 * 1000,
		refetchOnWindowFocus: preview,
	});
}

/** For route loaders: waits for content so pages never render with stale copy. */
export function currentSiteContentQueryOptions() {
	return siteContentQueryOptions(isPreviewMode());
}

const FALLBACK: SiteContentResult = {
	content: PUBLIC_SEED,
	source: "fallback",
	invalidDrafts: [],
};

export function useSiteContentResult(): SiteContentResult {
	const preview = usePreviewMode();
	const { data } = useQuery(siteContentQueryOptions(preview));
	return data ?? FALLBACK;
}

/**
 * The website copy for the current visitor: published content, or drafts while
 * an admin is in preview mode. Landing routes load it before rendering; until
 * it arrives elsewhere (e.g. the chat widget), the built in copy stands in.
 */
export function useSiteContent(): CmsContent {
	return useSiteContentResult().content;
}

export function cmsDocumentsQueryOptions() {
	return queryOptions({
		queryKey: cmsKeys.documents(),
		queryFn: getCmsDocuments,
		staleTime: 0,
	});
}

export function cmsDocumentQueryOptions(key: CmsDocumentKey) {
	return queryOptions({
		queryKey: cmsKeys.document(key),
		queryFn: () => getCmsDocument(key),
		staleTime: 0,
	});
}

export function cmsVersionsQueryOptions(key: CmsDocumentKey) {
	return queryOptions({
		queryKey: cmsKeys.versions(key),
		queryFn: () => getCmsVersions(key),
		staleTime: 0,
	});
}
