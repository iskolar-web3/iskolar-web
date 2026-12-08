import { MotionContainer } from "@/components/landing/MotionContainer"
import { useSiteContent } from "@/lib/cms/queries"

export default function CompanyOverviewSection() {
  const { overview } = useSiteContent().about
  return (
    <section id="company-overview" className="py-36 text-secondary w-full overflow-hidden">
      <MotionContainer>
        <div className="px-4 sm:px-12 lg:px-26 relative z-26">
          <h2 className="text-4xl md:text-5xl mb-12 text-center text-secondary">
            {overview.heading}
          </h2>

          <div className="grid md:grid-cols-2 gap-8 items-stretch">
            {/* Column 1: logo + description */}
            <div className="bg-background backdrop-blur-sm border border-secondary/10 rounded-2xl p-8 shadow-md flex flex-col items-center justify-center text-center">
              <div className="w-full flex items-center justify-center mb-6">
                <img src={overview.logo.src} alt="" className="w-38 h-38 object-cover" />
              </div>
              <p className="text-lg leading-relaxed text-secondary/80">
                {overview.intro}
              </p>
            </div>

            {/* Column 2: two rows — Who We Are / What We Do */}
            <div className="grid gap-8 md:grid-rows-2">
              <div className="bg-background backdrop-blur-sm border border-secondary/10 rounded-2xl p-8 shadow-md">
                <h3 className="text-2xl mb-4 text-secondary">{overview.whoWeAre.heading}</h3>
                <p className="text-secondary/80 leading-relaxed">
                  {overview.whoWeAre.text}
                </p>
              </div>

              <div className="bg-background backdrop-blur-sm border border-secondary/10 rounded-2xl p-8 shadow-md">
                <h3 className="text-2xl mb-4 text-secondary">{overview.whatWeDo.heading}</h3>
                <p className="text-secondary/80 leading-relaxed">
                  {overview.whatWeDo.text}
                </p>
              </div>
            </div>
          </div>
        </div>
      </MotionContainer>
    </section>
  )
}
