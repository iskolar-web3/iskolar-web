import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Eye, X } from "lucide-react";
import type { JSX } from "react";
import { setPreviewMode, usePreviewMode } from "@/lib/cms/preview";
import { cmsKeys, useSiteContentResult } from "@/lib/cms/queries";
import { CMS_DOCUMENT_LABELS } from "@/lib/cms/schema";

/**
 * Shown only to an admin previewing drafts. Says what is being shown and
 * which drafts could not be previewed because they would not pass publishing.
 */
export function PreviewBanner(): JSX.Element | null {
	const preview = usePreviewMode();
	const { invalidDrafts } = useSiteContentResult();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	if (!preview) return null;

	const exit = () => {
		setPreviewMode(false);
		queryClient.invalidateQueries({ queryKey: cmsKeys.all });
		// The preview opens in its own tab: close it to land back on the editor.
		// Browsers refuse to close some tabs, so fall back to opening the editor.
		window.close();
		window.setTimeout(() => {
			if (!window.closed) void navigate({ to: "/site-content" });
		}, 150);
	};

	return (
		<aside
			aria-label="Preview mode"
			className="fixed bottom-3 left-3 z-[60] flex max-w-[calc(100vw-7rem)] items-center gap-3 rounded-2xl bg-[#1f2a52] px-4 py-3 text-xs text-white shadow-xl"
		>
			<Eye className="h-4 w-4 shrink-0" aria-hidden />
			<div className="min-w-0">
				<p className="font-medium">Previewing draft content</p>
				<p className="text-white/70">
					Visitors still see the published site. Switch back to this tab after
					saving to refresh.
				</p>
				{invalidDrafts.length > 0 && (
					<p className="mt-1 text-amber-200">
						Showing the published copy of{" "}
						{invalidDrafts.map((key) => CMS_DOCUMENT_LABELS[key]).join(", ")}{" "}
						until its errors are fixed.
					</p>
				)}
			</div>
			<button
				type="button"
				onClick={exit}
				className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 hover:bg-white/25"
			>
				<X className="h-3 w-3" aria-hidden />
				Exit preview
			</button>
		</aside>
	);
}
