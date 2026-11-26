import { ChevronRight, Globe, Mail, MapPin, PhoneCall } from 'lucide-react'
import { Link } from 'react-router-dom'
import { eventCategoryPath } from '../pages/EventCategoryPage.jsx'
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

function SocialIcons({ links }) {
  const instagramUrl = safeSocialUrl(links?.instagram)
  const facebookUrl = safeSocialUrl(links?.facebook)
  const whatsAppUrl = safeSocialUrl(links?.whatsapp) || whatsAppFallbackUrl
  const InstagramTag = instagramUrl ? 'a' : 'span'
  const FacebookTag = facebookUrl ? 'a' : 'span'
  const WhatsAppTag = whatsAppUrl ? 'a' : 'span'

  return (
    <div className="masha-footer-socials" aria-label="Social media">
      <InstagramTag className="masha-footer-social" role={instagramUrl ? undefined : 'img'} aria-label="Instagram" href={instagramUrl} target={instagramUrl ? '_blank' : undefined} rel={instagramUrl ? 'noopener noreferrer' : undefined}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <defs>
            <linearGradient id="masha-footer-instagram-gradient" x1="3" y1="22" x2="21" y2="2" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFDC80" />
              <stop offset=".32" stopColor="#F77737" />
              <stop offset=".65" stopColor="#E1306C" />
              <stop offset="1" stopColor="#833AB4" />
            </linearGradient>
          </defs>
          <rect x="1" y="1" width="22" height="22" rx="6" fill="url(#masha-footer-instagram-gradient)" />
          <rect x="5.2" y="5.2" width="13.6" height="13.6" rx="4" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="3.2" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="17.3" cy="6.9" r="1.1" fill="#FFFFFF" />
        </svg>
      </InstagramTag>
      <FacebookTag className="masha-footer-social" role={facebookUrl ? undefined : 'img'} aria-label="Facebook" href={facebookUrl} target={facebookUrl ? '_blank' : undefined} rel={facebookUrl ? 'noopener noreferrer' : undefined}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#1877F2" />
          <path d="M13.5 21v-8.1h2.8l.4-3.2h-3.2V7.6c0-.9.3-1.5 1.6-1.5h1.7V3.2c-.3 0-1.4-.1-2.7-.1-2.8 0-4.7 1.7-4.7 4.8v1.8H6.5v3.2h2.9V21h4.1Z" fill="#FFFFFF" />
        </svg>
      </FacebookTag>
      <WhatsAppTag className="masha-footer-social" role={whatsAppUrl ? undefined : 'img'} aria-label="WhatsApp" href={whatsAppUrl} target={whatsAppUrl ? '_blank' : undefined} rel={whatsAppUrl ? 'noopener noreferrer' : undefined}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="11.5" fill="#25D366" />
          <path d="m6.3 18.2.8-2.8a7.1 7.1 0 1 1 2.5 2.2l-3.3.6Z" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M9.2 8.6c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.4c.1.2 1.6 2.5 3.9 3.3 1.9.7 2.3.6 2.7.5.4-.1 1.2-.5 1.4-1 .2-.5.2-.9.1-1-.1-.1-.2-.2-.4-.3l-1.5-.7c-.2-.1-.4-.1-.5.1l-.7.8c-.1.1-.2.2-.4.1-.2-.1-.8-.3-1.5-.9-.6-.5-1-1.1-1.1-1.3-.1-.2 0-.3.1-.4l.4-.5c.1-.1.2-.3.2-.4.1-.1 0-.3 0-.4l-.7-1.6Z" fill="#FFFFFF" />
        </svg>
      </WhatsAppTag>
    </div>
  )
}

function BotanicalCorner({ className }) {
  return (
    <svg
      aria-hidden="true"
      className={`masha-footer-botanical ${className}`}
      viewBox="0 0 80 80"
      fill="none"
    >
      <path d="M4 76C23 56 41 35 75 5" />
      <path d="M23 56C13 57 7 52 5 43c10 1 17 5 18 13Z" />
      <path d="M39 41c-2-10 2-17 10-23 2 9-2 17-10 23Z" />
      <path d="M55 27c-10-1-16-5-19-14 10 1 17 5 19 14Z" />
      <path d="M37 43c9 1 15 5 18 14-9-1-16-6-18-14Z" />
    </svg>
  )
}

export default function Footer() {
  const business = usePublicSettings(footerSettingsDefaults)
  const currentYear = new Date().getFullYear()
  const email = String(business.email || '').trim()

  return (
    <footer className="masha-footer">
      <BotanicalCorner className="masha-footer-botanical--top-left" />
      <BotanicalCorner className="masha-footer-botanical--top-right" />
      <BotanicalCorner className="masha-footer-botanical--bottom-left" />
      <BotanicalCorner className="masha-footer-botanical--bottom-right" />
      <div className="masha-footer-container">
        <div className="masha-footer-grid">
          <div className="masha-footer-brand">
            <div className="masha-footer-logo-frame">
              <img src={logo} alt="Masha Catering & Events" className="masha-footer-logo" />
            </div>
            <p className="masha-footer-description">
              Premium catering and event services for weddings, birthdays, corporate gatherings
              and special celebrations.
            </p>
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
