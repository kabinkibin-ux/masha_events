import { usePublicContent } from '../services/publicData.js'

const whoWeAreDefaults = {
  'home.who.heading': 'MASHA\nPROFESSIONAL\nCATERING TEAMS',
}

export default function WhoWeAreSection() {
  const content = usePublicContent(whoWeAreDefaults)

  return (
    <section
      id="who-we-are-section"
      aria-labelledby="who-we-are-heading"
      className="scroll-mt-[100px] bg-cream py-[50px] sm:py-[60px] lg:pb-5"
    >
      <div className="mx-auto max-w-[1200px] px-4 text-center sm:px-6">
        <p className="invisible flex items-center justify-center gap-3 font-sans text-[14px] font-semibold tracking-[2px] text-[#3D2A16] sm:text-[16px]">
          <span aria-hidden="true" className="text-[20px] leading-none">✧</span>
          <span>WHO WE ARE</span>
        </p>
        <h2
          id="who-we-are-heading"
          className="mt-[25px] text-[clamp(1.875rem,7.3vw,4.5rem)] font-light uppercase leading-[1.05] text-[#3D2A16] lg:leading-[0.94]"
          style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
        >
          {content['home.who.heading'].split(/\r?\n/).map((line, index) => (
            <span className={`block whitespace-nowrap${index === 2 ? ' text-[#005B50]' : ''}`} key={`${line}-${index}`}>{line}</span>
          ))}
        </h2>
      </div>
    </section>
  )
}
