import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	Building2,
	ChevronRight,
	ExternalLink,
	Handshake,
	House,
	IdCard,
	Info,
	LayoutGrid,
	LayoutTemplate,
	Loader2,
	type LucideIcon,
	Package,
	ScrollText,
	Send,
	Share2,
	ShieldCheck,
	Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { LocalTimeClock } from "@/components/landing/LocalTimeClock";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import {
	CmsApiError,
	type CmsDocument,
	publishCmsDocuments,
} from "@/lib/cms/api";
import { cmsDocumentsQueryOptions, cmsKeys } from "@/lib/cms/queries";
import { CMS_DOCUMENT_LABELS, type CmsDocumentKey } from "@/lib/cms/schema";
import { type CmsIssue, findCountMismatches } from "@/lib/cms/validate";
import { toast } from "@/lib/toast";
import {
	describeIssue,
	formatWhen,
	IssuePanel,
	StatusBadge,
	WarningPanel,
} from "./-editor/shared";
import { DOCUMENT_GROUPS } from "./-editor/spec";
import { checkDocument, usableContent } from "./-editor/state";

const DOCUMENT_ICONS: Record<CmsDocumentKey, LucideIcon> = {
	site: LayoutTemplate,
	products: Package,
	partners: Handshake,
	team: Users,
	home: House,
	about: Building2,
	socials: Share2,
	productsPage: LayoutGrid,
	teamProfile: IdCard,
	privacy: ShieldCheck,
	terms: ScrollText,
};

export const Route = createFileRoute("/_admin/site-content/")({
	loader: ({ context }) =>
		context.queryClient.prefetchQuery(cmsDocumentsQueryOptions()),
	component: SiteContentPage,
});

function SiteContentPage() {
	const queryClient = useQueryClient();
	const {
		data: documents,
		isLoading,
		isError,
	} = useQuery(cmsDocumentsQueryOptions());
	const [publishing, setPublishing] = useState(false);
	const [publishIssues, setPublishIssues] = useState<CmsIssue[] | null>(null);

	const review = useMemo(() => {
		if (!documents) return null;
		const issues = new Map<CmsDocumentKey, CmsIssue[]>();
		for (const doc of documents) {
			issues.set(
				doc.documentKey,
				checkDocument(doc.documentKey, doc.draft, documents).issues,
			);
		}
		const content = usableContent(documents);
		return { issues, content, warnings: findCountMismatches(content) };
	}, [documents]);

	const changed = documents?.filter((d) => d.hasUnpublishedChanges) ?? [];
	const blocked = changed.filter(
		(d) => (review?.issues.get(d.documentKey)?.length ?? 0) > 0,
	);
	const describe = (issue: Pick<CmsIssue, "document" | "path">) =>
		documents && review
			? describeIssue(issue, documents, review.content)
			: issue.path.join(".");

	async function publishAll() {
		if (changed.length === 0) return;
		const names = changed.map((d) => CMS_DOCUMENT_LABELS[d.documentKey]);
		if (!window.confirm(`Publish ${names.join(", ")}?`)) return;
		setPublishing(true);
		try {
			await publishCmsDocuments(
				changed.map((d) => ({ key: d.documentKey, revision: d.draftRevision })),
			);
			toast.success(
				"Published",
				`${changed.length} ${changed.length === 1 ? "page is" : "pages are"} live.`,
			);
		} catch (error) {
			if (error instanceof CmsApiError && error.status === 422) {
				setPublishIssues(error.issues);
			} else if (error instanceof CmsApiError && error.status === 409) {
				toast.error(
					"Changed elsewhere",
					"Someone saved a draft just now. Review the list and publish again.",
				);
			} else {
				toast.error(
					"Could not publish",
					error instanceof Error ? error.message : "Try again.",
				);
			}
		} finally {
			setPublishing(false);
			await queryClient.invalidateQueries({ queryKey: cmsKeys.all });
		}
	}

	const allIssues = [...(review?.issues.values() ?? [])].flat();

	return (
		<div className="space-y-6">
			<div className="relative overflow-hidden rounded-3xl border border-[#D7E5FF] bg-[linear-gradient(135deg,#F8FBFF_0%,#EEF5FF_54%,#FFFFFF_100%)] px-6 py-6 shadow-[0_26px_60px_-36px_rgba(58,82,166,0.45)] sm:px-8 sm:py-7">
				<div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/60 blur-2xl" />
				<div className="absolute bottom-0 right-0 h-20 w-32 rounded-tl-[80px] bg-[#EAF2FF]" />
				<div className="relative flex flex-col gap-5">
					<div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
						<div>
							<div className="flex items-center gap-2">
								<h1 className="text-3xl tracking-tight text-primary sm:text-[2.2rem]">
									Website
								</h1>
								<TooltipProvider>
									<Tooltip>
										<TooltipTrigger asChild>
											<button
												type="button"
												aria-label="About this page"
												className="rounded-full p-1 text-[#8CA2D6] transition-colors hover:text-primary"
											>
												<Info className="h-5 w-5" />
											</button>
										</TooltipTrigger>
										<TooltipContent side="right" className="max-w-xs">
											Edit the public pages of iskolar.io. Changes stay in
											drafts until you publish them; preview shows drafts in
											this browser only.
										</TooltipContent>
									</Tooltip>
								</TooltipProvider>
							</div>
						</div>
						<LocalTimeClock compact />
					</div>
					<div className="flex flex-wrap gap-2">
						<Button variant="outline" asChild>
							<a href="/cms-preview?to=/" target="_blank" rel="noreferrer">
								<ExternalLink className="h-4 w-4" /> Preview drafts
							</a>
						</Button>
						<Button
							disabled={
								publishing || changed.length === 0 || blocked.length > 0
							}
							onClick={() => void publishAll()}
							title={
								blocked.length > 0
									? "Some drafts have problems to fix first."
									: undefined
							}
						>
							{publishing ? (
								<Loader2 className="h-4 w-4 animate-spin" />
							) : (
								<Send className="h-4 w-4" />
							)}
							Publish all changes
							{changed.length > 0 ? ` (${changed.length})` : ""}
						</Button>
					</div>
				</div>
			</div>

			{isError && (
				<div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
					Could not load the website content. Check your connection and reload.
				</div>
			)}

			{review && (
				<>
					<IssuePanel
						issues={allIssues}
						describe={describe}
						title={`${allIssues.length} ${allIssues.length === 1 ? "problem" : "problems"} in drafts`}
					/>
					<WarningPanel warnings={review.warnings} describe={describe} />
				</>
			)}

			{DOCUMENT_GROUPS.map((group) => (
				<section key={group.title}>
					<h2 className="mb-3 text-[11px] uppercase tracking-[0.18em] text-[#8CA2D6]">
						{group.title}
					</h2>
					<div className="grid gap-3 md:grid-cols-2">
						{group.keys.map((key) => {
							const doc = documents?.find((d) => d.documentKey === key);
							if (isLoading || !doc) {
								return (
									<Skeleton
										key={key}
										className="h-28 rounded-2xl bg-muted-foreground/20"
									/>
								);
							}
							return (
								<DocumentCard
									key={key}
									doc={doc}
									problems={review?.issues.get(key)?.length ?? 0}
								/>
							);
						})}
					</div>
				</section>
			))}

			<Dialog
				open={publishIssues !== null}
				onOpenChange={() => setPublishIssues(null)}
			>
				<DialogContent className="sm:max-w-xl">
					<DialogHeader>
						<DialogTitle className="font-normal">Not published</DialogTitle>
						<DialogDescription className="text-foreground">
							Nothing went live. Fix the following, then publish again.
						</DialogDescription>
					</DialogHeader>
					<IssuePanel
						title="Problems found"
						issues={publishIssues ?? []}
						describe={describe}
					/>
				</DialogContent>
			</Dialog>
		</div>
	);
}

function DocumentCard({
	doc,
	problems,
}: {
	doc: CmsDocument;
	problems: number;
}) {
	const key = doc.documentKey;
	const Icon = DOCUMENT_ICONS[key];
	return (
		<Link
			to="/site-content/$key"
			params={{ key }}
			className="group flex items-center gap-3 rounded-2xl border border-[#D8E6FF] bg-white/95 p-4 shadow-[0_18px_45px_-32px_rgba(58,82,166,0.4)] transition-colors hover:border-[#B9CEF5]"
		>
			<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D9E7FF] bg-[#F3F8FF]">
				<Icon className="h-5 w-5 text-[#3A52A6]" />
			</div>
			<div className="min-w-0 flex-1 space-y-1.5">
				<p className="text-base text-primary">{CMS_DOCUMENT_LABELS[key]}</p>
				<div className="flex flex-wrap items-center gap-2">
					<StatusBadge
						status={doc.hasUnpublishedChanges ? "draft" : "published"}
					/>
					{problems > 0 && (
						<span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs text-red-600">
							{problems} to fix
						</span>
					)}
					<span className="text-xs text-[#9CA3AF]">
						{doc.hasUnpublishedChanges
							? `Draft saved ${formatWhen(doc.draftUpdatedAt)}`
							: `Live since ${formatWhen(doc.publishedAt)}`}
					</span>
				</div>
			</div>
			<ChevronRight className="h-4 w-4 shrink-0 text-[#9CA3AF] transition-transform group-hover:translate-x-0.5" />
		</Link>
	);
}
