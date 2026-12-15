import { Reorder, useDragControls } from "framer-motion";
import {
	ArrowDown,
	ArrowUp,
	Bold,
	ChevronRight,
	Eye,
	EyeOff,
	GripVertical,
	ImageUp,
	Link2,
	List,
	Loader2,
	Plus,
	Trash2,
} from "lucide-react";
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useRef,
	useState,
} from "react";
import { RichText } from "@/components/RichText";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { uploadFile } from "@/lib/api";
import { isValidImageSrc } from "@/lib/cms/schema";
import type { CmsPath } from "@/lib/cms/validate";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { EditorContext, FieldSpec, Item, ListSpec, Option } from "./spec";
import { newId } from "./spec";
import {
	countIssuesUnder,
	fieldId,
	getIn,
	type IssueMap,
	pathKey,
	setIn,
} from "./state";

type EditorState = {
	root: unknown;
	update: (path: CmsPath, value: unknown) => void;
	issues: IssueMap;
	ctx: EditorContext;
	readOnly: boolean;
	/** A field the editor was asked to show, e.g. from the issue list. */
	reveal: CmsPath | null;
};

const EditorStateContext = createContext<EditorState | null>(null);

function useEditor(): EditorState {
	const state = useContext(EditorStateContext);
	if (!state) throw new Error("Field rendered outside <EditorProvider>");
	return state;
}

export function EditorProvider({
	children,
	...state
}: EditorState & { children: ReactNode }) {
	return (
		<EditorStateContext.Provider value={state}>
			{children}
		</EditorStateContext.Provider>
	);
}

const startsWith = (path: CmsPath, prefix: CmsPath) =>
	prefix.every((segment, index) => String(path[index]) === String(segment));

// ---------------------------------------------------------------------------
// Layout pieces
// ---------------------------------------------------------------------------

function Errors({ path }: { path: CmsPath }) {
	const { issues } = useEditor();
	const messages = issues.get(pathKey(path));
	if (!messages?.length) return null;
	return (
		<ul className="mt-1 space-y-0.5">
			{messages.map((message) => (
				<li key={message} className="text-xs text-red-600">
					{message}
				</li>
			))}
		</ul>
	);
}

function Help({ children }: { children?: ReactNode }) {
	if (!children) return null;
	return <p className="mt-1 text-xs text-[#6B7280]">{children}</p>;
}

function Shell({
	label,
	help,
	path,
	htmlFor,
	optional,
	counter,
	children,
}: {
	label: string;
	help?: string;
	path: CmsPath;
	htmlFor?: string;
	optional?: boolean;
	counter?: ReactNode;
	children: ReactNode;
}) {
	return (
		<div>
			<div className="mb-1.5 flex items-baseline justify-between gap-3">
				<label htmlFor={htmlFor} className="text-sm text-primary">
					{label}
					{optional && (
						<span className="ml-1.5 text-xs text-[#9CA3AF]">Optional</span>
					)}
				</label>
				{counter}
			</div>
			{children}
			<Help>{help}</Help>
			<Errors path={path} />
		</div>
	);
}

const hasError = (issues: IssueMap, path: CmsPath) =>
	(issues.get(pathKey(path))?.length ?? 0) > 0;

// ---------------------------------------------------------------------------
// Fields
// ---------------------------------------------------------------------------

export function FieldList({
	fields,
	path,
}: {
	fields: FieldSpec[];
	path: CmsPath;
}) {
	const { root } = useEditor();
	const parent = (getIn(root, path) ?? {}) as Item;
	return (
		<div className="space-y-5">
			{fields
				.filter((field) => !field.showIf || field.showIf(parent))
				.map((field) => (
					<Field key={field.key} spec={field} path={[...path, field.key]} />
				))}
		</div>
	);
}

function Field({ spec, path }: { spec: FieldSpec; path: CmsPath }) {
	switch (spec.kind) {
		case "text":
		case "href":
		case "url":
		case "email":
		case "date":
			return <TextField spec={spec} path={path} />;
		case "textarea":
			return <TextareaField spec={spec} path={path} />;
		case "richtext":
			return <RichTextField spec={spec} path={path} />;
		case "number":
			return <NumberField spec={spec} path={path} />;
		case "boolean":
			return <BooleanField spec={spec} path={path} />;
		case "select":
			return <SelectField spec={spec} path={path} />;
		case "image":
			return <ImageField spec={spec} path={path} />;
		case "toggleLink":
			return <ToggleLinkField spec={spec} path={path} />;
		case "group":
			return <GroupField spec={spec} path={path} />;
		case "list":
			return <ListField spec={spec} path={path} />;
	}
}

const PLACEHOLDERS: Partial<Record<FieldSpec["kind"], string>> = {
	href: "https://…, /page, #section or mailto:…",
	url: "https://…",
	email: "name@example.com",
};

function TextField({
	spec,
	path,
}: {
	spec: Extract<
		FieldSpec,
		{ kind: "text" | "href" | "url" | "email" | "date" }
	>;
	path: CmsPath;
}) {
	const { root, update, issues, readOnly } = useEditor();
	const value = getIn(root, path);
	const text = typeof value === "string" ? value : "";
	const id = fieldId(path);
	const maxLength = spec.kind === "text" ? spec.maxLength : undefined;
	return (
		<Shell
			label={spec.label}
			help={spec.help}
			path={path}
			htmlFor={id}
			optional={"optional" in spec && spec.optional}
			counter={maxLength ? <Counter value={text} max={maxLength} /> : undefined}
		>
			<Input
				id={id}
				type={
					spec.kind === "date"
						? "date"
						: spec.kind === "email"
							? "email"
							: "text"
				}
				inputMode={
					spec.kind === "url" || spec.kind === "href" ? "url" : undefined
				}
				value={text}
				placeholder={
					(spec.kind === "text" && spec.placeholder) || PLACEHOLDERS[spec.kind]
				}
				disabled={readOnly}
				aria-invalid={hasError(issues, path)}
				onChange={(event) => update(path, event.target.value)}
				className="bg-white"
			/>
		</Shell>
	);
}

function Counter({ value, max }: { value: string; max: number }) {
	return (
		<span
			className={cn(
				"text-xs tabular-nums",
				value.length > max ? "text-red-600" : "text-[#9CA3AF]",
			)}
		>
			{value.length}/{max}
		</span>
	);
}

function TextareaField({
	spec,
	path,
}: {
	spec: Extract<FieldSpec, { kind: "textarea" }>;
	path: CmsPath;
}) {
	const { root, update, issues, readOnly } = useEditor();
	const value = getIn(root, path);
	const text = typeof value === "string" ? value : "";
	const id = fieldId(path);
	return (
		<Shell
			label={spec.label}
			help={spec.help}
			path={path}
			htmlFor={id}
			optional={spec.optional}
			counter={
				spec.maxLength ? (
					<Counter value={text} max={spec.maxLength} />
				) : undefined
			}
		>
			<Textarea
				id={id}
				rows={spec.rows ?? 3}
				value={text}
				disabled={readOnly}
				aria-invalid={hasError(issues, path)}
				onChange={(event) => update(path, event.target.value)}
				className="bg-white"
			/>
		</Shell>
	);
}

function RichTextField({
	spec,
	path,
}: {
	spec: Extract<FieldSpec, { kind: "richtext" }>;
	path: CmsPath;
}) {
	const { root, update, issues, readOnly } = useEditor();
	const value = getIn(root, path);
	const text = typeof value === "string" ? value : "";
	const id = fieldId(path);
	const ref = useRef<HTMLTextAreaElement>(null);
	const [preview, setPreview] = useState(false);

	/** Replace the selection with `make(selected)` and select the result's middle. */
	function edit(
		make: (selected: string) => { text: string; select?: [number, number] },
	) {
		const area = ref.current;
		if (!area) return;
		const start = area.selectionStart;
		const end = area.selectionEnd;
		const result = make(text.slice(start, end));
		update(path, text.slice(0, start) + result.text + text.slice(end));
		requestAnimationFrame(() => {
			area.focus();
			const [from, to] = result.select ?? [
				result.text.length,
				result.text.length,
			];
			area.setSelectionRange(start + from, start + to);
		});
	}

	const bold = () =>
		edit((selected) => {
			const inner = selected || "bold text";
			return { text: `**${inner}**`, select: [2, 2 + inner.length] };
		});

	const link = () => {
		const url = window.prompt("Link address (https://…, mailto:…, or /page)");
		if (!url) return;
		edit((selected) => {
			const label = selected || "link text";
			return {
				text: `[${label}](${url.trim()})`,
				select: [1, 1 + label.length],
			};
		});
	};

	const bullets = () =>
		edit((selected) => {
			const lines = (selected || "List item").split("\n");
			const out = lines
				.map((line) => (line.startsWith("- ") ? line : `- ${line}`))
				.join("\n");
			return { text: out };
		});

	return (
		<Shell
			label={spec.label}
			help={
				spec.help ??
				"Leave a blank line between paragraphs. Start a line with “- ” for a bullet."
			}
			path={path}
			htmlFor={id}
			optional={spec.optional}
		>
			<div className="overflow-hidden rounded-md border border-input bg-white">
				<div className="flex items-center gap-1 border-b border-input bg-[#F8FBFF] px-1.5 py-1">
					{!readOnly && (
						<>
							<ToolbarButton label="Bold" onClick={bold} disabled={preview}>
								<Bold className="h-3.5 w-3.5" />
							</ToolbarButton>
							<ToolbarButton label="Link" onClick={link} disabled={preview}>
								<Link2 className="h-3.5 w-3.5" />
							</ToolbarButton>
							<ToolbarButton
								label="Bullet list"
								onClick={bullets}
								disabled={preview}
							>
								<List className="h-3.5 w-3.5" />
							</ToolbarButton>
						</>
					)}
					<button
						type="button"
						onClick={() => setPreview((on) => !on)}
						className="ml-auto rounded px-2 py-1 text-xs text-[#3A52A6] hover:bg-[#E0ECFF]"
					>
						{preview ? "Edit text" : "Show formatted"}
					</button>
				</div>
				{preview ? (
					<div className="min-h-24 space-y-2 px-3 py-2 text-sm text-primary">
						{text.trim() ? (
							<RichText
								source={text}
								listClassName="list-disc pl-5 space-y-1"
							/>
						) : (
							<p className="text-[#9CA3AF]">Nothing to preview.</p>
						)}
					</div>
				) : (
					<textarea
						ref={ref}
						id={id}
						rows={6}
						value={text}
						disabled={readOnly}
						aria-invalid={hasError(issues, path)}
						onChange={(event) => update(path, event.target.value)}
						className="block w-full resize-y px-3 py-2 font-mono text-[13px] leading-relaxed outline-none disabled:opacity-60"
					/>
				)}
			</div>
		</Shell>
	);
}

function ToolbarButton({
	label,
	onClick,
	disabled,
	children,
}: {
	label: string;
	onClick: () => void;
	disabled?: boolean;
	children: ReactNode;
}) {
	return (
		<button
			type="button"
			title={label}
			aria-label={label}
			onClick={onClick}
			disabled={disabled}
			className="rounded p-1.5 text-[#3A52A6] hover:bg-[#E0ECFF] disabled:opacity-40"
		>
			{children}
		</button>
	);
}

function NumberField({
	spec,
	path,
}: {
	spec: Extract<FieldSpec, { kind: "number" }>;
	path: CmsPath;
}) {
	const { root, update, issues, readOnly } = useEditor();
	const value = getIn(root, path);
	const id = fieldId(path);
	return (
		<Shell label={spec.label} help={spec.help} path={path} htmlFor={id}>
			<Input
				id={id}
				type="number"
				min={spec.min}
				max={spec.max}
				step={1}
				value={typeof value === "number" ? value : ""}
				disabled={readOnly}
				aria-invalid={hasError(issues, path)}
				onChange={(event) =>
					update(
						path,
						event.target.value === "" ? undefined : Number(event.target.value),
					)
				}
				className="w-32 bg-white"
			/>
		</Shell>
	);
}

function BooleanField({
	spec,
	path,
}: {
	spec: Extract<FieldSpec, { kind: "boolean" }>;
	path: CmsPath;
}) {
	const { root, update, readOnly } = useEditor();
	const id = fieldId(path);
	return (
		<div>
			<div className="flex items-center gap-3">
				<Switch
					id={id}
					checked={getIn(root, path) === true}
					disabled={readOnly}
					onCheckedChange={(checked) => update(path, checked)}
				/>
				<label htmlFor={id} className="text-sm text-primary">
					{spec.label}
				</label>
			</div>
			<Help>{spec.help}</Help>
			<Errors path={path} />
		</div>
	);
}

function SelectField({
	spec,
	path,
}: {
	spec: Extract<FieldSpec, { kind: "select" }>;
	path: CmsPath;
}) {
	const { root, update, issues, ctx, readOnly } = useEditor();
	const value = getIn(root, path);
	const current = typeof value === "string" ? value : "";
	const id = fieldId(path);
	const options: Option[] =
		typeof spec.options === "function" ? spec.options(ctx) : [...spec.options];
	const missing = current !== "" && !options.some((o) => o.value === current);
	return (
		<Shell label={spec.label} help={spec.help} path={path} htmlFor={id}>
			<select
				id={id}
				value={current}
				disabled={readOnly}
				aria-invalid={hasError(issues, path)}
				onChange={(event) => update(path, event.target.value)}
				className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 aria-invalid:border-destructive"
			>
				{current === "" && <option value="">Choose…</option>}
				{missing && (
					<option value={current}>{current} (no longer exists)</option>
				)}
				{options.map((option) => (
					<option key={option.value} value={option.value}>
						{option.label}
					</option>
				))}
			</select>
		</Shell>
	);
}

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function ImageField({
	spec,
	path,
}: {
	spec: Extract<FieldSpec, { kind: "image" }>;
	path: CmsPath;
}) {
	const { root, update, issues, readOnly } = useEditor();
	const value = getIn(root, path) as { src?: string; alt?: string } | undefined;
	const fileInput = useRef<HTMLInputElement>(null);
	const [uploading, setUploading] = useState(false);
	const srcPath = [...path, "src"];
	const altPath = [...path, "alt"];

	if (!value) {
		return (
			<div>
				<p className="mb-1.5 text-sm text-primary">
					{spec.label}
					<span className="ml-1.5 text-xs text-[#9CA3AF]">Optional</span>
				</p>
				{readOnly ? (
					<p className="text-sm text-[#9CA3AF]">No image.</p>
				) : (
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => update(path, { src: "", alt: "" })}
					>
						<Plus className="h-4 w-4" /> Add image
					</Button>
				)}
				<Help>{spec.help}</Help>
			</div>
		);
	}

	async function upload(file: File) {
		if (!IMAGE_TYPES.includes(file.type)) {
			toast.error("Unsupported image", "Upload a PNG, JPEG, or WebP file.");
			return;
		}
		if (file.size > MAX_IMAGE_BYTES) {
			toast.error("Image too large", "Images must be 10 MB or smaller.");
			return;
		}
		setUploading(true);
		try {
			const result = await uploadFile(file, "site-images");
			const url = "data" in result ? result.data?.url : undefined;
			if (!url) throw new Error(result.message || "Upload failed.");
			update(srcPath, url);
			toast.success(
				"Image uploaded",
				"Remember to describe it in the alt text.",
			);
		} catch (error) {
			toast.error(
				"Upload failed",
				error instanceof Error ? error.message : "Try again.",
			);
		} finally {
			setUploading(false);
		}
	}

	const src = value.src ?? "";
	const srcId = fieldId(srcPath);
	const altId = fieldId(altPath);
	return (
		<div>
			<div className="mb-1.5 flex items-baseline justify-between gap-3">
				<p className="text-sm text-primary">{spec.label}</p>
				{spec.optional && !readOnly && (
					<button
						type="button"
						onClick={() => update(path, undefined)}
						className="text-xs text-[#6B7280] hover:text-red-600"
					>
						Remove image
					</button>
				)}
			</div>
			<div className="flex gap-4 rounded-lg border border-[#E0ECFF] bg-[#F8FBFF] p-3">
				<div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#D8E6FF] bg-[repeating-conic-gradient(#F1F5F9_0%_25%,#FFFFFF_0%_50%)] bg-[length:16px_16px]">
					{isValidImageSrc(src) ? (
						<img
							src={src}
							alt=""
							className="max-h-full max-w-full object-contain"
						/>
					) : (
						<ImageUp className="h-6 w-6 text-[#9CA3AF]" />
					)}
				</div>
				<div className="min-w-0 flex-1 space-y-3">
					<div>
						<div className="flex gap-2">
							<Input
								id={srcId}
								value={src}
								placeholder="/images/photo.png or https://…"
								disabled={readOnly}
								aria-label={`${spec.label} path or URL`}
								aria-invalid={hasError(issues, srcPath)}
								onChange={(event) => update(srcPath, event.target.value)}
								className="bg-white"
							/>
							{!readOnly && (
								<>
									<Button
										type="button"
										variant="outline"
										disabled={uploading}
										onClick={() => fileInput.current?.click()}
									>
										{uploading ? (
											<Loader2 className="h-4 w-4 animate-spin" />
										) : (
											<ImageUp className="h-4 w-4" />
										)}
										Upload
									</Button>
									<input
										ref={fileInput}
										type="file"
										accept={IMAGE_TYPES.join(",")}
										className="hidden"
										onChange={(event) => {
											const file = event.target.files?.[0];
											event.target.value = "";
											if (file) void upload(file);
										}}
									/>
								</>
							)}
						</div>
						<Errors path={srcPath} />
					</div>
					<div>
						<label
							htmlFor={altId}
							className="mb-1 block text-xs text-[#6B7280]"
						>
							Alt text, read aloud by screen readers
						</label>
						<Input
							id={altId}
							value={value.alt ?? ""}
							disabled={readOnly}
							aria-invalid={hasError(issues, altPath)}
							onChange={(event) => update(altPath, event.target.value)}
							className="bg-white"
						/>
						<Errors path={altPath} />
					</div>
				</div>
			</div>
			<Help>{spec.help}</Help>
			<Errors path={path} />
		</div>
	);
}

function ToggleLinkField({
	spec,
	path,
}: {
	spec: Extract<FieldSpec, { kind: "toggleLink" }>;
	path: CmsPath;
}) {
	const { root, update, issues, readOnly } = useEditor();
	const value = (getIn(root, path) ?? {}) as {
		visible?: boolean;
		label?: string;
		href?: string;
	};
	const switchId = fieldId([...path, "visible"]);
	const labelPath = [...path, "label"];
	const hrefPath = [...path, "href"];
	return (
		<div className="rounded-lg border border-[#E0ECFF] bg-[#F8FBFF] p-3">
			<div className="flex items-center justify-between gap-3">
				<p className="text-sm text-primary">{spec.label}</p>
				<div className="flex items-center gap-2">
					<label htmlFor={switchId} className="text-xs text-[#6B7280]">
						{value.visible ? "Shown" : "Hidden"}
					</label>
					<Switch
						id={switchId}
						checked={value.visible === true}
						disabled={readOnly}
						onCheckedChange={(checked) => update([...path, "visible"], checked)}
					/>
				</div>
			</div>
			<Help>{spec.help}</Help>
			<div
				className={cn(
					"mt-3 grid gap-3 sm:grid-cols-2",
					!value.visible && "opacity-60",
				)}
			>
				<div>
					<label
						htmlFor={fieldId(labelPath)}
						className="mb-1 block text-xs text-[#6B7280]"
					>
						Label
					</label>
					<Input
						id={fieldId(labelPath)}
						value={value.label ?? ""}
						disabled={readOnly}
						aria-invalid={hasError(issues, labelPath)}
						onChange={(event) => update(labelPath, event.target.value)}
						className="bg-white"
					/>
					<Errors path={labelPath} />
				</div>
				<div>
					<label
						htmlFor={fieldId(hrefPath)}
						className="mb-1 block text-xs text-[#6B7280]"
					>
						Link
					</label>
					<Input
						id={fieldId(hrefPath)}
						value={value.href ?? ""}
						placeholder={PLACEHOLDERS.href}
						disabled={readOnly}
						aria-invalid={hasError(issues, hrefPath)}
						onChange={(event) => update(hrefPath, event.target.value)}
						className="bg-white"
					/>
					<Errors path={hrefPath} />
				</div>
			</div>
		</div>
	);
}

function GroupField({
	spec,
	path,
}: {
	spec: Extract<FieldSpec, { kind: "group" }>;
	path: CmsPath;
}) {
	if (!spec.label) return <FieldList fields={spec.fields} path={path} />;
	return (
		<div className="rounded-lg border border-[#E0ECFF] p-4">
			<p className="mb-3 text-sm text-[#3A52A6]">{spec.label}</p>
			<Help>{spec.help}</Help>
			<FieldList fields={spec.fields} path={path} />
			<Errors path={path} />
		</div>
	);
}

// ---------------------------------------------------------------------------
// Lists
// ---------------------------------------------------------------------------

/**
 * Keys that stay with an item while it moves, so an open item stays open and
 * typing into an item's id does not remount it. Kept beside the list rather
 * than in the content, which has no room for editor state.
 */
function useItemKeys(length: number) {
	const keys = useRef<string[]>([]);
	if (keys.current.length < length) {
		keys.current = [
			...keys.current,
			...Array.from({ length: length - keys.current.length }, newId),
		];
	} else if (keys.current.length > length) {
		keys.current = keys.current.slice(0, length);
	}
	return keys;
}

function ListField({ spec, path }: { spec: ListSpec; path: CmsPath }) {
	const state = useEditor();
	const { root, update, issues, ctx, readOnly, reveal } = state;
	const raw = getIn(root, path);
	const items = Array.isArray(raw) ? (raw as Item[]) : [];
	const keys = useItemKeys(items.length);
	const added = useRef(new Set<string>());
	const [open, setOpen] = useState<Set<string>>(() => new Set());

	// Open the item holding a field the editor was asked to show.
	const listKey = pathKey(path);
	useEffect(() => {
		const listPath = listKey.split(".");
		if (!reveal || reveal.length <= listPath.length) return;
		if (!startsWith(reveal, listPath)) return;
		const key = keys.current[Number(reveal[listPath.length])];
		if (!key) return;
		setOpen((current) =>
			current.has(key) ? current : new Set(current).add(key),
		);
	}, [reveal, listKey, keys]);

	const toggle = (key: string) =>
		setOpen((current) => {
			const next = new Set(current);
			if (next.has(key)) next.delete(key);
			else next.add(key);
			return next;
		});

	function add() {
		const key = newId();
		added.current.add(key);
		setOpen((current) => new Set(current).add(key));
		if (spec.addToTop) {
			keys.current = [key, ...keys.current];
			update(path, [spec.newItem(), ...items]);
			return;
		}
		keys.current = [...keys.current, key];
		update(path, [...items, spec.newItem()]);
	}

	function remove(index: number) {
		const label = spec.itemLabel(items[index], index, ctx);
		if (
			!window.confirm(
				`Delete “${label}”? This cannot be undone after you save.`,
			)
		) {
			return;
		}
		keys.current = keys.current.filter((_, i) => i !== index);
		update(
			path,
			items.filter((_, i) => i !== index),
		);
	}

	function move(index: number, by: number) {
		const target = index + by;
		if (target < 0 || target >= items.length) return;
		const swap = <T,>(list: T[]) => {
			const copy = list.slice();
			[copy[index], copy[target]] = [copy[target], copy[index]];
			return copy;
		};
		keys.current = swap(keys.current);
		update(path, swap(items));
	}

	// Drag and drop: the group hands back the keys in their new order.
	function reorder(nextKeys: string[]) {
		const order = nextKeys.map((key) => keys.current.indexOf(key));
		if (order.some((i) => i < 0 || i >= items.length)) return;
		if (order.every((from, to) => from === to)) return;
		keys.current = nextKeys;
		update(
			path,
			order.map((from) => items[from]),
		);
	}

	const id = fieldId(path);
	return (
		<div id={id} tabIndex={-1} className="outline-none">
			{spec.label && (
				<div className="mb-2 flex items-baseline justify-between gap-3">
					<p className="text-sm text-primary">{spec.label}</p>
					<span className="text-xs text-[#9CA3AF]">
						{items.length}{" "}
						{items.length === 1 ? spec.itemName : `${spec.itemName}s`}
					</span>
				</div>
			)}
			<Help>{spec.help}</Help>
			<Errors path={path} />
			<Reorder.Group
				axis="y"
				values={keys.current.slice(0, items.length)}
				onReorder={reorder}
				className="mt-2 space-y-2"
			>
				{items.map((item, index) => {
					const key = keys.current[index];
					const itemPath = [...path, index];
					const isOpen = open.has(key);
					const visible = item.visible !== false;
					const problems = countIssuesUnder(issues, itemPath);
					const label = spec.itemLabel(item, index, ctx);

					// Children write through here so the list can keep linked fields in step.
					const itemUpdate = (target: CmsPath, value: unknown) => {
						if (!spec.onItemChange || !startsWith(target, itemPath)) {
							update(target, value);
							return;
						}
						const next = setIn(
							item,
							target.slice(itemPath.length),
							value,
						) as Item;
						update(
							itemPath,
							spec.onItemChange(item, next, added.current.has(key)),
						);
					};

					return (
						<SortableRow
							key={key}
							value={key}
							className={cn(
								"rounded-lg border bg-white",
								problems > 0 ? "border-red-200" : "border-[#E0ECFF]",
							)}
						>
							{(startDrag) => (
								<>
									<div className="flex items-center gap-1 pr-1.5">
										{!readOnly && (
											<button
												type="button"
												title="Drag to reorder"
												aria-label="Drag to reorder"
												onPointerDown={startDrag}
												className="ml-1.5 cursor-grab touch-none rounded-md p-1 text-[#9CA3AF] transition-colors hover:bg-[#F3F8FF] hover:text-primary active:cursor-grabbing"
											>
												<GripVertical className="h-4 w-4" />
											</button>
										)}
										<button
											type="button"
											onClick={() => toggle(key)}
											aria-expanded={isOpen}
											className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2.5 text-left"
										>
											<ChevronRight
												className={cn(
													"h-4 w-4 shrink-0 text-[#9CA3AF] transition-transform",
													isOpen && "rotate-90",
												)}
											/>
											<span
												className={cn(
													"truncate text-sm",
													visible
														? "text-primary"
														: "text-[#9CA3AF] line-through",
												)}
											>
												{label}
											</span>
											{!visible && (
												<span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] text-gray-500">
													Hidden
												</span>
											)}
											{problems > 0 && (
												<span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-[10px] text-red-600">
													{problems} to fix
												</span>
											)}
										</button>
										{!readOnly && (
											<>
												<IconButton
													label="Move up"
													disabled={index === 0}
													onClick={() => move(index, -1)}
												>
													<ArrowUp className="h-4 w-4" />
												</IconButton>
												<IconButton
													label="Move down"
													disabled={index === items.length - 1}
													onClick={() => move(index, 1)}
												>
													<ArrowDown className="h-4 w-4" />
												</IconButton>
												<IconButton
													label={visible ? "Hide" : "Show"}
													onClick={() =>
														update([...itemPath, "visible"], !visible)
													}
												>
													{visible ? (
														<Eye className="h-4 w-4" />
													) : (
														<EyeOff className="h-4 w-4" />
													)}
												</IconButton>
												<IconButton
													label="Delete"
													danger
													onClick={() => remove(index)}
												>
													<Trash2 className="h-4 w-4" />
												</IconButton>
											</>
										)}
									</div>
									{isOpen && (
										<div className="border-t border-[#E0ECFF] px-4 py-4">
											<EditorStateContext.Provider
												value={{ ...state, update: itemUpdate }}
											>
												<FieldList fields={spec.fields} path={itemPath} />
											</EditorStateContext.Provider>
										</div>
									)}
								</>
							)}
						</SortableRow>
					);
				})}
			</Reorder.Group>
			{items.length === 0 && (
				<p className="mt-2 rounded-lg border border-dashed border-[#D8E6FF] px-3 py-4 text-center text-sm text-[#9CA3AF]">
					No {spec.itemName}s yet.
				</p>
			)}
			{!readOnly && (
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={add}
					className="mt-3"
				>
					<Plus className="h-4 w-4" /> Add {spec.itemName}
				</Button>
			)}
		</div>
	);
}

function SortableRow({
	value,
	className,
	children,
}: {
	value: string;
	className?: string;
	children: (startDrag: (event: React.PointerEvent) => void) => ReactNode;
}) {
	const controls = useDragControls();
	return (
		<Reorder.Item
			value={value}
			dragListener={false}
			dragControls={controls}
			className={className}
		>
			{children((event) => controls.start(event))}
		</Reorder.Item>
	);
}

function IconButton({
	label,
	onClick,
	disabled,
	danger,
	children,
}: {
	label: string;
	onClick: () => void;
	disabled?: boolean;
	danger?: boolean;
	children: ReactNode;
}) {
	return (
		<button
			type="button"
			title={label}
			aria-label={label}
			onClick={onClick}
			disabled={disabled}
			className={cn(
				"rounded-md p-1.5 text-[#6B7280] transition-colors disabled:opacity-30",
				danger
					? "hover:bg-red-50 hover:text-red-600"
					: "hover:bg-[#F0F7FF] hover:text-primary",
			)}
		>
			{children}
		</button>
	);
}
