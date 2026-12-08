import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Fragment, type JSX } from "react";
import { JsonLd } from "@/components/JsonLd";
import { RichText } from "@/components/RichText";
import { PageSEO } from "@/components/SEO";
import type { LegalContent } from "@/lib/cms/schema";

const SITE = "https://www.iskolar.io";

const textClass = "text-xs sm:text-[11px] xl:text-sm";
const listClass = "list-disc pl-5 text-xs sm:text-[11px] xl:text-sm space-y-1";

/** "June 7, 2026" for "2026-06-07", read as a calendar date in any time zone. */
export function formatLegalDate(isoDate: string): string {
	const [year, month, day] = isoDate.split("-").map(Number);
	return new Intl.DateTimeFormat("en-US", {
		year: "numeric",
		month: "long",
		day: "numeric",
		timeZone: "UTC",
	}).format(new Date(Date.UTC(year, month - 1, day)));
}

/** "a" for the first subsection, "b" for the second, and so on. */
const letter = (index: number) => String.fromCharCode(97 + (index % 26));

/**
 * Privacy Policy and Terms, rendered from the CMS. Sections and subsections
 * are numbered here ("1.", "(a)"), so reordering them never leaves gaps.
 */
export function LegalDocument({
	document,
	canonicalPath,
}: {
	document: LegalContent;
	canonicalPath: string;
}): JSX.Element {
	const contactNumber = document.sections.length + 1;

	return (
		<>
			<PageSEO seo={document.seo} canonicalPath={canonicalPath} />
			<JsonLd
				data={{
					"@context": "https://schema.org",
					"@type": "WebPage",
					name: document.title,
					url: `${SITE}${canonicalPath}`,
					dateModified: document.lastUpdated,
					isPartOf: {
						"@type": "WebSite",
						name: "iSkolar",
						url: SITE,
					},
				}}
			/>

			<div
				className="min-h-screen flex items-center justify-center px-6 py-12"
				style={{
					backgroundImage: "url('/background.jpg')",
					backgroundSize: "cover",
					backgroundPosition: "center",
					backgroundRepeat: "no-repeat",
				}}
			>
				<div className="w-full max-w-3xl">
					<motion.div
						className="rounded-xl py-6 px-8 md:py-8 md:px-10 shadow-[1px_1px_4px_1px_rgba(96,126,242,0.5)] bg-[#F0F7FF] w-full"
						initial={{ opacity: 0, x: -20 }}
						animate={{ opacity: 1, x: 0 }}
						exit={{ opacity: 0, x: 20 }}
						transition={{ duration: 0.3, ease: "easeInOut" }}
					>
						<div className="flex items-center justify-between gap-4 mb-6">
							<button
								type="button"
								onClick={() => window.history.back()}
								className="inline-flex items-center gap-1.5 text-[#8C8C8C] hover:text-secondary text-xs sm:text-[11px] xl:text-sm transition-colors cursor-pointer"
							>
								<ArrowLeft className="w-3.5 h-3.5" />
								{document.backLinkLabel}
							</button>
						</div>

						<div className="space-y-4 text-primary">
							<div className="space-y-1">
								<h1 className="text-lg sm:text-xl xl:text-2xl 2xl:text-3xl text-[#3F58B2]">
									{document.title}
								</h1>
								<p className="text-[11px] sm:text-xs xl:text-sm text-[#8C8C8C]">
									{document.intro}
								</p>
								<p className="text-[11px] sm:text-xs xl:text-sm text-[#8C8C8C]">
									Last updated: {formatLegalDate(document.lastUpdated)}.
								</p>
							</div>

							<div className="rounded-lg border border-[#C4CBD5] bg-white/60 px-5 py-4 max-h-[60vh] overflow-auto">
								{document.sections.map((section, index) => (
									<Fragment key={section.id}>
										<section className="space-y-3">
											<h2 className="text-sm sm:text-base xl:text-lg font-semibold text-[#3F58B2]">
												{index + 1}. {section.heading}
											</h2>
											<RichText
												source={section.body}
												paragraphClassName={textClass}
												listClassName={listClass}
											/>
											{section.subsections.map((subsection, subIndex) => (
												<div key={subsection.id} className="space-y-2">
													<h3 className="text-xs sm:text-[11px] xl:text-sm font-semibold">
														({letter(subIndex)}) {subsection.heading}
													</h3>
													<RichText
														source={subsection.body}
														paragraphClassName={textClass}
														listClassName={listClass}
													/>
												</div>
											))}
										</section>
										<hr className="my-4 border-[#C4CBD5]" />
									</Fragment>
								))}

								<section className="space-y-2">
									<h2 className="text-sm sm:text-base xl:text-lg font-semibold text-[#3F58B2]">
										{contactNumber}. {document.contactHeading}
									</h2>
									<p className={textClass}>{document.contactText}</p>
									<p className={`${textClass} font-medium`}>
										{document.contactEmail}
									</p>
								</section>
							</div>
						</div>
					</motion.div>
				</div>
			</div>
		</>
	);
}
