import { useState } from "react"
import { Mail } from "lucide-react"
import { socialIcons } from "@/components/landing/SocialIcon"
import { copyrightText, liveProducts } from "@/lib/cms/derive"
import { useSiteContent } from "@/lib/cms/queries"

const GMAIL_COMPOSE_URL = "https://mail.google.com/mail/u/0/#all?compose=new"

export function Footer() {
  const [emailCopied, setEmailCopied] = useState(false)
  const content = useSiteContent()
  const footer = content.site.footer
  const CONTACT_EMAIL = footer.contactEmail

  // Columns in the order the CMS lists them; a column can append live products.
  const columns = footer.columns.map((column) => ({
    id: column.id,
    heading: column.heading,
    links: [
      ...column.links.map((link) => ({ name: link.label, href: link.href })),
      ...(column.includeLiveProducts
        ? liveProducts(content).map((p) => ({ name: p.name, href: `/#${p.id}` }))
        : []),
    ],
  }))

  const socialLinks = footer.showSocialLinks
    ? content.socials.items
        .filter((s) => s.inFooter)
        .map((s) => ({ name: s.name, icon: socialIcons[s.icon], href: s.href }))
    : []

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
    <footer className="relative overflow-hidden text-tertiary">
      <div className="pt-24 pb-10 px-4 sm:px-12 lg:px-26">
        <div className="relative z-26 border-t border-secondary/10 pt-16">
          <div className="grid sm:grid-cols-2 lg:grid-cols-[1.6fr_repeat(5,1fr)] xl:grid-cols-[minmax(17.5rem,1.6fr)_repeat(5,1fr)] gap-10 lg:gap-12">
            {/* Brand */}
            <div className="sm:col-span-2 lg:col-span-1">
              {/* Logo */}
              <a href="/">
                <div className="w-25 h-10 md:w-34 md:h-14 flex items-center mb-2 justify-center">
                  <img
                    src={footer.logo.src}
                    alt={footer.logo.alt}
                    className="w-full h-full object-cover"
                  />
                </div>
              </a>
              <p className="text-secondary/80 text-sm leading-relaxed mb-6 max-w-xs">
                {footer.description}
              </p>
              {/* Social Links */}
              <div className="flex flex-wrap items-center gap-3">
                {socialLinks.map((social) => (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-9 h-9 rounded-full border border-secondary/20 text-secondary flex items-center justify-center hover:bg-secondary hover:text-tertiary hover:border-secondary transition-colors"
                    aria-label={social.name}
                  >
                    <social.icon className="w-4 h-4" strokeWidth={1.75} />
                  </a>
                ))}
              </div>
            </div>

            {columns.map((column) => (
              <div key={column.id}>
                <h4 className="text-secondary/50 text-[11px] font-medium uppercase tracking-[0.18em] mb-4">{column.heading}</h4>
                <ul className="space-y-3">
                  {column.links.map((link) => (
                    <li key={`${link.name}-${link.href}`}>
                      <a href={link.href} className="text-secondary/75 hover:text-secondary text-sm inline-block transition-all duration-200 hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:hover:translate-x-0">
                        {link.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {/* Contact */}
            <div>
              <h4 className="text-secondary/50 text-[11px] font-medium uppercase tracking-[0.18em] mb-4">{footer.contactHeading}</h4>
              <a
                href={GMAIL_COMPOSE_URL}
                onClick={handleEmailClick}
                className="flex items-center gap-2 text-secondary/80 hover:text-secondary transition-colors text-sm"
              >
                <Mail className="w-4 h-4" />
                {emailCopied ? "Copied!" : CONTACT_EMAIL}
              </a>
            </div>
          </div>

          <div className="mt-16 pt-8 border-t border-secondary/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-secondary/60 text-sm">{copyrightText(footer.copyright)}</p>
            <div className="text-end">
              {footer.tagline && <p className="text-secondary/60 text-sm">{footer.tagline}</p>}
              {/* <p className="text-secondary text-sm">Powered by Lumen.</p> */}
            </div>
          </div>
        </div>
      </div>

      {/* Oversized wordmark, shown in full above the page edge */}
      <p
        aria-hidden
        className="pointer-events-none select-none text-center text-[26vw] leading-none tracking-tight text-secondary/[0.05] pb-[2vw]"
      >
        iSkolar
      </p>
    </footer>
  )
}