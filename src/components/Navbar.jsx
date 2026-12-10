import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { CalendarDays, Menu, X } from 'lucide-react'
import logo from '../assets/masha-logo.png'

const links = [
  { to: '/', label: 'Home' },
  { to: '/services', label: 'Services' },
  { to: '/menu', label: 'Menu' },
  { to: '/events', label: 'Our Works' },
  { to: '/about', label: 'About Us' },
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

  const showFrostedMobile = scrolledPastHero
  const showMobileLinks = true

  return (
    <header className={`fixed left-0 z-50 w-full ${showFrostedMobile ? 'top-2 lg:top-3' : 'top-3'}`}>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 h-[64px] transition-[background-color,box-shadow,border-color] duration-300 ${
          showFrostedMobile
            ? 'left-3 right-3 rounded-[24px] border border-white/50 bg-[rgba(245,241,230,0.80)] shadow-[0_6px_20px_rgba(0,0,0,0.14)] backdrop-blur-[8px] lg:left-1/2 lg:right-auto lg:rounded-full lg:border-0 lg:bg-[rgba(245,241,230,0.70)] lg:shadow-[0_4px_20px_rgba(0,0,0,0.08),inset_0_1px_12px_rgba(255,255,255,0.02)] lg:backdrop-blur-[6px]'
            : scrolledPastHero
              ? 'left-4 right-4 rounded-full bg-[rgba(245,241,230,0.70)] shadow-[0_4px_20px_rgba(0,0,0,0.08),inset_0_1px_12px_rgba(255,255,255,0.02)] backdrop-blur-[6px] lg:left-1/2 lg:right-auto lg:h-[68px] lg:w-[90%] lg:max-w-[1280px] lg:-translate-x-1/2 xl:w-[80%]'
              : 'left-4 right-4 rounded-full bg-black/[0.24] backdrop-blur-[6px] lg:left-1/2 lg:right-auto lg:h-[68px] lg:w-[90%] lg:max-w-[1280px] lg:-translate-x-1/2 xl:w-[80%]'
        } lg:left-1/2 lg:right-auto lg:h-[68px] lg:w-[90%] lg:max-w-[1280px] lg:-translate-x-1/2 xl:w-[80%]`}
      />
      <nav
        ref={navbarRef}
        className="relative mx-4 flex h-[64px] items-center justify-between px-4 lg:mx-auto lg:grid lg:grid-cols-[auto_1fr_auto] lg:items-center lg:gap-4 lg:h-[68px] lg:w-[90%] lg:max-w-[1280px] lg:px-8 xl:gap-6 xl:w-[80%] xl:px-10"
        aria-label="Main"
      >
        <img
          ref={logoTargetRef}
          src={logo}
          alt=""
          aria-hidden="true"
          className={`h-[42px] w-auto shrink-0 object-contain lg:h-[58px] lg:w-[123px] lg:justify-self-start ${isHomePage && !showHomeLogo ? 'opacity-0' : 'opacity-100'
            }`}
        />
        {showMobileLinks && (
          <ul className="flex min-w-0 items-center gap-1.5 min-[360px]:gap-2.5 min-[390px]:gap-3 lg:hidden" aria-label="Primary mobile">
            {links.slice(0, 3).map((l) => (
              <li key={l.to} className="shrink-0">
                <NavLink
                  to={l.to}
                  end={l.to === '/'}
                  className={({ isActive }) =>
                    `inline-flex min-h-9 items-center whitespace-nowrap px-0.5 text-[11px] font-semibold leading-none tracking-[0.01em] transition-colors duration-300 min-[390px]:text-[12px] hover:text-gold ${
                      isActive
                        ? 'text-gold'
                        : scrolledPastHero
                          ? 'text-deep'
                          : 'text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]'
                    }`
                  }
                >
                  <span className="mobile-nav-label">{l.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        )}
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
          className={`shrink-0 rounded-md p-1.5 transition-colors lg:hidden ${scrolledPastHero ? 'text-deep' : 'text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]'
            }`}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={26} /> : <Menu size={26} />}
        </button>
      </nav>

      {open && (
        <ul
          className={`mx-auto max-h-[calc(100vh-7rem)] w-[calc(100%-1.5rem)] overflow-y-auto rounded-[24px] px-5 pb-5 backdrop-blur-[16px] lg:hidden ${
            scrolledPastHero
              ? 'border border-white/50 bg-[rgba(245,241,230,0.70)] shadow-[0_4px_20px_rgba(0,0,0,0.08),inset_0_1px_12px_rgba(255,255,255,0.02)]'
              : 'bg-black/[0.24]'
          }`}
        >
          {links.map((l) => (
            <li key={l.to}>
              <NavLink to={l.to} end={l.to === '/'} onClick={() => setOpen(false)} className={(s) => `block py-3.5 after:hidden ${linkClass(s, scrolledPastHero)}`}>
                <span className="mobile-nav-label">{l.label}</span>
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
