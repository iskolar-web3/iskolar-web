import { describe, expect, it } from "vitest";
import { CMS_DOCUMENT_KEYS, cmsDocumentSchemas } from "@/lib/cms/schema";
import { CMS_SEED } from "@/lib/cms/seed";
import { DOCUMENT_SPECS, type FieldSpec, slugify } from "./spec";
import { describePath, getIn, setIn } from "./state";

/** Paths the editor can change, with list indexes written as "*". */
function editablePaths(
	fields: FieldSpec[],
	prefix: string[] = [],
): Set<string> {
	const paths = new Set<string>();
	const add = (...parts: string[]) =>
		paths.add([...prefix, ...parts].join("."));
	for (const field of fields) {
		switch (field.kind) {
			case "image":
				add(field.key, "src");
				add(field.key, "alt");
				break;
			case "toggleLink":
				add(field.key, "visible");
				add(field.key, "label");
				add(field.key, "href");
				break;
			case "group":
				for (const path of editablePaths(field.fields, [
					...prefix,
					field.key,
				])) {
					paths.add(path);
				}
				break;
			case "list":
				// Ids and visibility are handled by the list's own controls.
				add(field.key, "*", "id");
				add(field.key, "*", "visible");
				for (const path of editablePaths(field.fields, [
					...prefix,
					field.key,
					"*",
				])) {
					paths.add(path);
				}
				break;
			default:
				add(field.key);
		}
	}
	return paths;
}

function leafPaths(value: unknown, prefix: string[] = []): string[] {
	if (Array.isArray(value)) {
		return value.flatMap((item) => leafPaths(item, [...prefix, "*"]));
	}
	if (value && typeof value === "object") {
		return Object.entries(value).flatMap(([key, item]) =>
			leafPaths(item, [...prefix, key]),
		);
	}
	return [prefix.join(".")];
}

type Located = {
	list: Extract<FieldSpec, { kind: "list" }>;
	path: (string | number)[];
};

/** Every list in a document with its path; nested lists sit in the first item. */
function lists(
	fields: FieldSpec[],
	prefix: (string | number)[] = [],
): Located[] {
	return fields.flatMap((field): Located[] => {
		const path = [...prefix, field.key];
		if (field.kind === "group") return lists(field.fields, path);
		if (field.kind !== "list") return [];
		return [{ list: field, path }, ...lists(field.fields, [...path, 0])];
	});
}

describe("website editor", () => {
	it.each(CMS_DOCUMENT_KEYS)("can edit every field of %s", (key) => {
		const editable = editablePaths(
			DOCUMENT_SPECS[key].sections.flatMap((s) => s.fields),
		);
		const missing = [...new Set(leafPaths(CMS_SEED[key]))].filter(
			(path) => !editable.has(path),
		);
		expect(missing).toEqual([]);
	});

	it.each(CMS_DOCUMENT_KEYS)("adds %s list items of the right shape", (key) => {
		for (const { list, path } of lists(
			DOCUMENT_SPECS[key].sections.flatMap((s) => s.fields),
		)) {
			// Nested lists need a parent item to sit in.
			if (getIn(CMS_SEED[key], path.slice(0, -1)) === undefined) continue;
			const item = list.newItem();
			// A new item may be incomplete, but never the wrong type.
			const schema = cmsDocumentSchemas[key];
			const withItem = setIn(CMS_SEED[key], path, [item]);
			const result = schema.safeParse(withItem);
			const wrongType = result.success
				? []
				: result.error.issues.filter((issue) => issue.code === "invalid_type");
			expect(wrongType, `${key} › ${path.join(".")}`).toEqual([]);
		}
	});

	it("describes where a problem is in words", () => {
		const index = CMS_SEED.team.members.findIndex((m) => m.slug === "aj-goze");
		const member = CMS_SEED.team.members[index];
		expect(
			describePath(
				DOCUMENT_SPECS.team,
				CMS_SEED.team,
				["members", index, "slug"],
				{
					content: CMS_SEED,
				},
			),
		).toBe(`Members › ${member.name} · Core Team › URL slug`);
	});

	it("updates nested values without touching the original", () => {
		const before = CMS_SEED.home;
		const after = setIn(before, ["faq", "items", 0, "question"], "Changed?");
		expect(getIn(after, ["faq", "items", 0, "question"])).toBe("Changed?");
		expect(before.faq.items[0].question).not.toBe("Changed?");
		expect(getIn(after, ["faq", "items", 1])).toBe(before.faq.items[1]);
	});

	it("fills a new member's slug from the name until it is edited by hand", () => {
		const members = DOCUMENT_SPECS.team.sections[1].fields[0];
		if (members.kind !== "list" || !members.onItemChange) throw new Error();
		const change = members.onItemChange;
		const blank = members.newItem();
		const named = change(blank, { ...blank, name: "Maria Cruz" }, true);
		expect(named.slug).toBe("maria-cruz");
		// A hand edited slug survives later edits, including to the name.
		const custom = change(named, { ...named, slug: "maria" }, true);
		expect(custom.slug).toBe("maria");
		expect(change(custom, { ...custom, name: "Maria Reyes" }, true).slug).toBe(
			"maria",
		);
		// Existing members never have their slug changed for them.
		expect(change(named, { ...named, name: "Other" }, false).slug).toBe(
			"maria-cruz",
		);
	});

	it("turns names into URL slugs", () => {
		expect(slugify("Juliet Daphne Tariman")).toBe("juliet-daphne-tariman");
		expect(slugify("  Añonuevo, R&D ")).toBe("anonuevo-r-and-d");
	});
});
