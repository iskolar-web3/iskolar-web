import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { isValidHref, isValidImageSrc } from "./schema";
import { CMS_SEED } from "./seed";
import {
	crossCheck,
	findCountMismatches,
	stripHidden,
	validateContent,
} from "./validate";

const publicDir = resolve(process.cwd(), "public");

function imageSources(value: unknown, found: string[] = []): string[] {
	if (Array.isArray(value)) {
		for (const item of value) imageSources(item, found);
	} else if (value && typeof value === "object") {
		for (const [key, item] of Object.entries(value)) {
			if (key === "src" && typeof item === "string") found.push(item);
			else imageSources(item, found);
		}
	}
	return found;
}

describe("seed content", () => {
	it("passes every publish rule", () => {
		const result = validateContent(CMS_SEED);
		expect(result.success ? [] : result.issues).toEqual([]);
	});

	it("says six products while six are visible, so nothing is flagged", () => {
		expect(findCountMismatches(CMS_SEED)).toEqual([]);
	});

	it("points every site image at a file that exists", () => {
		for (const src of imageSources(CMS_SEED)) {
			if (src.startsWith("/"))
				expect(existsSync(resolve(publicDir, `.${src}`)), src).toBe(true);
		}
	});
});

describe("link and image rules", () => {
	it("accepts site paths, anchors, mail and web links", () => {
		for (const href of [
			"/about#team",
			"#products",
			"https://www.iskolar.io",
			"mailto:hello@iskolar.io",
		]) {
			expect(isValidHref(href), href).toBe(true);
		}
	});

	it("refuses script links, protocol relative links, and bare words", () => {
		for (const href of [
			"javascript:alert(1)",
			"//evil.example",
			"www.iskolar.io",
			"https://intranet",
			"/a b",
		]) {
			expect(isValidHref(href), href).toBe(false);
		}
		expect(isValidImageSrc("data:image/png;base64,AAAA")).toBe(false);
	});
});

describe("publish rules", () => {
	it("requires alt text on images", () => {
		const products = structuredClone(CMS_SEED.products);
		products.items[0].logo.alt = " ";
		const result = validateContent({ ...CMS_SEED, products });
		expect(result.success).toBe(false);
		if (!result.success) {
			expect(result.issues[0]).toMatchObject({
				document: "products",
				path: ["items", 0, "logo", "alt"],
			});
		}
	});

	it("refuses a repeated member slug", () => {
		const team = structuredClone(CMS_SEED.team);
		team.members.push({ ...team.members[0], id: "copy" });
		const result = validateContent({ ...CMS_SEED, team });
		expect(result.success).toBe(false);
		if (!result.success) {
			expect(result.issues.map((issue) => issue.path)).toContainEqual([
				"members",
				team.members.length - 1,
				"slug",
			]);
		}
	});

	it("refuses a product team whose product was deleted", () => {
		const products = structuredClone(CMS_SEED.products);
		products.items = products.items.filter((p) => p.id !== "academy");
		expect(crossCheck({ ...CMS_SEED, products })).toContainEqual(
			expect.objectContaining({
				document: "team",
				path: ["groups", 2, "productId"],
			}),
		);
	});

	it("flags 'six products' once a product is hidden", () => {
		const products = structuredClone(CMS_SEED.products);
		products.items[0].visible = false;
		const warnings = findCountMismatches({ ...CMS_SEED, products });
		expect(warnings.length).toBeGreaterThan(0);
		expect(warnings.map((w) => w.text.toLowerCase())).toContain("six products");
		expect(warnings[0].message).toContain("5 products");
	});
});

describe("stripHidden", () => {
	it("drops hidden list items at any depth and keeps hidden buttons", () => {
		const value = {
			button: { visible: false, label: "x", href: "" },
			items: [
				{ id: "a", visible: true, children: [{ id: "c", visible: false }] },
				{ id: "b", visible: false },
			],
		};
		expect(stripHidden(value)).toEqual({
			button: { visible: false, label: "x", href: "" },
			items: [{ id: "a", visible: true, children: [] }],
		});
	});
});
