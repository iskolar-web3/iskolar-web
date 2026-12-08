import type { JSX, ReactNode } from "react";
import { isValidHref } from "@/lib/cms/schema";

// Rich text as stored by the CMS. A small, safe subset of Markdown:
//   blank line         new paragraph
//   "- " at line start  bullet
//   **bold**            bold
//   [label](https://…)  link (only targets the CMS accepts as links)
// It renders to React elements, never to raw HTML.

export type RichTextBlock =
	| { type: "paragraph"; text: string }
	| { type: "list"; items: string[] };

export function parseRichText(source: string): RichTextBlock[] {
	const blocks: RichTextBlock[] = [];
	let paragraph: string[] = [];
	let list: string[] = [];

	const flush = () => {
		if (paragraph.length > 0)
			blocks.push({ type: "paragraph", text: paragraph.join(" ") });
		if (list.length > 0) blocks.push({ type: "list", items: list });
		paragraph = [];
		list = [];
	};

	for (const raw of source.split(/\r?\n/)) {
		const line = raw.trim();
		if (line === "") {
			flush();
		} else if (/^[-*] /.test(line)) {
			if (paragraph.length > 0) flush();
			list.push(line.slice(2).trim());
		} else {
			if (list.length > 0) flush();
			paragraph.push(line);
		}
	}
	flush();
	return blocks;
}

const INLINE = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

export function renderInline(text: string): ReactNode[] {
	const nodes: ReactNode[] = [];
	let last = 0;
	for (const match of text.matchAll(INLINE)) {
		const index = match.index ?? 0;
		if (index > last) nodes.push(text.slice(last, index));
		const [whole, bold, label, href] = match;
		if (bold !== undefined) {
			nodes.push(<strong key={index}>{bold}</strong>);
		} else if (isValidHref(href)) {
			const external = /^https?:\/\//.test(href);
			nodes.push(
				<a
					key={index}
					href={href}
					className="underline underline-offset-2"
					{...(external && { target: "_blank", rel: "noopener noreferrer" })}
				>
					{label}
				</a>,
			);
		} else {
			nodes.push(whole);
		}
		last = index + whole.length;
	}
	if (last < text.length) nodes.push(text.slice(last));
	return nodes;
}

export function RichText({
	source,
	paragraphClassName,
	listClassName,
}: {
	source: string;
	paragraphClassName?: string;
	listClassName?: string;
}): JSX.Element {
	return (
		<>
			{parseRichText(source).map((block, index) =>
				block.type === "paragraph" ? (
					// biome-ignore lint/suspicious/noArrayIndexKey: blocks have no identity beyond their order
					<p key={index} className={paragraphClassName}>
						{renderInline(block.text)}
					</p>
				) : (
					// biome-ignore lint/suspicious/noArrayIndexKey: blocks have no identity beyond their order
					<ul key={index} className={listClassName}>
						{block.items.map((item, itemIndex) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: list items have no identity beyond their order
							<li key={itemIndex}>{renderInline(item)}</li>
						))}
					</ul>
				),
			)}
		</>
	);
}
