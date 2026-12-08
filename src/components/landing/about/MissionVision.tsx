import { MotionContainer } from "@/components/landing/MotionContainer"
import { Target, Globe, Eye } from "lucide-react"
import { useSiteContent } from "@/lib/cms/queries"

export default function MissionVisionSection() {
  const { missionVision, sdgs } = useSiteContent().about
  return (
    <section id="mission-vision" className="py-36 text-secondary w-full overflow-hidden">
      <MotionContainer>
        <div className="px-4 sm:px-12 lg:px-26 relative z-26">
          <h2 className="text-4xl md:text-5xl mb-12 text-center text-secondary">
            {missionVision.heading}
          </h2>
          
          <div className="grid md:grid-cols-2 gap-8">
            {/* Vision */}
            <div className="bg-background backdrop-blur-sm border border-secondary/10 rounded-2xl p-8 shadow-md flex flex-col items-center text-center">
              <div className="w-16 h-16 flex items-center justify-center mb-4">
                <Eye className="w-12 h-12 text-secondary" />
              </div>
              <h3 className="text-2xl mb-4 text-secondary">{missionVision.vision.heading}</h3>
              <p className="text-lg text-secondary/80 leading-relaxed">
                {missionVision.vision.text}
              </p>
            </div>

            {/* Mission */}
            <div className="bg-background backdrop-blur-sm border border-secondary/10 rounded-2xl p-8 shadow-md flex flex-col items-center text-center">
              <div className="w-16 h-16 flex items-center justify-center mb-4">
                <Target className="w-12 h-12 text-secondary" />
              </div>
              <h3 className="text-2xl mb-4 text-secondary">{missionVision.mission.heading}</h3>
              <p className="text-lg text-secondary/80 leading-relaxed">
                {missionVision.mission.text}
              </p>
            </div>
          </div>

          {/* SDG Alignment */}
          <div className="mt-12 bg-background backdrop-blur-sm border border-secondary/10 rounded-2xl p-8 shadow-md">
            <div className="flex flex-col items-center text-center mb-8">
              <div className="w-16 h-16 flex items-center justify-center mb-4">
                <Globe className="w-12 h-12 text-secondary" />
              </div>
              <h3 className="text-2xl mb-4 text-secondary">{sdgs.heading}</h3>
              <p className="text-secondary/80 max-w-3xl">
                {sdgs.intro}
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {sdgs.cards.map((card) => (
                <div key={card.id} className="bg-background/30 rounded-xl p-6 border border-secondary/5 flex items-center gap-5">
                  <img
                    src={card.image.src}
                    alt={card.image.alt}
                    className="w-24 h-24 shrink-0 rounded-xl"
                  />
                  <div>
                    <h4 className="text-xl mb-2 text-secondary">{card.title}</h4>
                    <p className="text-secondary/80">
                      {card.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </MotionContainer>
    </section>
  )
}