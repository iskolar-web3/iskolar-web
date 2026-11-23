// Shared by the Products page and its 3D scene. Keep this file free of three.js
// imports so the page can read it without pulling the scene chunk.

/** Iceberg size in world units. Sea level is y = 0. */
export const ICEBERG = {
	peakY: 6.2,
	tipY: -17,
	/** Radius where the ice meets the water. */
	waterRadius: 4.2,
	/** Widest point of the underwater body, and how deep it sits. */
	bellyRadius: 6.4,
	bellyDepth: 3.2,
} as const;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Height of each product stop along the iceberg, top to bottom. About a third
 * of the stops sit above the water, the rest on the way down to the tip.
 */
export function stationHeights(count: number): number[] {
	const above = Math.max(1, Math.round(count / 3));
	const below = count - above;
	const heights: number[] = [];
	for (let i = 0; i < above; i++) {
		heights.push(above === 1 ? 2.6 : lerp(3.8, 1.3, i / (above - 1)));
	}
	for (let i = 0; i < below; i++) {
		heights.push(below === 1 ? -6 : lerp(-2.9, -14.6, i / (below - 1)));
	}
	return heights;
}

/** Where one product stop sits on the page, measured from the DOM. */
export type StopLayout = {
	/** Scroll position where the stop's card is centred in the viewport. */
	scroll: number;
	/**
	 * Horizontal spot (0 to 1 of the viewport width) where the stop's marker on
	 * the iceberg should land, just beside its card. Null when cards stack in a
	 * single column and the iceberg stays centred behind them.
	 */
	nodeX: number | null;
};

export type ExperienceLayout = {
	width: number;
	height: number;
	stations: StopLayout[];
	/** Scroll position of the closing section below the tip. */
	outroScroll: number;
};

/** Softened ease between two stops, so the view settles near each product. */
export function easeSegment(s: number): number {
	const smooth = s * s * (3 - 2 * s);
	return s + (smooth - s) * 0.55;
}

/**
 * Finds the pair of keyframes around a scroll position. Returns the index of
 * the first key and the eased progress toward the next one.
 */
export function locateScroll(
	scrolls: readonly number[],
	scroll: number,
): { index: number; t: number } {
	const last = scrolls.length - 1;
	if (last <= 0 || scroll <= scrolls[0]) return { index: 0, t: 0 };
	if (scroll >= scrolls[last]) return { index: Math.max(0, last - 1), t: 1 };
	let index = 0;
	while (index < last - 1 && scroll > scrolls[index + 1]) index++;
	const span = scrolls[index + 1] - scrolls[index];
	const t = span > 0 ? (scroll - scrolls[index]) / span : 1;
	return { index, t: easeSegment(t) };
}

/** Scroll positions of every keyframe: hero, each stop, then the outro. */
export function keyScrolls(layout: ExperienceLayout): number[] {
	return [0, ...layout.stations.map((s) => s.scroll), layout.outroScroll];
}
