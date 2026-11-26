import { Link } from 'react-router-dom'
import hospitalityTeam from '../assets/hospitality-team.png'
import platedFood from '../assets/showcase/showcase-chicken.jpg'
import chefPlating from '../assets/chef-plating.jpg'
import { usePublicContent } from '../services/publicData.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'

const aboutMashaDefaults = {
  'home.about.description': 'At Masha Catering & Events, we create memorable dining experiences through exceptional cuisine, thoughtful details and professional hospitality.',
}

export default function AboutMashaSection() {
  const content = usePublicContent(aboutMashaDefaults)
  const headingLines = ['The Masha', 'Culinary Team']

  return (
    <section id="who-we-are-section" aria-labelledby="about-masha-heading" className="bg-cream px-4 py-10 sm:px-6 sm:pt-10 sm:pb-12 lg:px-8 lg:py-14">
      <div className="mx-auto w-full max-w-[1260px] min-w-0">
        <div className="grid min-w-0 grid-cols-1 items-center gap-6 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] md:gap-8 lg:gap-12">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="relative block h-px w-12 shrink-0 bg-[#755A43] after:absolute after:right-0 after:top-[-2px] after:h-1 after:w-1 after:rounded-full after:bg-[#755A43]"
              />
              <p className="font-sans text-[11px] font-semibold tracking-[0.22em] text-[#3D2A16] sm:text-[13px]">
                SIGNATURE HOSPITALITY
              </p>
            </div>
            <h2
              id="about-masha-heading"
              className="mt-4 font-serif text-[clamp(2.8rem,5vw,4.35rem)] font-bold leading-[0.88] tracking-[-0.035em]"
              style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
            >
              {headingLines.map((line, index) => (
                <span
                  className={`block ${index === 0 ? 'text-[#3D2A16]' : 'text-[#005B50]'}`}
                  key={`${line}-${index}`}
                >
                  {line}
                </span>
              ))}
            </h2>
          </div>

          <div className="min-w-0 border-l border-[#8E8174] pl-5 sm:pl-7 lg:pl-12">
            <p className="font-sans text-[clamp(1rem,1.45vw,1.25rem)] leading-[1.5] text-[#3D2A16]">
              {content['home.about.description']}
            </p>
            <Link
              to="/about"
              className="mt-3 inline-flex items-center gap-2 font-sans text-[11px] font-semibold tracking-[0.16em] text-[#005B50] underline underline-offset-4 sm:text-xs"
            >
              <span>READ OUR STORY</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        <div className="mt-8 grid min-w-0 grid-cols-2 gap-3 md:mt-10 md:h-[clamp(280px,35.3vw,482px)] md:grid-cols-[minmax(0,2.08fr)_minmax(0,1fr)_minmax(0,0.92fr)] md:grid-rows-[repeat(2,minmax(0,1fr))]">
          <div className="col-span-2 min-w-0 aspect-[4/3] overflow-hidden md:col-span-1 md:col-start-1 md:row-span-2 md:row-start-1 md:aspect-auto">
            <img
              src={resolveMediaUrl(content['home.about.heading.image'] || hospitalityTeam)}
              alt={content['home.about.heading.imageAlt'] || 'The Masha hospitality and culinary team'}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-[center_45%]"
            />
          </div>

          <img
            src={platedFood}
            alt="A freshly prepared chicken dish with salad"
            loading="lazy"
            decoding="async"
            className="col-span-1 aspect-square min-w-0 w-full object-cover md:col-start-2 md:row-start-1 md:aspect-auto md:h-full"
          />

          <div className="flex aspect-square min-w-0 flex-col justify-center bg-[#063C32] px-3 py-3 text-cream sm:px-5 sm:py-5 md:col-start-2 md:row-start-2 md:aspect-auto md:px-3 md:py-2 lg:px-7 lg:py-5">
            <p className="font-sans text-[9px] font-medium tracking-[0.2em] sm:text-[11px] md:text-[9px] lg:text-xs">
              OUR EXPERIENCE
            </p>
            <span aria-hidden="true" className="mt-3 block h-px w-10 bg-cream/75 sm:mt-4 md:mt-2" />
            <h3 className="mt-3 font-serif text-[clamp(1.25rem,3.8vw,2.6rem)] font-semibold leading-[0.98] sm:mt-4 md:mt-2 md:text-[clamp(1.05rem,2.3vw,1.65rem)] lg:mt-4 lg:text-[clamp(1.45rem,3.8vw,2.6rem)]">
              Every Event
            </h3>
            <p className="mt-2 font-sans text-[11px] leading-[1.35] sm:text-sm md:mt-1 md:text-[11px] md:leading-[1.2] lg:mt-2 lg:text-sm lg:leading-[1.35]">
              Delivering exceptional catering experiences.
            </p>
          </div>

          <img
            src={chefPlating}
            alt="Chef preparing a dish in the kitchen"
            loading="lazy"
            decoding="async"
            className="col-span-2 aspect-[3/2] min-w-0 w-full object-cover object-center md:col-span-1 md:col-start-3 md:row-span-2 md:row-start-1 md:aspect-auto md:h-full"
          />
        </div>
      </div>
    </section>
  )
}
