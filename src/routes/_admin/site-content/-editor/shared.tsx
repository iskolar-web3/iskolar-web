import { Link } from "@tanstack/react-router";
import {
	AlertTriangle,
	CircleAlert,
	CircleCheck,
	FileClock,
	type LucideIcon,
	PencilLine,
} from "lucide-react";
import type { CmsDocument } from "@/lib/cms/api";
import {
	CMS_DOCUMENT_LABELS,
	type CmsContent,
	type CmsDocumentKey,
} from "@/lib/cms/schema";
import type { CmsIssue, CmsPath, CmsWarning } from "@/lib/cms/validate";
import { cn } from "@/lib/utils";
import { DOCUMENT_SPECS } from "./spec";
import { describePath } from "./state";

export function formatWhen(iso: string): string {
	return new Date(iso).toLocaleString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});
}

export type DocumentStatus = "unsaved" | "draft" | "published";

const STATUS_STYLES: Record<
	DocumentStatus,
	{ label: string; className: string; icon: LucideIcon }
> = {
	unsaved: {
		label: "Unsaved changes",
		className: "text-amber-700 border border-amber-200",
		icon: PencilLine,
	},
	draft: {
		label: "Draft not published",
		className: "text-blue-700 border border-blue-200",
		icon: FileClock,
	},
	published: {
		label: "Published",
		className: "text-emerald-700 border border-emerald-200",
		icon: CircleCheck,
	},
};

export function StatusBadge({ status }: { status: DocumentStatus }) {
	const style = STATUS_STYLES[status];
	const Icon = style.icon;
	return (
		<span
			className={cn(
				"inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-2.5 py-0.5 text-xs",
				style.className,
			)}
		>
			<Icon className="h-3.5 w-3.5" />
			{style.label}
		</span>
	);
}

/** Where an issue sits, in words, e.g. "Home page › FAQs › Questions › Who can apply? › Answer". */
export function describeIssue(
	issue: Pick<CmsIssue, "document" | "path">,
	documents: CmsDocument[],
	content: CmsContent,
	drafts: Partial<Record<CmsDocumentKey, unknown>> = {},
): string {
	const root =
		issue.document in drafts
			? drafts[issue.document]
			: documents.find((d) => d.documentKey === issue.document)?.draft;
	return describePath(DOCUMENT_SPECS[issue.document], root, issue.path, {
		content,
	});
}

type Located = {
	document: CmsDocumentKey;
	path: CmsPath;
	message: string;
	where: string;
};

/**
 * Issues or warnings as a list. Items in `current` call `onReveal`; items in
 * other documents link to that document's editor.
 */
export function IssueList({
	items,
	current,
	onReveal,
	tone,
}: {
	items: Located[];
	current?: CmsDocumentKey;
	onReveal?: (path: CmsPath) => void;
	tone: "error" | "warning";
}) {
	const linkClass = cn(
		"text-left underline-offset-2 hover:underline",
		tone === "error" ? "text-red-700" : "text-amber-800",
	);
	return (
		<ul className="space-y-1.5">
			{items.map((item) => (
				<li
					key={`${item.document}:${item.path.join(".")}:${item.message}`}
					className="text-sm"
				>
					{item.document === current && onReveal ? (
						<button
							type="button"
							onClick={() => onReveal(item.path)}
							className={linkClass}
						>
							{item.where}
						</button>
					) : (
						<Link
							to="/site-content/$key"
							params={{ key: item.document }}
							className={linkClass}
						>
							{CMS_DOCUMENT_LABELS[item.document]} › {item.where}
						</Link>
					)}
					<span className="text-[#4B5563]">: {item.message}</span>
				</li>
			))}
		</ul>
	);
}

export function IssuePanel({
	issues,
	current,
	onReveal,
	describe,
	title,
}: {
	issues: CmsIssue[];
	current?: CmsDocumentKey;
	onReveal?: (path: CmsPath) => void;
	describe: (issue: CmsIssue) => string;
	title?: string;
}) {
	if (issues.length === 0) return null;
	return (
		<div className="rounded-2xl border border-red-200 bg-red-50/60 p-4">
			<p className="mb-2 flex items-center gap-2 text-sm text-red-700">
				<CircleAlert className="h-4 w-4" />
				{title ??
					`${issues.length} ${issues.length === 1 ? "thing" : "things"} to fix before publishing`}
			</p>
			<IssueList
				tone="error"
				current={current}
				onReveal={onReveal}
				items={issues.map((issue) => ({ ...issue, where: describe(issue) }))}
			/>
		</div>
	);
}

export function WarningPanel({
	warnings,
	current,
	onReveal,
	describe,
}: {
	warnings: CmsWarning[];
	current?: CmsDocumentKey;
	onReveal?: (path: CmsPath) => void;
	describe: (warning: CmsWarning) => string;
}) {
	if (warnings.length === 0) return null;
	return (
		<div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
			<p className="mb-1 flex items-center gap-2 text-sm text-amber-800">
				<AlertTriangle className="h-4 w-4" />
				Text that may no longer match the site
			</p>
			<p className="mb-2 text-xs text-amber-700">
				Counts in the copy are not updated automatically. Check these before
				publishing; they do not block it.
			</p>
			<IssueList
				tone="warning"
				current={current}
				onReveal={onReveal}
				items={warnings.map((warning) => ({
					...warning,
					where: describe(warning),
				}))}
			/>
		</div>
	);
}
