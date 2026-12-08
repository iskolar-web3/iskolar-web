import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import {
	MotionContainer,
	MotionItem,
} from "@/components/landing/MotionContainer";
import { SectionHeader } from "@/components/landing/SectionHeader";
import {
	BLUE_TINT,
	isExternalHref,
	logoFilter,
	type PartnerTierWithPartners,
	partnerTiers,
} from "@/lib/cms/derive";
import { useSiteContent } from "@/lib/cms/queries";

const cardClass =
	"group flex h-full flex-col rounded-3xl border border-secondary/10 bg-card/80 p-2 backdrop-blur outline-none transition-colors hover:border-secondary/25 focus-visible:ring-2 focus-visible:ring-secondary/40";

// The card links to the tier's page when it has one, like the About page
// partnerships list; site paths use the router, other links open normally.
function TierCard({
	tier,
	children,
}: {
	tier: PartnerTierWithPartners;
	children: React.ReactNode;
}) {
	const label = `Learn more about our ${tier.title}`;
	if (!tier.href) return <div className={cardClass}>{children}</div>;
	if (isExternalHref(tier.href) || !tier.href.startsWith("/")) {
		return (
			<a
				href={tier.href}
				aria-label={label}
				className={cardClass}
				{...(isExternalHref(tier.href) && {
					target: "_blank",
					rel: "noopener noreferrer",
				})}
			>
				{children}
			</a>
		);
	}
	const [path, hash] = tier.href.split("#");
	return (
		<Link to={path as "/"} hash={hash} aria-label={label} className={cardClass}>
			{children}
		</Link>
	);
}

export function Ecosystem() {
	const content = useSiteContent();
	const { ecosystem } = content.home;
	const tiers = partnerTiers(content);
	const featured = tiers.filter((tier) => tier.style === "featured");
	const cards = tiers.filter((tier) => tier.style !== "featured");
	const [knowMorePath, knowMoreHash] = ecosystem.knowMore.href.split("#");

	return (
		<section
			id="ecosystem"
			className="relative py-24 lg:py-36 px-4 sm:px-12 lg:px-26"
		>
			<MotionContainer
				className="relative z-30 mx-auto max-w-6xl"
				viewportMargin="-50px"
				staggerDelay={0.12}
			>
				<div className="mb-14 lg:mb-20 flex flex-col items-center gap-6 text-center">
					<SectionHeader
						align="center"
						eyebrow={ecosystem.eyebrow}
						title={ecosystem.heading}
					/>
					{ecosystem.knowMore.visible && (
					<MotionItem>
						<Link
							to={(knowMorePath || "/") as "/"}
							hash={knowMoreHash}
							className="group inline-flex items-center gap-1.5 rounded-full border border-secondary/20 bg-card/70 px-4 py-2 text-sm font-medium text-secondary backdrop-blur transition-colors hover:border-secondary/40"
						>
							{ecosystem.knowMore.label}
							<ArrowUpRight
								className="w-4 h-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none"
								strokeWidth={1.75}
							/>
						</Link>
					</MotionItem>
					)}
				</div>

				<div className="grid gap-4 lg:grid-cols-3">
					{/* Featured tier (global partners): full width card, not linked (they are not on the About page) */}
					{featured.map((tier) => (
					<MotionItem key={tier.id} className="lg:col-span-3">
						<div className="flex h-full flex-col rounded-3xl border border-secondary/10 bg-card/80 p-2 backdrop-blur lg:flex-row">
							<ul className="flex flex-1 flex-wrap items-center justify-center gap-x-4 gap-y-6 rounded-[1.25rem] bg-linear-to-br from-secondary/[0.06] to-transparent px-6 py-8 sm:gap-x-12 lg:min-h-40 lg:grid lg:grid-cols-3 lg:place-items-center lg:gap-x-8 lg:gap-y-8">
								{tier.partners.map((partner) => (
									<li
										key={partner.id}
										title={partner.name}
										className="flex items-center gap-2.5 text-secondary/80"
									>
										{partner.wordmark ? (
											<img
												src={partner.logo.src}
												alt={partner.logo.alt}
												loading="lazy"
												style={{ filter: BLUE_TINT }}
												className="h-5 w-auto object-contain sm:h-7"
											/>
										) : (
											<>
												<img
													src={partner.logo.src}
													alt=""
													aria-hidden
													loading="lazy"
													style={{ filter: BLUE_TINT }}
													className="h-6 w-6 object-contain sm:h-9 sm:w-9"
												/>
												<span className="text-lg sm:text-2xl">
													{partner.name}
												</span>
											</>
										)}
									</li>
								))}
							</ul>
							<div className="px-4 pt-5 pb-4 lg:flex lg:w-[34%] lg:flex-col lg:justify-center lg:pt-4">
								<h3 className="text-xs font-medium uppercase tracking-[0.16em] text-secondary">
									{tier.title}
								</h3>
								<p className="mt-2 text-sm text-secondary/60 leading-relaxed text-pretty">
									{tier.description}
								</p>
							</div>
						</div>
					</MotionItem>
					))}

					{/* One card per partner group */}
					{cards.map((group) => (
						<MotionItem key={group.id}>
							<TierCard tier={group}>
								<div
									className={`rounded-[1.25rem] bg-linear-to-br from-secondary/[0.06] to-transparent px-6 py-8 lg:h-80 ${
										group.style === "grid"
											? "grid grid-cols-3 place-items-center gap-x-4 gap-y-4"
											: "flex flex-col items-center justify-center gap-y-8"
									}`}
								>
									{group.partners.map((partner) => (
										<img
											key={partner.id}
											src={partner.logo.src}
											alt={partner.logo.alt}
											loading="lazy"
											style={{ filter: logoFilter(partner) }}
											className={`object-contain transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none ${
												group.style === "grid"
													? "h-12 w-full max-w-20"
													: "h-20 w-full max-w-72"
											}`}
										/>
									))}
								</div>
								<div className="px-4 pt-5 pb-4">
									<h3 className="text-xs font-medium uppercase tracking-[0.16em] text-secondary">
										{group.title}
									</h3>
									<p className="mt-2 text-sm text-secondary/60 leading-relaxed text-pretty">
										{group.description}
									</p>
								</div>
							</TierCard>
						</MotionItem>
					))}
				</div>
			</MotionContainer>
		</section>
	);
}
