import type Lenis from "lenis";
import { ArrowUp, ArrowUpRight, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
	MotionContainer,
	MotionItem,
} from "@/components/landing/MotionContainer";
import { SectionHeader } from "@/components/landing/SectionHeader";
import { onLenisChange } from "@/hooks/useSmoothScroll";
import { useSiteContent } from "@/lib/cms/queries";
import type { Product } from "@/lib/cms/schema";
import { isLowEndDevice, prefersReducedMotion } from "@/lib/device";
import type { IcebergScene } from "./iceberg-scene";
import {
	type ExperienceLayout,
	type StopLayout,
	stationHeights,
} from "./scene-config";

// The Products page as a dive down an iceberg: the title sits in the sky above
// the summit, each product is a stop on a route down the ice, and the page ends
// in deep water below the tip. The 3D scene loads after first paint; until
// then, and wherever WebGL is missing or Data Saver is on, the page shows the
// same sky and sea as flat gradients with a simple route line.

type Mode = "pending" | "3d" | "flat";

const SKY_GRADIENT =
	"linear-gradient(to bottom, #b0c8ef 0%, #dbe7fa 45%, #f0f7ff 100%)";
const SEA_GRADIENT =
	"linear-gradient(to bottom, #7593d9 0%, #3d5cb5 18%, #213a8c 45%, #0f1c58 75%, #060b2a 100%)";

function linkFor(product: Product) {
	if (!product.button.visible) return null;
	return {
		href: product.button.href,
		label: `${product.button.label} ${product.name}`,
		external: product.button.href.startsWith("http"),
	};
}

// Card outline cut like a slab of ice: two wide chipped corners on one
// diagonal, two small ones on the other. Mirrored for cards on the right.
// Outline points as px from a named edge (left/right, top/bottom), so the
// shape holds at any card size. The wide corners break in two steps, like
// chipped ice; the other two are small clean cuts.
const SHARD_POINTS = [
	["left", 40, "top", 0],
	["right", 12, "top", 0],
	["right", 0, "top", 12],
	["right", 0, "bottom", 48],
	["right", 14, "bottom", 14],
	["right", 44, "bottom", 0],
	["left", 12, "bottom", 0],
	["left", 0, "bottom", 12],
	["left", 0, "top", 46],
	["left", 12, "top", 16],
] as const;

function shardOutline(mirror: boolean) {
	const at = (px: number, fromFar: boolean) =>
		fromFar ? `calc(100% - ${px}px)` : `${px}px`;
	const points = SHARD_POINTS.map(([side, x, end, y]) => {
		const fromRight = (side === "right") !== mirror;
		return `${at(x, fromRight)} ${at(y, end === "bottom")}`;
	});
	return `polygon(${points.join(", ")})`;
}
const SHARD = shardOutline(false);
const SHARD_MIRROR = shardOutline(true);

function ProductCard({
	product,
	index,
	under,
	mirror,
	cardRef,
}: {
	product: Product;
	index: number;
	under: boolean;
	mirror: boolean;
	cardRef: (node: HTMLElement | null) => void;
}) {
	const link = linkFor(product);
	const titleId = `product-${product.id}-title`;
	const outline = mirror ? SHARD_MIRROR : SHARD;
	// The rim catches light at the wide top cut and fades along the sides.
	const light = mirror ? "225deg" : "135deg";
	const ink = under ? "240,247,255" : "58,82,166";
	const rim = `linear-gradient(${light}, rgba(${ink},${under ? 0.55 : 0.35}), rgba(${ink},0.1) 35%, rgba(${ink},0.06) 70%, rgba(${ink},${under ? 0.28 : 0.2}))`;
	return (
		<article
			ref={cardRef}
			aria-labelledby={titleId}
			className={`relative isolate ${under ? "text-tertiary" : "text-secondary"}`}
		>
			{/* Soft shadow under the slab; clip-path would cut a box-shadow off. */}
			<span
				aria-hidden
				className={`absolute inset-x-10 top-16 -bottom-6 -z-10 rounded-full blur-3xl ${
					under ? "bg-[rgba(2,6,24,0.7)]" : "bg-secondary/25"
				}`}
			/>
			<div
				className="p-px backdrop-blur-md"
				style={{ clipPath: outline, background: rim }}
			>
				<div
					className={`relative px-6 py-7 sm:px-8 sm:py-9 ${
						under ? "bg-[rgba(9,18,58,0.7)]" : "bg-[rgba(254,254,253,0.88)]"
					}`}
					style={{ clipPath: outline }}
				>
					{/* One facet catching light in the opposite top corner */}
					<span
						aria-hidden
						className={`pointer-events-none absolute top-0 h-32 w-44 ${
							mirror ? "left-0" : "right-0"
						}`}
						style={{
							clipPath: mirror
								? "polygon(0 0, 100% 0, 0 100%)"
								: "polygon(0 0, 100% 0, 100% 100%)",
							background: `linear-gradient(${mirror ? "135deg" : "225deg"}, rgba(${under ? "255,255,255,0.15" : "58,82,166,0.09"}), transparent 70%)`,
						}}
					/>
					<div className="flex items-center gap-4">
						<span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-card shadow-[0_14px_30px_-14px_rgba(58,82,166,0.7)] ring-1 ring-secondary/10">
							<img
								src={product.logo.src}
								alt=""
								aria-hidden
								decoding="async"
								loading="lazy"
								className="h-9 w-9 object-contain"
							/>
						</span>
						<div className="min-w-0">
							<p className="text-[11px] font-medium uppercase tracking-[0.2em] tabular-nums opacity-60">
								Stop {String(index + 1).padStart(2, "0")}
							</p>
							<p className="mt-1 text-sm opacity-85">{product.stage}</p>
						</div>
					</div>

					<h2
						id={titleId}
						className="mt-6 text-4xl tracking-tight break-words sm:text-5xl"
					>
						{product.name}
					</h2>
					<p className="mt-3 text-lg leading-snug text-pretty opacity-90">
						{product.tagline}
					</p>
					<p className="mt-3 text-[0.95rem] leading-relaxed text-pretty opacity-70">
						{product.description}
					</p>

					<div
						className={`mt-7 flex flex-wrap items-center justify-between gap-3 border-t pt-5 ${
							under ? "border-white/10" : "border-secondary/10"
						}`}
					>
						<span className="inline-flex items-center gap-1.5 text-xs opacity-75">
							<Users className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
							{product.audience}
						</span>
						{link && (
							<a
								href={link.href}
								{...(link.external && {
									target: "_blank",
									rel: "noopener noreferrer",
								})}
								className={`group/cta inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
									under
										? "bg-tertiary text-secondary hover:bg-white"
										: "bg-secondary text-tertiary hover:bg-secondary/90"
								}`}
							>
								{link.label}
								<ArrowUpRight
									className="h-4 w-4 transition-transform group-hover/cta:-translate-y-0.5 group-hover/cta:translate-x-0.5 motion-reduce:transition-none"
									strokeWidth={1.75}
								/>
							</a>
						)}
					</div>
				</div>
			</div>
		</article>
	);
}

function ProductStop({
	product,
	index,
	under,
	flat,
	sectionRef,
	cardRef,
}: {
	product: Product;
	index: number;
	/** Below the waterline. */
	under: boolean;
	flat: boolean;
	sectionRef: (node: HTMLElement | null) => void;
	cardRef: (node: HTMLElement | null) => void;
}) {
	const left = index % 2 === 0;
	return (
		<section
			ref={sectionRef}
			id={product.id}
			className="relative flex min-h-[95svh] items-center px-4 py-24 sm:px-12 lg:px-26"
		>
			{/* Without the 3D route, a plain line links the stops. */}
			{flat && (
				<>
					<span
						aria-hidden
						className={`absolute inset-y-0 left-1/2 hidden border-l border-dashed md:block ${
							under ? "border-tertiary/25" : "border-secondary/25"
						}`}
					/>
					<span
						aria-hidden
						className={`absolute top-1/2 left-1/2 hidden h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full md:block ${
							under
								? "bg-tertiary shadow-[0_0_0_6px_rgba(240,247,255,0.15)]"
								: "bg-secondary shadow-[0_0_0_6px_rgba(58,82,166,0.15)]"
						}`}
					/>
				</>
			)}
			<div
				className={`relative mx-auto flex w-full max-w-6xl justify-center ${
					left ? "md:justify-start" : "md:justify-end"
				}`}
			>
				<MotionContainer
					viewportMargin="-12%"
					className="w-full max-w-md md:w-[20rem] lg:w-[25rem] xl:w-[28rem]"
				>
					<MotionItem>
						<ProductCard
							product={product}
							index={index}
							under={under}
							mirror={!left}
							cardRef={cardRef}
						/>
					</MotionItem>
				</MotionContainer>
			</div>
		</section>
	);
}

export default function ProductsExperience() {
	const content = useSiteContent();
	const products = content.products.items;
	const page = content.productsPage;
	// Stops follow the product list: their heights on the iceberg and numbers.
	const HEIGHTS = useMemo(
		() => stationHeights(products.length),
		[products.length],
	);
	const logos = useMemo(() => products.map((p) => p.logo.src), [products]);
	const [mode, setMode] = useState<Mode>("pending");
	const [ready, setReady] = useState(false);
	const rootRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const outroRef = useRef<HTMLElement>(null);
	const sectionRefs = useRef<(HTMLElement | null)[]>([]);
	const cardRefs = useRef<(HTMLElement | null)[]>([]);
	const sceneRef = useRef<IcebergScene | null>(null);
	const lenisRef = useRef<Lenis | null>(null);

	useEffect(
		() =>
			onLenisChange((lenis) => {
				lenisRef.current = lenis;
			}),
		[],
	);

	const scrollToY = useCallback((top: number) => {
		if (lenisRef.current) lenisRef.current.scrollTo(top);
		else {
			window.scrollTo({
				top,
				behavior: prefersReducedMotion() ? "auto" : "smooth",
			});
		}
	}, []);

	// Scroll positions where each card is centred, plus where its marker should
	// land on screen. The scene keyframes its camera on these.
	const measure = useCallback(() => {
		const width = window.innerWidth;
		const height = window.innerHeight;
		const scrollY = window.scrollY;
		const stacked = width < 768;
		const gap = Math.min(32, width * 0.025);
		let previous = 0;
		const stations: StopLayout[] = products.map((_, index) => {
			const section = sectionRefs.current[index];
			const card = cardRefs.current[index];
			if (!section) {
				previous += height;
				return { scroll: previous, nodeX: null };
			}
			const box = section.getBoundingClientRect();
			const scroll = Math.max(
				previous + 1,
				box.top + scrollY + box.height / 2 - height / 2,
			);
			previous = scroll;
			let nodeX: number | null = null;
			if (!stacked && card) {
				const edge = card.getBoundingClientRect();
				nodeX =
					index % 2 === 0
						? (edge.right + gap) / width
						: (edge.left - gap) / width;
			}
			return { scroll, nodeX };
		});
		const outro = outroRef.current?.getBoundingClientRect();
		const outroScroll = outro
			? Math.max(
					previous + 1,
					outro.top + scrollY + outro.height / 2 - height / 2,
				)
			: previous + height;
		const layout: ExperienceLayout = { width, height, stations, outroScroll };
		sceneRef.current?.setLayout(layout);
	}, [products]);

	// Re-measure whenever the page reflows.
	useEffect(() => {
		const root = rootRef.current;
		if (!root) return;
		let frame = 0;
		const schedule = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(measure);
		};
		measure();
		const observer = new ResizeObserver(schedule);
		observer.observe(root);
		// Phones resize the window whenever the address bar slides in or out.
		// The cards barely move, so only a real resize triggers a re-measure.
		const touch = globalThis.matchMedia?.("(pointer: coarse)").matches;
		let lastWidth = window.innerWidth;
		let lastHeight = window.innerHeight;
		const onResize = () => {
			const width = window.innerWidth;
			const height = window.innerHeight;
			if (touch && width === lastWidth && Math.abs(height - lastHeight) < 160) {
				return;
			}
			lastWidth = width;
			lastHeight = height;
			schedule();
		};
		window.addEventListener("resize", onResize);
		document.fonts?.ready.then(schedule).catch(() => {});
		return () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
			window.removeEventListener("resize", onResize);
		};
	}, [measure]);

	// Load the scene once the page has painted.
	useEffect(() => {
		const nav = navigator as Navigator & {
			connection?: { saveData?: boolean };
		};
		if (
			typeof WebGLRenderingContext === "undefined" ||
			nav.connection?.saveData
		) {
			setMode("flat");
			return;
		}

		let cancelled = false;
		let scene: IcebergScene | null = null;
		const boot = () => {
			import("./iceberg-scene")
				.then(({ createIcebergScene }) => {
					const canvas = canvasRef.current;
					if (cancelled || !canvas) return;
					try {
						scene = createIcebergScene(canvas, {
							heights: HEIGHTS,
							logos,
							reducedMotion: prefersReducedMotion(),
							lowEnd: isLowEndDevice(),
							onReady: () => setReady(true),
							onContextLost: () => {
								scene?.dispose();
								sceneRef.current = null;
								setMode("flat");
							},
						});
					} catch {
						setMode("flat");
						return;
					}
					sceneRef.current = scene;
					setMode("3d");
					measure();
				})
				.catch(() => {
					if (!cancelled) setMode("flat");
				});
		};

		const idle = "requestIdleCallback" in window;
		const handle = idle
			? window.requestIdleCallback(boot, { timeout: 900 })
			: window.setTimeout(boot, 150);
		return () => {
			cancelled = true;
			if (idle) window.cancelIdleCallback(handle);
			else window.clearTimeout(handle);
			scene?.dispose();
			sceneRef.current = null;
		};
	}, [measure, HEIGHTS, logos]);

	// Stop drawing once the footer covers the scene.
	useEffect(() => {
		const root = rootRef.current;
		if (!root || mode !== "3d") return;
		const observer = new IntersectionObserver(([entry]) => {
			sceneRef.current?.setActive(entry.isIntersecting);
		});
		observer.observe(root);
		return () => observer.disconnect();
	}, [mode]);

	const flat = mode === "flat";
	// With a single product every stop is above the water.
	const underIndex = HEIGHTS.findIndex((y) => y < 0);
	const firstUnder = underIndex === -1 ? products.length : underIndex;
	const skyStops = products.slice(0, firstUnder);
	const seaStops = products.slice(firstUnder);

	const renderStop = (product: Product, index: number) => (
		<ProductStop
			key={product.id}
			product={product}
			index={index}
			under={HEIGHTS[index] < 0}
			flat={flat}
			sectionRef={(node) => {
				sectionRefs.current[index] = node;
			}}
			cardRef={(node) => {
				cardRefs.current[index] = node;
			}}
		/>
	);

	return (
		<div ref={rootRef} className="relative">
			{mode !== "flat" && (
				<canvas
					ref={canvasRef}
					aria-hidden
					className={`pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh w-full transition-opacity duration-1000 ease-out ${
						ready ? "opacity-100" : "opacity-0"
					}`}
				/>
			)}

			{/* Sky: the title above the summit and the stops above the water */}
			<div className="relative">
				<div
					aria-hidden
					className="absolute inset-0 -z-20"
					style={{ background: SKY_GRADIENT }}
				/>
				<section className="relative flex min-h-svh flex-col items-center px-4 pt-24 text-center sm:px-12 sm:pt-28">
					<MotionContainer staggerDelay={0.08} viewportMargin="0px">
						<SectionHeader
							as="h1"
							title={page.heroHeading}
							description={page.heroDescription}
						/>
						<MotionItem className="mt-8 flex flex-col items-center gap-3 text-secondary/60">
							<span className="text-[11px] uppercase tracking-[0.22em]">
								{page.scrollPrompt}
							</span>
							<span
								aria-hidden
								className="relative block h-12 w-px overflow-hidden bg-secondary/15"
							>
								<span className="dive-cue absolute inset-x-0 top-0 block h-1/2 bg-secondary" />
							</span>
						</MotionItem>
					</MotionContainer>
				</section>
				{skyStops.map((product, index) => renderStop(product, index))}
			</div>

			{/* Sea: everything below the waterline, down past the tip */}
			<div className="relative">
				<div
					aria-hidden
					className="absolute inset-0 -z-20"
					style={{ background: SEA_GRADIENT }}
				/>
				<svg
					aria-hidden="true"
					viewBox="0 0 1440 48"
					preserveAspectRatio="none"
					className="absolute inset-x-0 -top-12 -z-20 h-12 w-full"
				>
					<path
						d="M0 26 C 180 8, 360 8, 540 26 S 900 44, 1080 26 S 1350 8, 1440 20 V48 H0 Z"
						fill="#7593d9"
					/>
				</svg>
				{seaStops.map((product, index) =>
					renderStop(product, index + firstUnder),
				)}

				<section
					ref={outroRef}
					className="relative flex min-h-[110svh] flex-col items-center justify-center px-4 pt-40 pb-32 text-center text-tertiary sm:px-12"
				>
					<MotionContainer className="mx-auto max-w-2xl" viewportMargin="-60px">
						<MotionItem>
							<h2 className="text-3xl leading-[1.1] tracking-tight text-balance sm:text-4xl lg:text-5xl">
								{page.closingHeading}
							</h2>
						</MotionItem>
						<MotionItem>
							<p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-pretty text-tertiary/70 sm:text-lg">
								{page.closingDescription}
							</p>
						</MotionItem>
						<MotionItem className="mt-9 flex flex-wrap items-center justify-center gap-3">
							{page.closingButton.visible && (
								<a
									href={page.closingButton.href}
									className="group/cta inline-flex items-center gap-1.5 rounded-full bg-tertiary px-6 py-3 text-sm font-medium text-secondary transition-colors hover:bg-white"
								>
									{page.closingButton.label}
									<ArrowUpRight
										className="h-4 w-4 transition-transform group-hover/cta:-translate-y-0.5 group-hover/cta:translate-x-0.5 motion-reduce:transition-none"
										strokeWidth={1.75}
									/>
								</a>
							)}
							<button
								type="button"
								onClick={() => scrollToY(0)}
								className="inline-flex items-center gap-1.5 rounded-full border border-tertiary/25 px-6 py-3 text-sm font-medium text-tertiary transition-colors hover:bg-tertiary/10"
							>
								<ArrowUp className="h-4 w-4" strokeWidth={1.75} />
								{page.backToTopLabel}
							</button>
						</MotionItem>
					</MotionContainer>
				</section>
			</div>
		</div>
	);
}
