import { useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import {
	cardHoverLift,
	MotionContainer,
	MotionItem,
} from "@/components/landing/MotionContainer";
import { SectionHeader } from "@/components/landing/SectionHeader";
import { useSiteContent } from "@/lib/cms/queries";

export function Spotlight() {
	const { press } = useSiteContent().home;
	const reduce = useReducedMotion();
	const lift = reduce ? {} : cardHoverLift;

	return (
		<section
			id="in-the-news"
			className="relative py-24 lg:py-36 px-4 sm:px-12 lg:px-26"
		>
			<MotionContainer
				className="relative z-30 mx-auto max-w-6xl"
				viewportMargin="-50px"
				staggerDelay={0.1}
			>
				<SectionHeader
					title={press.heading}
					className="mb-14 lg:mb-20"
				/>

				{/* Coverage cards */}
				<div className="flex flex-wrap justify-center gap-4">
					{press.items.map((item) => (
						<MotionItem
							key={item.id}
							{...lift}
							className="flex w-full will-change-transform sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]"
						>
							<a
								href={item.href}
								target="_blank"
								rel="noopener noreferrer"
								className="group flex h-full w-full flex-col rounded-3xl border border-secondary/10 bg-card/80 p-2 backdrop-blur outline-none transition-colors hover:border-secondary/25 focus-visible:ring-2 focus-visible:ring-secondary/40"
							>
								<div className="relative aspect-1200/630 overflow-hidden rounded-[1.25rem] bg-secondary/5">
									<img
										src={item.image.src}
										alt={item.image.alt}
										loading="lazy"
										className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
									/>
								</div>

								<div className="flex grow flex-col px-3 pt-4 pb-3">
									<span className="text-[11px] font-medium uppercase tracking-[0.16em] text-secondary/50">
										{item.outlet}
									</span>
									<h3 className="mt-2 line-clamp-3 min-h-[4.125em] text-sm font-medium text-secondary leading-snug text-pretty">
										{item.headline}
									</h3>
									<span className="mt-auto inline-flex items-center gap-1 pt-5 text-xs text-secondary/60 transition-colors group-hover:text-secondary">
										{item.linkLabel}
										<ArrowUpRight
											className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none"
											strokeWidth={1.75}
										/>
									</span>
								</div>
							</a>
						</MotionItem>
					))}
				</div>
			</MotionContainer>
		</section>
	);
}
