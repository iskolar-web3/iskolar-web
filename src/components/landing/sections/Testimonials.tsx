import { useReducedMotion } from "framer-motion";
import {
	ChevronLeft,
	ChevronRight,
	ExternalLink,
	Info,
	Linkedin,
	Loader2,
} from "lucide-react";
import type { KeyboardEvent } from "react";
import { useEffect, useRef, useState } from "react";
import {
	cardHoverLift,
	MotionContainer,
	MotionItem,
} from "@/components/landing/MotionContainer";
import { SectionHeader } from "@/components/landing/SectionHeader";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { linkedInEmbedUrl } from "@/lib/cms/derive";
import { useSiteContent } from "@/lib/cms/queries";

type Testimonial = {
	id: string;
	quote: string;
	name: string;
	role: string;
	// When present, the card opens a modal with the embedded LinkedIn post.
	postUrl?: string;
	embedUrl?: string;
};

// Outline of a single large quotation mark: a soft rounded body whose bottom
// left sweeps down into a tapered tail. Drawn in 0..1 bounding-box units
// (designed on a 340 x 440 canvas, 72px corner radius) so it scales with the card.
const QUOTE_SHAPE_ID = "scholar-quote-shape";
const QUOTE_SHAPE_PATH =
	"M0.2118 0 H0.7882 A0.2118 0.1636 0 0 1 1 0.1636 V0.6318 A0.2118 0.1636 0 0 1 0.7882 0.7955 H0.4412 C0.2824 0.7955 0.2176 0.8818 0.0824 1 C0.0294 0.9318 0 0.8182 0 0.6818 V0.1636 A0.2118 0.1636 0 0 1 0.2118 0 Z";

// The public post link for a testimonial. Falls back to deriving it from the
// embed URL so cards without an explicit postUrl still have a working link
// when the iframe preview is blocked (ad blockers, Brave Shields, etc.).
function postLinkFor(item: Testimonial): string | undefined {
	if (item.postUrl) return item.postUrl;
	if (item.embedUrl)
		return item.embedUrl.replace("/embed/feed/update/", "/feed/update/");
	return undefined;
}

export function Testimonials() {
	const { stories } = useSiteContent().home;
	// Quotes come from each scholar's public LinkedIn post; the embed is worked
	// out from the post link.
	const testimonials: Testimonial[] = stories.items.map((story) => ({
		id: story.id,
		quote: story.quote,
		name: story.name,
		role: story.role,
		postUrl: story.postUrl || undefined,
		embedUrl: linkedInEmbedUrl(story.postUrl),
	}));
	const reduce = useReducedMotion();
	const lift = reduce ? {} : cardHoverLift;
	const scrollerRef = useRef<HTMLDivElement>(null);
	const [active, setActive] = useState<Testimonial | null>(null);
	// The embed iframe is frequently blocked by ad blockers / Brave Shields.
	// Track its load so we can fall back to a plain link instead of a blank modal.
	const [embedStatus, setEmbedStatus] = useState<
		"loading" | "loaded" | "failed"
	>("loading");

	const openPost = (item: Testimonial) => {
		setEmbedStatus("loading");
		setActive(item);
	};

	// If the iframe has not loaded within a few seconds it was almost certainly
	// blocked, so surface the fallback rather than leaving an empty dialog.
	useEffect(() => {
		if (!active) return;
		const timer = setTimeout(() => {
			setEmbedStatus((status) => (status === "loaded" ? status : "failed"));
		}, 5000);
		return () => clearTimeout(timer);
	}, [active]);

	const scrollByCards = (dir: number) => {
		scrollerRef.current?.scrollBy({ left: dir * 360, behavior: "smooth" });
	};

	return (
		<section
			id="testimonials"
			className="relative overflow-hidden py-24 lg:py-36 px-4 sm:px-12 lg:px-26"
		>
			{/* Shared clip shape for the quote-mark cards (bounding-box units). */}
			<svg
				aria-hidden="true"
				focusable="false"
				width="0"
				height="0"
				className="absolute"
			>
				<defs>
					<clipPath id={QUOTE_SHAPE_ID} clipPathUnits="objectBoundingBox">
						<path d={QUOTE_SHAPE_PATH} />
					</clipPath>
				</defs>
			</svg>

			<MotionContainer
				className="relative z-30 mx-auto max-w-6xl"
				viewportMargin="-50px"
			>
				<SectionHeader
					eyebrow={stories.eyebrow}
					title={stories.heading}
					className="mb-12 lg:mb-16"
				/>
			</MotionContainer>

			{/* Horizontal scroll carousel */}
			<div className="relative z-30 mx-auto max-w-6xl">
				{/* Edge fades to hint there is more to scroll */}
				<div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-8 sm:w-16 bg-linear-to-r from-background to-transparent" />
				<div className="pointer-events-none absolute inset-y-0 right-0 z-20 w-8 sm:w-16 bg-linear-to-l from-background to-transparent" />

				{/* Desktop arrow controls */}
				<button
					type="button"
					onClick={() => scrollByCards(-1)}
					aria-label="Previous testimonials"
					className="hidden md:grid place-items-center absolute left-2 top-1/2 -translate-y-1/2 z-30 size-10 rounded-full bg-card border border-secondary/20 text-secondary shadow-md transition-colors hover:bg-secondary hover:text-tertiary"
				>
					<ChevronLeft className="w-5 h-5" />
				</button>
				<button
					type="button"
					onClick={() => scrollByCards(1)}
					aria-label="Next testimonials"
					className="hidden md:grid place-items-center absolute right-2 top-1/2 -translate-y-1/2 z-30 size-10 rounded-full bg-card border border-secondary/20 text-secondary shadow-md transition-colors hover:bg-secondary hover:text-tertiary"
				>
					<ChevronRight className="w-5 h-5" />
				</button>

				<div
					ref={scrollerRef}
					className="no-scrollbar flex gap-5 overflow-x-auto snap-x snap-mandatory pt-2 pb-6"
				>
					{testimonials.map((item) => {
						const hasPost = Boolean(item.embedUrl);
						return (
							<MotionItem
								key={item.id}
								{...lift}
								onClick={hasPost ? () => openPost(item) : undefined}
								role={hasPost ? "button" : undefined}
								tabIndex={hasPost ? 0 : undefined}
								onKeyDown={
									hasPost
										? (e: KeyboardEvent) => {
												if (e.key === "Enter" || e.key === " ") {
													e.preventDefault();
													openPost(item);
												}
											}
										: undefined
								}
								className={`group relative flex flex-col shrink-0 w-[290px] sm:w-[340px] snap-start px-8 pt-10 pb-[7.5rem] drop-shadow-[0_16px_20px_rgba(58,82,166,0.16)] will-change-transform${
									hasPost ? " cursor-pointer outline-none" : ""
								}`}
								initial={reduce ? "visible" : "hidden"}
								whileInView="visible"
								viewport={{ once: true, margin: "-40px" }}
								variants={{
									hidden: { opacity: 0, y: 24 },
									visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
								}}
							>
								{/* The card itself is the quotation mark: a filled, clipped
									    shape with a matching outline, content sits above it. */}
								<div
									aria-hidden="true"
									className="ruled-paper pointer-events-none absolute inset-0 bg-card"
									style={{ clipPath: `url(#${QUOTE_SHAPE_ID})` }}
								/>
								<svg
									aria-hidden="true"
									focusable="false"
									viewBox="0 0 1 1"
									preserveAspectRatio="none"
									className="pointer-events-none absolute inset-0 size-full overflow-visible"
								>
									<path
										d={QUOTE_SHAPE_PATH}
										fill="none"
										vectorEffect="non-scaling-stroke"
										strokeLinejoin="round"
										className={`stroke-secondary/15 stroke-1 transition-colors group-hover:stroke-secondary/30${
											hasPost
												? " group-focus-visible:stroke-secondary/70 group-focus-visible:stroke-2"
												: ""
										}`}
									/>
								</svg>

								<p className="relative text-[15px] text-secondary leading-relaxed grow">
									{item.quote}
								</p>

								<div className="relative border-t border-secondary/10 mt-6 pt-5 flex items-center justify-between gap-3">
									<p className="text-secondary leading-tight truncate">
										{item.name}
									</p>
									{hasPost && (
										<span className="inline-flex items-center gap-1.5 shrink-0 text-xs text-secondary/60 transition-colors group-hover:text-secondary">
											<Linkedin className="w-3.5 h-3.5" strokeWidth={1.75} />
											View post
										</span>
									)}
								</div>
							</MotionItem>
						);
					})}
				</div>
			</div>

			<p className="relative z-30 mx-auto mt-2 flex max-w-6xl items-center justify-center gap-2 text-center text-xs text-secondary/60">
				<Info className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
				{stories.adBlockerNote}
			</p>

			{/* Embedded LinkedIn post modal */}
			<Dialog
				open={Boolean(active)}
				onOpenChange={(open) => !open && setActive(null)}
			>
				<DialogContent className="max-w-[540px] gap-0 overflow-hidden p-0">
					<DialogTitle className="sr-only">
						{active ? `${active.name} on LinkedIn` : "LinkedIn post"}
					</DialogTitle>
					<DialogDescription className="sr-only">
						{active
							? `Scholar story from ${active.name}${active.role ? `, ${active.role}` : ""}.`
							: "LinkedIn post preview."}
					</DialogDescription>

					{active &&
						(embedStatus === "failed" ? (
							// The preview was blocked. Show the quote plus a working link so
							// the reader still reaches the post on LinkedIn.
							<div className="flex flex-col items-center gap-5 px-8 py-12 text-center">
								<div className="grid size-14 place-items-center rounded-full bg-secondary/10 text-secondary">
									<Linkedin className="h-6 w-6" strokeWidth={1.75} />
								</div>
								<p className="text-[15px] leading-relaxed text-secondary">
									"{active.quote}"
								</p>
								<div>
									<p className="text-secondary">{active.name}</p>
									{active.role && (
										<p className="text-sm text-secondary/60">{active.role}</p>
									)}
								</div>
								<p className="text-sm text-secondary/55">
									It looks like an ad blocker may be stopping this preview from
									loading. Try turning it off for this site, or just read the
									full post on LinkedIn.
								</p>
								{postLinkFor(active) && (
									<a
										href={postLinkFor(active)}
										target="_blank"
										rel="noreferrer"
										className="inline-flex items-center gap-2 rounded-full bg-secondary px-5 py-2.5 text-sm text-tertiary transition-colors hover:bg-secondary/90"
									>
										View post on LinkedIn
										<ExternalLink className="h-4 w-4" strokeWidth={1.75} />
									</a>
								)}
							</div>
						) : (
							<div className="relative">
								{embedStatus === "loading" && (
									<div className="absolute inset-0 z-10 grid place-items-center bg-card text-secondary/60">
										<Loader2
											className="h-6 w-6 animate-spin"
											strokeWidth={1.75}
										/>
									</div>
								)}
								<iframe
									key={active.embedUrl}
									title={`${active.name} on LinkedIn`}
									src={active.embedUrl}
									className="h-[70vh] max-h-[946px] w-full border-0"
									allowFullScreen
									onLoad={(e) => {
										// A real LinkedIn frame is cross-origin, so its document is
										// unreadable. If we *can* read it, the request was blocked
										// (ad blocker / Brave Shields) and we landed on about:blank.
										try {
											setEmbedStatus(
												e.currentTarget.contentDocument == null
													? "loaded"
													: "failed",
											);
										} catch {
											setEmbedStatus("loaded");
										}
									}}
									onError={() => setEmbedStatus("failed")}
								/>
								{postLinkFor(active) && (
									<a
										href={postLinkFor(active)}
										target="_blank"
										rel="noreferrer"
										className="flex items-center justify-center gap-2 border-t border-secondary/10 bg-card py-3 text-sm text-secondary/70 transition-colors hover:text-secondary"
									>
										View post on LinkedIn
										<ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
									</a>
								)}
							</div>
						))}
				</DialogContent>
			</Dialog>
		</section>
	);
}
