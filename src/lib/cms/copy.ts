// Sentences built from content, shared by the website, the server, and the
// chatbot's knowledge so they always say the same thing. Copied as is to
// server/src/cms/copy.ts: relative imports and no dependencies.

import type { Product } from "./schema";

/** "PathFinder, Review, and Verity". */
export function listNames(names: string[]): string {
	return new Intl.ListFormat("en", {
		style: "long",
		type: "conjunction",
	}).format(names);
}

// The FAQ availability answer follows product statuses, so it never drifts
// from the product cards.
function availabilitySentence(
	products: Product[],
	status: string,
	tail: string,
) {
	const names = products.filter((p) => p.status === status).map((p) => p.name);
	if (names.length === 0) return "";
	// "A and B" without the Oxford comma, as the original copy had it.
	const joined =
		names.length <= 1
			? names.join("")
			: `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
	return `${joined} ${names.length > 1 ? "are" : "is"} ${tail}`;
}

/** "iSkolar, Academy and Vocation are live now. Verity is in pilot with partner schools. ..." */
export function availabilityText(products: Product[]): string {
	return [
		availabilitySentence(products, "Live", "live now."),
		availabilitySentence(products, "Pilot", "in pilot with partner schools."),
		availabilitySentence(products, "Soon", "coming soon."),
	]
		.filter(Boolean)
		.join(" ");
}

/** FAQ answers may contain `{{availability}}`, filled from product statuses. */
export const fillAnswer = (answer: string, products: Product[]) =>
	answer.replaceAll("{{availability}}", availabilityText(products));
