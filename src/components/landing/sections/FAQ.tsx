import { useState } from "react"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import { MotionContainer, MotionItem } from "@/components/landing/MotionContainer"
import { SectionHeader } from "@/components/landing/SectionHeader"
import { Plus } from "lucide-react"
import { fillAnswer } from "@/lib/cms/derive"
import { useSiteContent } from "@/lib/cms/queries"

interface AccordionItemProps {
  question: string
  answer: string
  isOpen: boolean
  onToggle: () => void
}

function AccordionItem({ question, answer, isOpen, onToggle }: AccordionItemProps) {
  const reduce = useReducedMotion()
  return (
    <MotionItem
      className="border-b border-secondary/10 last:border-b-0"
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.5 }
        }
      }}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="group w-full text-left text-base sm:text-lg font-medium text-secondary py-6 flex items-center justify-between gap-6"
      >
        <span>{question}</span>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors duration-300 ${
            isOpen
              ? "border-secondary bg-secondary text-tertiary"
              : "border-secondary/20 text-secondary group-hover:border-secondary/40"
          }`}
        >
          <Plus
            className={`h-4 w-4 transition-transform duration-300 motion-reduce:transition-none ${
              isOpen ? "rotate-45" : ""
            }`}
            strokeWidth={1.75}
          />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="content"
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <p className="text-secondary/65 leading-relaxed pb-6 pr-14 text-pretty">{answer}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionItem>
  )
}

const GMAIL_COMPOSE_URL = "https://mail.google.com/mail/u/0/#all?compose=new"

export function FAQ() {
  const content = useSiteContent()
  const { faq } = content.home
  const CONTACT_EMAIL = faq.contactEmail
  // "{{availability}}" in an answer follows the product statuses.
  const faqs = faq.items.map((item) => ({
    id: item.id,
    question: item.question,
    answer: fillAnswer(item.answer, content.products.items),
  }))
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [emailCopied, setEmailCopied] = useState(false)

  const handleToggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index)
  }

  const handleEmailClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    navigator.clipboard.writeText(CONTACT_EMAIL)
    setEmailCopied(true)
    setTimeout(() => {
      window.open(GMAIL_COMPOSE_URL, "_blank")
      setEmailCopied(false)
    }, 650)
  }

  return (
    <section id="faqs" className="px-4 sm:px-12 lg:px-26 py-24 lg:py-36">
      <MotionContainer className="relative z-30 mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
        {/* Header and contact, pinned while the list scrolls on desktop */}
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionHeader
            align="left"
            eyebrow={faq.eyebrow}
            title={faq.heading}
          >
            <div className="mt-8">
              <p className="text-secondary/60 mb-2">{faq.contactText}</p>
              <a
                href={GMAIL_COMPOSE_URL}
                onClick={handleEmailClick}
                className="inline-flex items-center font-medium text-secondary underline decoration-secondary/30 underline-offset-4 transition-colors hover:decoration-secondary"
              >
                {emailCopied ? "Email copied!" : `Contact us at ${CONTACT_EMAIL}`}
              </a>
            </div>
          </SectionHeader>
        </div>

        {/* FAQ Accordion */}
        <MotionContainer
          className="rounded-3xl border border-secondary/10 bg-card/80 px-6 sm:px-8 backdrop-blur"
          staggerDelay={0.06}
        >
          {faqs.map((faq, index) => (
            <AccordionItem
              key={faq.id}
              question={faq.question}
              answer={faq.answer}
              isOpen={openIndex === index}
              onToggle={() => handleToggle(index)}
            />
          ))}
        </MotionContainer>
      </MotionContainer>
    </section>
  )
}
