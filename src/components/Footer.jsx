import { ChevronRight, Globe, Mail, MapPin, PhoneCall } from 'lucide-react'
import { Link } from 'react-router-dom'
import { eventCategoryPath } from '../services/eventCategories.js'
import { usePublicSettings } from '../services/publicData.js'
import logo from '../assets/masha-logo.png'
import './Footer.css'

const quickLinks = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About Us' },
  { to: '/menu', label: 'Our Menu' },
  { to: '/services', label: 'Services' },
  { to: '/events', label: 'Events' },
  { to: '/contact', label: 'Contact Us' },
]

const services = [
  { to: eventCategoryPath('Wedding Events'), label: 'Wedding Events' },
  { to: eventCategoryPath('Birthday Parties'), label: 'Birthday Parties' },
  { to: eventCategoryPath('Corporate Events'), label: 'Corporate Events' },
  { to: eventCategoryPath('Private Celebrations'), label: 'Private Celebrations' },
  { to: eventCategoryPath('Premium Catering'), label: 'Custom Catering' },
  { to: '/events', label: 'Event Management' },
]

const footerSettingsDefaults = {
  email: '',
  socialLinks: {},
}

const contactNumbers = [
  { label: '98946 96348', tel: '+919894696348' },
  { label: '94897 46348', tel: '+919489746348' },
  { label: '80988 92916', tel: '+918098892916' },
]

const whatsAppFallbackUrl = 'https://wa.me/919894696348'

function FooterHeading({ children }) {
  return (
    <div className="masha-footer-heading-wrap">
      <h2 className="masha-footer-heading">
        {children}
      </h2>
      <span aria-hidden="true" className="masha-footer-heading-rule" />
    </div>
  )
}

function FooterList({ items }) {
  return (
    <ul className="masha-footer-list">
      {items.map(({ to, label }) => (
        <li key={`${to}-${label}`}>
          <Link to={to} className="masha-footer-link">
            <ChevronRight aria-hidden="true" className="masha-footer-chevron" />
            <span>{label}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function safeSocialUrl(value) {
  if (!value) return undefined
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined
  } catch {
    return undefined
  }
}

const instagramFallbackUrl = 'https://www.instagram.com/masha.events_?knvt=MTg1Yjcyd3l6bmI0Ng=='

function SocialIcons({ links }) {
  const instagramUrl = safeSocialUrl(links?.instagram) || instagramFallbackUrl
  const facebookUrl = safeSocialUrl(links?.facebook)
  const whatsAppUrl = safeSocialUrl(links?.whatsapp) || whatsAppFallbackUrl
  const InstagramTag = instagramUrl ? 'a' : 'span'
  const FacebookTag = facebookUrl ? 'a' : 'span'
  const WhatsAppTag = whatsAppUrl ? 'a' : 'span'

  return (
    <div className="masha-footer-socials" aria-label="Social media">
      <InstagramTag className="masha-footer-social" role={instagramUrl ? undefined : 'img'} aria-label="Instagram" href={instagramUrl} target={instagramUrl ? '_blank' : undefined} rel={instagramUrl ? 'noopener noreferrer' : undefined}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="#F8F4E9" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="4" fill="none" stroke="#F8F4E9" strokeWidth="1.8" />
          <circle cx="17.5" cy="6.8" r="1.1" fill="#F8F4E9" />
        </svg>
      </InstagramTag>
      <FacebookTag className="masha-footer-social" role={facebookUrl ? undefined : 'img'} aria-label="Facebook" href={facebookUrl} target={facebookUrl ? '_blank' : undefined} rel={facebookUrl ? 'noopener noreferrer' : undefined}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M13.5 21v-8.1h2.8l.4-3.2h-3.2V7.6c0-.9.3-1.5 1.6-1.5h1.7V3.2c-.3 0-1.4-.1-2.7-.1-2.8 0-4.7 1.7-4.7 4.8v1.8H6.5v3.2h2.9V21h4.1Z" fill="#F8F4E9" />
        </svg>
      </FacebookTag>
      <WhatsAppTag className="masha-footer-social masha-footer-social--whatsapp" role={whatsAppUrl ? undefined : 'img'} aria-label="WhatsApp" href={whatsAppUrl} target={whatsAppUrl ? '_blank' : undefined} rel={whatsAppUrl ? 'noopener noreferrer' : undefined}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path
            fill="#F8F4E9"
            d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c-.003 1.399.366 2.764 1.068 3.966L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.367 0 7.926-3.558 7.93-7.925a7.9 7.9 0 0 0-2.327-5.612m-5.607 12.65h-.003a6.6 6.6 0 0 1-3.355-.918l-.24-.144-2.495.654.666-2.433-.156-.25a6.6 6.6 0 0 1-1.008-3.503c.003-3.645 2.97-6.61 6.62-6.61a6.58 6.58 0 0 1 4.674 1.937 6.58 6.58 0 0 1 1.93 4.675c-.003 3.645-2.97 6.61-6.628 6.61m3.632-4.95c-.2-.1-1.175-.58-1.357-.646-.183-.066-.316-.1-.45.1-.133.2-.516.647-.632.78-.116.134-.233.15-.433.05-.2-.1-.845-.312-1.61-.995-.596-.532-.999-1.188-1.115-1.388-.116-.2-.012-.308.088-.408.09-.09.2-.233.3-.35.1-.116.133-.2.2-.333.066-.133.033-.25-.017-.35-.05-.1-.45-1.083-.616-1.483-.163-.39-.329-.337-.45-.343l-.383-.007c-.133 0-.35.05-.533.25-.183.2-.7.684-.7 1.667 0 .983.716 1.933.816 2.067.1.133 1.41 2.15 3.417 3.017.477.206.85.33 1.14.42.48.152.917.13 1.263.08.385-.057 1.175-.48 1.342-.943.166-.463.166-.86.116-.943-.05-.083-.183-.133-.383-.233"
          />
        </svg>
      </WhatsAppTag>
    </div>
  )
}

export default function Footer() {
  const business = usePublicSettings(footerSettingsDefaults)
  const currentYear = new Date().getFullYear()
  const email = String(business.email || '').trim()

  return (
    <footer className="masha-footer">
      <div className="masha-footer-container">
        <div className="masha-footer-grid">
          <div className="masha-footer-brand">
            <div className="masha-footer-logo-frame">
              <img src={logo} alt="Masha Catering & Events" loading="lazy" decoding="async" className="masha-footer-logo" />
            </div>
            <SocialIcons links={business.socialLinks} />
          </div>

          <nav aria-label="Footer quick links" className="masha-footer-column">
            <FooterHeading>Quick Links</FooterHeading>
            <FooterList items={quickLinks} />
          </nav>

          <nav aria-label="Footer services" className="masha-footer-column">
            <FooterHeading>Our Services</FooterHeading>
            <FooterList items={services} />
          </nav>

          <address className="masha-footer-column masha-footer-contact">
            <FooterHeading>Get in Touch</FooterHeading>
            <div className="masha-footer-contact-details">
              {contactNumbers.map(({ label, tel }) => (
                <a key={tel} href={`tel:${tel}`} className="masha-footer-contact-link">
                  <PhoneCall aria-hidden="true" className="masha-footer-contact-icon" />
                  <span>{label}</span>
                </a>
              ))}
              {email && (
                <a href={`mailto:${email}`} className="masha-footer-contact-link">
                  <Mail aria-hidden="true" className="masha-footer-contact-icon" />
                  <span>{email}</span>
                </a>
              )}
              <p className="masha-footer-contact-link">
                <MapPin aria-hidden="true" className="masha-footer-contact-icon" />
                <span>Azad Nagar, Colachel</span>
              </p>
              <a href="https://mashaevents.com" className="masha-footer-contact-link">
                <Globe aria-hidden="true" className="masha-footer-contact-icon" />
                <span>mashaevents.com</span>
              </a>
            </div>
          </address>
        </div>

        <div className="masha-footer-bottom">
          <p>© {currentYear} Masha Catering &amp; Events. All Rights Reserved.</p>
          <p className="masha-footer-policies">
            <span>Privacy Policy</span>
            <span aria-hidden="true">|</span>
            <span>Terms &amp; Conditions</span>
          </p>
        </div>
      </div>
    </footer>
  )
}
