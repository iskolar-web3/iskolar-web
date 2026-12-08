import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
	createFileRoute,
	Link,
	redirect,
	useBlocker,
} from "@tanstack/react-router";
import {
	ArrowLeft,
	ExternalLink,
	History,
	Loader2,
	RotateCcw,
	Save,
	Send,
	Undo2,
} from "lucide-react";
import {
	useCallback,
	useDeferredValue,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	CmsApiError,
	type CmsDocument,
	discardCmsDraft,
	publishCmsDocuments,
	restoreCmsVersion,
	saveCmsDraft,
} from "@/lib/cms/api";
import { cmsDocumentsQueryOptions, cmsKeys } from "@/lib/cms/queries";
import {
	CMS_DOCUMENT_KEYS,
	CMS_DOCUMENT_LABELS,
	type CmsDocumentKey,
} from "@/lib/cms/schema";
import type { CmsIssue, CmsPath } from "@/lib/cms/validate";
import { toast } from "@/lib/toast";
import { EditorProvider, FieldList } from "./-editor/fields";
import {
	type DocumentStatus,
	describeIssue,
	formatWhen,
	IssuePanel,
	StatusBadge,
	WarningPanel,
} from "./-editor/shared";
import { DOCUMENT_SPECS } from "./-editor/spec";
import { checkDocument, fieldId, setIn, toIssueMap } from "./-editor/state";
import { VersionHistory } from "./-editor/VersionHistory";

const isDocumentKey = (value: string): value is CmsDocumentKey =>
	(CMS_DOCUMENT_KEYS as readonly string[]).includes(value);

export const Route = createFileRoute("/_admin/site-content/$key")({
	beforeLoad: ({ params }) => {
		if (!isDocumentKey(params.key)) throw redirect({ to: "/site-content" });
	},
	loader: ({ context }) =>
		context.queryClient.prefetchQuery(cmsDocumentsQueryOptions()),
	component: DocumentEditorPage,
});

function DocumentEditorPage() {
	const { key } = Route.useParams();
	const documents = useQuery(cmsDocumentsQueryOptions());
	const documentKey = key as CmsDocumentKey;
	const doc = documents.data?.find((d) => d.documentKey === documentKey);

	if (documents.isLoading) {
		return (
			<div className="flex items-center gap-2 text-sm text-[#6B7280]">
				<Loader2 className="h-4 w-4 animate-spin" /> Loading content…
			</div>
		);
	}
	if (!doc || !documents.data) {
		return (
			<div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
				Could not load this page's content. Check your connection and reload.
			</div>
		);
	}
	// Keyed so moving to another document starts from that document's draft.
	return (
		<DocumentEditor
			key={documentKey}
			documentKey={documentKey}
			doc={doc}
			documents={documents.data}
		/>
	);
}

function DocumentEditor({
	documentKey,
	doc,
	documents,
}: {
	documentKey: CmsDocumentKey;
	doc: CmsDocument;
	documents: CmsDocument[];
}) {
	const queryClient = useQueryClient();
	const spec = DOCUMENT_SPECS[documentKey];
	const label = CMS_DOCUMENT_LABELS[documentKey];

	const [draft, setDraft] = useState<unknown>(doc.draft);
	const [saved, setSaved] = useState<unknown>(doc.draft);
	const [revision, setRevision] = useState(doc.draftRevision);
	const [busy, setBusy] = useState<
		null | "save" | "publish" | "discard" | "restore"
	>(null);
	const [reveal, setReveal] = useState<CmsPath | null>(null);
	const [conflict, setConflict] = useState<CmsDocument | null>(null);
	const [publishIssues, setPublishIssues] = useState<CmsIssue[] | null>(null);
	const [historyOpen, setHistoryOpen] = useState(false);
	const dirty = draft !== saved;

	const draftRef = useRef(draft);
	draftRef.current = draft;

	/** Puts a document the server sent back into the editor and the shared cache. */
	const adopt = useCallback(
		(next: CmsDocument, replaceDraft: boolean) => {
			setRevision(next.draftRevision);
			if (replaceDraft) {
				setDraft(next.draft);
				setSaved(next.draft);
			}
			queryClient.setQueryData(cmsDocumentsQueryOptions().queryKey, (list) =>
				list?.map((d) => (d.documentKey === next.documentKey ? next : d)),
			);
			void queryClient.invalidateQueries({ queryKey: cmsKeys.content(true) });
		},
		[queryClient],
	);

	// Someone saved this document elsewhere and nothing is pending here: follow.
	useEffect(() => {
		if (doc.draftRevision > revision && !dirty && busy === null) {
			setDraft(doc.draft);
			setSaved(doc.draft);
			setRevision(doc.draftRevision);
		}
	}, [doc, revision, dirty, busy]);

	// Checks run on a deferred copy so typing stays smooth in long documents.
	const deferredDraft = useDeferredValue(draft);
	const check = useMemo(
		() => checkDocument(documentKey, deferredDraft, documents),
		[documentKey, deferredDraft, documents],
	);
	const issueMap = useMemo(() => toIssueMap(check.issues), [check.issues]);
	// Pickers read this document as typed, even before it passes validation.
	const ctx = useMemo(
		() => ({
			content:
				deferredDraft && typeof deferredDraft === "object"
					? { ...check.content, [documentKey]: deferredDraft }
					: check.content,
		}),
		[check.content, documentKey, deferredDraft],
	);
	const drafts = useMemo(
		() => ({ [documentKey]: deferredDraft }),
		[documentKey, deferredDraft],
	);
	const describe = useCallback(
		(issue: Pick<CmsIssue, "document" | "path">) =>
			describeIssue(issue, documents, check.content, drafts),
		[documents, check.content, drafts],
	);

	const update = useCallback(
		(path: CmsPath, value: unknown) =>
			setDraft((current: unknown) => setIn(current, path, value)),
		[],
	);

	// Scroll to a field picked from the issue list, once its list item is open.
	useEffect(() => {
		if (!reveal) return;
		const frame = requestAnimationFrame(() => {
			for (let length = reveal.length; length > 0; length--) {
				const element = document.getElementById(
					fieldId(reveal.slice(0, length)),
				);
				if (element) {
					element.scrollIntoView({ behavior: "smooth", block: "center" });
					element.focus({ preventScroll: true });
					break;
				}
			}
		});
		return () => cancelAnimationFrame(frame);
	}, [reveal]);

	useBlocker({
		shouldBlockFn: () =>
			dirty &&
			!window.confirm("You have unsaved changes. Leave without saving?"),
		enableBeforeUnload: () => dirty,
	});

	// -------------------------------------------------------------------------
	// Actions
	// -------------------------------------------------------------------------

	async function save(baseRevision = revision): Promise<number | null> {
		const sending = draftRef.current;
		setBusy("save");
		try {
			const next = await saveCmsDraft(documentKey, sending, baseRevision);
			setSaved(sending);
			adopt(next, false);
			return next.draftRevision;
		} catch (error) {
			if (
				error instanceof CmsApiError &&
				error.status === 409 &&
				error.document
			) {
				setConflict(error.document);
			} else {
				toast.error(
					"Could not save",
					error instanceof Error ? error.message : "Try again.",
				);
			}
			return null;
		} finally {
			setBusy(null);
		}
	}

	async function publish() {
		let base = revision;
		if (dirty) {
			const next = await save();
			if (next === null) return;
			base = next;
		}
		const sent = draftRef.current;
		setBusy("publish");
		try {
			const result = await publishCmsDocuments([
				{ key: documentKey, revision: base },
			]);
			const mine = result.documents.find((d) => d.documentKey === documentKey);
			// Publishing stores the cleaned (trimmed) copy as both draft and live.
			if (mine) adopt(mine, draftRef.current === sent);
			await queryClient.invalidateQueries({ queryKey: cmsKeys.all });
			toast.success("Published", `${label} is live.`);
		} catch (error) {
			if (error instanceof CmsApiError && error.status === 422) {
				setPublishIssues(error.issues);
			} else if (error instanceof CmsApiError && error.status === 409) {
				toast.error(
					"Changed elsewhere",
					"Another admin changed this content. Review it and publish again.",
				);
				await queryClient.invalidateQueries({ queryKey: cmsKeys.documents() });
			} else {
				toast.error(
					"Could not publish",
					error instanceof Error ? error.message : "Try again.",
				);
			}
		} finally {
			setBusy(null);
		}
	}

	async function discard() {
		const message = doc.hasUnpublishedChanges
			? "Discard every change since the last publish? The draft goes back to the live version."
			: "Discard your unsaved changes?";
		if (!window.confirm(message)) return;
		if (!doc.hasUnpublishedChanges) {
			setDraft(saved);
			return;
		}
		setBusy("discard");
		try {
			adopt(await discardCmsDraft(documentKey, revision), true);
			toast.success("Draft discarded", `${label} matches the live site again.`);
		} catch (error) {
			if (
				error instanceof CmsApiError &&
				error.status === 409 &&
				error.document
			) {
				setConflict(error.document);
			} else {
				toast.error("Could not discard", "Try again.");
			}
		} finally {
			setBusy(null);
		}
	}

	async function restore(versionId: string, versionNumber: number) {
		if (
			dirty &&
			!window.confirm(
				"Restoring replaces your unsaved changes in the editor. Continue?",
			)
		) {
			return;
		}
		setBusy("restore");
		try {
			adopt(await restoreCmsVersion(documentKey, versionId, revision), true);
			setHistoryOpen(false);
			toast.success(
				"Version restored",
				`Version ${versionNumber} is now the draft. Publish to make it live.`,
			);
		} catch (error) {
			if (
				error instanceof CmsApiError &&
				error.status === 409 &&
				error.document
			) {
				setConflict(error.document);
			} else {
				toast.error("Could not restore", "Try again.");
			}
		} finally {
			setBusy(null);
		}
	}

	async function preview() {
		// Opened before any await, so pop-up blockers treat it as a click.
		const tab = window.open("", "_blank");
		if (dirty && (await save()) === null) {
			tab?.close();
			return;
		}
		const url = `/cms-preview?to=${encodeURIComponent(spec.previewPath(ctx.content))}`;
		if (tab) tab.location.href = url;
		else window.location.href = url;
	}

	// Ctrl/Cmd + S saves the draft.
	const saveRef = useRef(save);
	saveRef.current = save;
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
				event.preventDefault();
				void saveRef.current();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, []);

	const status: DocumentStatus = dirty
		? "unsaved"
		: doc.hasUnpublishedChanges
			? "draft"
			: "published";
	const canPublish =
		busy === null && check.issues.length === 0 && status !== "published";

	return (
		<div className="mx-auto max-w-4xl space-y-5 pb-24">
			{/* Toolbar */}
			<div className="sticky top-14 z-10 -mx-4 border-b border-[#E0ECFF] bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0">
				<div className="flex flex-wrap items-center gap-3">
					<Link
						to="/site-content"
						className="flex items-center gap-1 text-sm text-[#6B7280] hover:text-primary"
					>
						<ArrowLeft className="h-4 w-4" /> Website
					</Link>
					<h1 className="text-xl text-primary">{label}</h1>
					<StatusBadge status={status} />
					<div className="ml-auto flex flex-wrap items-center gap-2">
						<Button
							variant="ghost"
							size="sm"
							onClick={() => setHistoryOpen(true)}
						>
							<History className="h-4 w-4" /> History
						</Button>
						<Button variant="ghost" size="sm" onClick={() => void preview()}>
							<ExternalLink className="h-4 w-4" /> Preview
						</Button>
						{(dirty || doc.hasUnpublishedChanges) && (
							<Button
								variant="ghost"
								size="sm"
								disabled={busy !== null}
								onClick={() => void discard()}
							>
								{doc.hasUnpublishedChanges ? (
									<RotateCcw className="h-4 w-4" />
								) : (
									<Undo2 className="h-4 w-4" />
								)}
								{doc.hasUnpublishedChanges ? "Discard draft" : "Undo changes"}
							</Button>
						)}
						<Button
							variant="outline"
							size="sm"
							disabled={!dirty || busy !== null}
							onClick={() => void save()}
						>
							{busy === "save" ? (
								<Loader2 className="h-4 w-4 animate-spin" />
							) : (
								<Save className="h-4 w-4" />
							)}
							Save draft
						</Button>
						<Button
							size="sm"
							disabled={!canPublish}
							onClick={() => void publish()}
							title={
								check.issues.length > 0
									? "Fix the problems listed below first."
									: undefined
							}
						>
							{busy === "publish" ? (
								<Loader2 className="h-4 w-4 animate-spin" />
							) : (
								<Send className="h-4 w-4" />
							)}
							Publish
						</Button>
					</div>
				</div>
				<p className="mt-1 text-xs text-[#9CA3AF]">
					Live since {formatWhen(doc.publishedAt)}
					{doc.publishedBy ? ` by ${doc.publishedBy}` : ""}
					{doc.hasUnpublishedChanges &&
						` · Draft saved ${formatWhen(doc.draftUpdatedAt)}${
							doc.draftUpdatedBy ? ` by ${doc.draftUpdatedBy}` : ""
						}`}
				</p>
			</div>

			<p className="text-sm text-[#6B7280]">{spec.description}</p>

			<IssuePanel
				issues={check.issues}
				current={documentKey}
				onReveal={(path) => setReveal([...path])}
				describe={describe}
			/>
			<WarningPanel
				warnings={check.warnings}
				current={documentKey}
				onReveal={(path) => setReveal([...path])}
				describe={describe}
			/>

			<EditorProvider
				root={draft}
				update={update}
				issues={issueMap}
				ctx={ctx}
				readOnly={false}
				reveal={reveal}
			>
				{spec.sections.map((section) => (
					<section
						key={section.title}
						className="rounded-2xl border border-[#D8E6FF] bg-white/95 p-5 shadow-[0_18px_45px_-32px_rgba(58,82,166,0.4)] sm:p-6"
					>
						<h2 className="text-base text-primary">{section.title}</h2>
						{section.help && (
							<p className="mt-0.5 text-sm text-[#6B7280]">{section.help}</p>
						)}
						<div className="mt-5">
							<FieldList fields={section.fields} path={[]} />
						</div>
					</section>
				))}
			</EditorProvider>

			<VersionHistory
				documentKey={documentKey}
				documents={documents}
				open={historyOpen}
				onOpenChange={setHistoryOpen}
				onRestore={(id, number) => void restore(id, number)}
				restoring={busy === "restore"}
			/>

			{/* Saved elsewhere while editing */}
			<Dialog open={conflict !== null} onOpenChange={() => setConflict(null)}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle className="font-normal">
							This content changed while you were editing
						</DialogTitle>
						<DialogDescription className="text-foreground">
							{conflict?.draftUpdatedBy ?? "Another admin"} saved {label} at{" "}
							{conflict ? formatWhen(conflict.draftUpdatedAt) : ""}. Keep your
							version to save it over theirs, or load theirs and lose your
							changes.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button
							variant="outline"
							onClick={() => {
								if (conflict) adopt(conflict, true);
								setConflict(null);
							}}
						>
							Load their version
						</Button>
						<Button
							onClick={() => {
								const base = conflict?.draftRevision;
								setConflict(null);
								if (base !== undefined) {
									setRevision(base);
									void save(base);
								}
							}}
						>
							Keep mine
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* Rejected by the server, possibly because of another document */}
			<Dialog
				open={publishIssues !== null}
				onOpenChange={() => setPublishIssues(null)}
			>
				<DialogContent className="sm:max-w-xl">
					<DialogHeader>
						<DialogTitle className="font-normal">Not published</DialogTitle>
						<DialogDescription className="text-foreground">
							The site would break with these changes. Fix the following, then
							publish again.
						</DialogDescription>
					</DialogHeader>
					<IssuePanel
						title="Problems found"
						issues={publishIssues ?? []}
						current={documentKey}
						onReveal={(path) => {
							setPublishIssues(null);
							setReveal([...path]);
						}}
						describe={describe}
					/>
				</DialogContent>
			</Dialog>
		</div>
	);
}
