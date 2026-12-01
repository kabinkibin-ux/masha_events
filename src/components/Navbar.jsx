import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { CalendarDays, Menu, X } from 'lucide-react'
import logo from '../assets/masha-logo.png'

const links = [
  { to: '/', label: 'Home' },
  { to: '/services', label: 'Services' },
  { to: '/menu', label: 'Menu' },
  { to: '/packages', label: 'Packages' },
  { to: '/events', label: 'Our Works' },
  { to: '/about', label: 'About Us' },
  { to: '/customization', label: 'Customization' },
]

const linkClass = ({ isActive }, scrolled) =>
  `nav-link whitespace-nowrap text-sm font-semibold transition-colors duration-300 hover:text-gold after:scale-x-0 hover:after:scale-x-100 xl:text-[15px] ${scrolled ? '' : 'drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]'} ${isActive ? 'text-gold after:scale-x-100' : scrolled ? 'text-deep' : 'text-white'}`

export default function Navbar({ logoTargetRef, navbarRef, showHomeLogo }) {
  const [open, setOpen] = useState(false)
  const [scrolledPastHero, setScrolledPastHero] = useState(false)
  const { pathname } = useLocation()
  const isHomePage = pathname === '/'
  // Separator lines removed per user request

  useEffect(() => {
    const updateNavbar = () => {
      const hero = document.querySelector('[data-home-hero]')
      setScrolledPastHero(pathname !== '/' || Boolean(hero && hero.getBoundingClientRect().bottom <= 0))
    }

    updateNavbar()
    window.addEventListener('scroll', updateNavbar, { passive: true })
    window.addEventListener('resize', updateNavbar)
    return () => {
      window.removeEventListener('scroll', updateNavbar)
      window.removeEventListener('resize', updateNavbar)
    }
  }, [pathname])

  return (
    <header className="fixed left-0 top-3 z-50 w-full">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-4 right-4 top-0 h-[80px] rounded-full backdrop-blur-[6px] transition-colors duration-300 ${scrolledPastHero ? 'bg-cream/95' : 'bg-black/[0.24]'
          } lg:left-1/2 lg:right-auto lg:h-[68px] lg:w-[90%] lg:max-w-[1280px] lg:-translate-x-1/2 xl:w-[80%]`}
      />
      <nav
        ref={navbarRef}
        className="relative mx-auto flex h-[80px] w-full max-w-[1280px] items-center justify-center px-6 lg:grid lg:grid-cols-[auto_1fr_auto] lg:items-center lg:gap-4 lg:h-[68px] lg:w-[90%] lg:px-8 xl:gap-6 xl:w-[80%] xl:px-10"
        aria-label="Main"
      >
        <img
          ref={logoTargetRef}
          src={logo}
          alt=""
          aria-hidden="true"
          className={`absolute left-[42px] top-1/2 h-[58px] w-[123px] -translate-y-1/2 object-contain max-md:h-[46px] max-md:w-[98px] lg:static lg:translate-y-0 lg:shrink-0 lg:justify-self-start ${isHomePage && !showHomeLogo ? 'opacity-0' : 'opacity-100'
            }`}
        />
        <div className="hidden items-center lg:col-start-2 lg:row-start-1 lg:flex lg:justify-self-center">
          <ul className="flex items-center gap-3 xl:gap-5 2xl:gap-7">
            {links.map((l) => (
              <li key={l.to} className="shrink-0">
                <NavLink to={l.to} end={l.to === '/'} className={(state) => linkClass(state, scrolledPastHero)}>
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>

        <NavLink
          to="/book-event"
          className="hidden shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-[#063C32] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#084b3e] lg:col-start-3 lg:row-start-1 lg:inline-flex lg:justify-self-end"
        >
          <CalendarDays size={15} className="text-gold" aria-hidden="true" />
          <span>Book an Event</span>
        </NavLink>

        <button
          type="button"
          className={`absolute right-6 top-1/2 -translate-y-1/2 rounded-md p-2 transition-colors lg:hidden ${scrolledPastHero ? 'text-deep' : 'text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]'
            }`}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={26} /> : <Menu size={26} />}
        </button>
      </nav>

      {open && (
        <ul className={`mx-auto max-h-[calc(100vh-7rem)] w-[92%] overflow-y-auto rounded-lg px-5 pb-5 backdrop-blur-[6px] lg:hidden ${scrolledPastHero ? 'bg-cream/95' : 'bg-black/[0.24]'}`}>
          {links.map((l) => (
            <li key={l.to}>
              <NavLink to={l.to} end={l.to === '/'} onClick={() => setOpen(false)} className={(s) => `block py-3.5 ${linkClass(s, scrolledPastHero)}`}>
                {l.label}
              </NavLink>
            </li>
          ))}
          <li className="pt-2">
            <NavLink
              to="/book-event"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-2 rounded-full bg-[#063C32] px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-[#084b3e]"
            >
              <CalendarDays size={17} className="text-gold" aria-hidden="true" />
              <span>Book an Event</span>
            </NavLink>
          </li>
        </ul>
      )}
    </header>
  )
}
