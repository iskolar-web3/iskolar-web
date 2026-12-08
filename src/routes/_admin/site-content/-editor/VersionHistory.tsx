import { useQuery } from "@tanstack/react-query";
import { History, Loader2, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { type CmsDocument, getCmsVersion } from "@/lib/cms/api";
import { cmsKeys, cmsVersionsQueryOptions } from "@/lib/cms/queries";
import { CMS_DOCUMENT_LABELS, type CmsDocumentKey } from "@/lib/cms/schema";
import { cn } from "@/lib/utils";
import { EditorProvider, FieldList } from "./fields";
import { formatWhen } from "./shared";
import { DOCUMENT_SPECS } from "./spec";
import { usableContent } from "./state";

const NO_ISSUES = new Map<string, string[]>();
const noop = () => {};

/**
 * Every published version of a document, newest first. A version can be read
 * in full and copied back into the draft, to be published again.
 */
export function VersionHistory({
	documentKey,
	documents,
	open,
	onOpenChange,
	onRestore,
	restoring,
}: {
	documentKey: CmsDocumentKey;
	documents: CmsDocument[];
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onRestore: (versionId: string, versionNumber: number) => void;
	restoring: boolean;
}) {
	const versions = useQuery({
		...cmsVersionsQueryOptions(documentKey),
		enabled: open,
	});
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const selected = selectedId ?? versions.data?.[0]?.id ?? null;
	const version = useQuery({
		queryKey: [...cmsKeys.all, "version", selected],
		queryFn: () => getCmsVersion(selected as string),
		enabled: open && selected !== null,
		staleTime: Number.POSITIVE_INFINITY,
	});

	const spec = DOCUMENT_SPECS[documentKey];
	const ctx = useMemo(
		() => ({
			content: usableContent(documents, {
				[documentKey]: version.data?.content,
			}),
		}),
		[documents, documentKey, version.data],
	);
	const latest = versions.data?.[0]?.id;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="flex max-h-[90vh] flex-col sm:max-w-5xl">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2 font-normal">
						<History className="h-5 w-5 text-[#3A52A6]" />
						{CMS_DOCUMENT_LABELS[documentKey]} history
					</DialogTitle>
					<DialogDescription>
						Every publish is kept. Restoring copies a version into the draft,
						where you can review it before publishing again.
					</DialogDescription>
				</DialogHeader>

				<div className="grid min-h-0 flex-1 gap-4 md:grid-cols-[240px_1fr]">
					<div className="min-h-0 overflow-y-auto rounded-lg border border-[#E0ECFF]">
						{versions.isLoading && (
							<p className="p-3 text-sm text-[#6B7280]">Loading versions…</p>
						)}
						{versions.isError && (
							<p className="p-3 text-sm text-red-600">
								Could not load the history.
							</p>
						)}
						<ul>
							{versions.data?.map((item) => (
								<li key={item.id}>
									<button
										type="button"
										onClick={() => setSelectedId(item.id)}
										className={cn(
											"w-full border-b border-[#E0ECFF] px-3 py-2.5 text-left last:border-b-0",
											item.id === selected
												? "bg-[#E0ECFF]"
												: "hover:bg-[#F8FBFF]",
										)}
									>
										<span className="flex items-center justify-between gap-2 text-sm text-primary">
											Version {item.versionNumber}
											{item.id === latest && (
												<span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-700">
													Live
												</span>
											)}
										</span>
										<span className="block text-xs text-[#6B7280]">
											{formatWhen(item.publishedAt)}
										</span>
										<span className="block truncate text-xs text-[#9CA3AF]">
											{item.publishedBy ?? "Initial content"}
										</span>
									</button>
								</li>
							))}
						</ul>
					</div>

					<div className="flex min-h-0 flex-col rounded-lg border border-[#E0ECFF]">
						<div className="flex items-center justify-between gap-3 border-b border-[#E0ECFF] px-4 py-2.5">
							<p className="text-sm text-primary">
								{version.data
									? `Version ${version.data.versionNumber}`
									: "Version"}
							</p>
							<Button
								size="sm"
								variant="outline"
								disabled={!version.data || restoring}
								onClick={() =>
									version.data &&
									onRestore(version.data.id, version.data.versionNumber)
								}
							>
								{restoring ? (
									<Loader2 className="h-4 w-4 animate-spin" />
								) : (
									<RotateCcw className="h-4 w-4" />
								)}
								Restore to draft
							</Button>
						</div>
						<div className="min-h-0 flex-1 overflow-y-auto p-4">
							{version.isLoading && (
								<p className="text-sm text-[#6B7280]">Loading…</p>
							)}
							{version.data && (
								<EditorProvider
									root={version.data.content}
									update={noop}
									issues={NO_ISSUES}
									ctx={ctx}
									readOnly
									reveal={null}
								>
									<div className="space-y-6">
										{spec.sections.map((section) => (
											<section key={section.title}>
												<h3 className="mb-3 text-sm uppercase tracking-[0.14em] text-[#8CA2D6]">
													{section.title}
												</h3>
												<FieldList fields={section.fields} path={[]} />
											</section>
										))}
									</div>
								</EditorProvider>
							)}
						</div>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}
