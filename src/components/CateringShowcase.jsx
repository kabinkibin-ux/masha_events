import { ChefHat } from 'lucide-react'
import salad from '../assets/showcase/showcase-salad.jpg'
import canapes from '../assets/showcase/showcase-canapes.jpg'
import chicken from '../assets/showcase/showcase-chicken.jpg'
import tables from '../assets/showcase/showcase-banquet.jpg'

const photoBaseClass = 'order-2 col-span-1 aspect-[4/3] w-full rounded-none object-cover md:absolute md:order-none'

export default function CateringShowcase() {
  return (
    <section aria-labelledby="catering-showcase-heading" className="bg-cream py-14 sm:py-16 xl:py-[72px]">
      <div className="mx-auto grid max-w-[1440px] grid-cols-2 items-center gap-x-4 gap-y-8 px-4 sm:px-6 md:gap-8 lg:px-8 xl:grid-cols-[28fr_44fr_28fr] xl:gap-x-6 xl:gap-y-0">
        <div className="order-1 col-span-2 flex flex-col items-center text-center md:order-1 md:col-span-2 xl:order-2 xl:col-span-1">
          <ChefHat size={48} strokeWidth={1.5} className="text-[#C99A30]" aria-hidden="true" />
          <h2 id="catering-showcase-heading" className="mt-5 font-serif text-[24px] font-semibold leading-[1.15] sm:text-[32px] md:text-[42px] xl:text-[46px]">
            <span className="block text-[#005B50]">Exceptional Food.</span>
            <span className="block text-[#005B50]">Elegant Events.</span>
            <span className="block text-[#B98524]">Unforgettable Memories.</span>
          </h2>
          <span className="mt-6 h-px w-24 bg-[#B98524]" aria-hidden="true" />
        </div>

        <div className="contents md:relative md:order-2 md:col-span-1 md:block md:h-[500px] xl:order-1 xl:h-[490px]">
          <img
            src={salad}
            alt="Fresh premium salad"
            loading="lazy"
            decoding="async"
            className={`${photoBaseClass} md:left-0 md:top-0 md:w-[80%] xl:w-[90%]`}
          />
          <img
            src={canapes}
            alt="Gourmet appetizers on a serving platter"
            loading="lazy"
            decoding="async"
            className={`${photoBaseClass} md:left-[20%] md:top-[44%] md:z-10 md:w-[80%] xl:left-[10%] xl:top-[46%] xl:w-[90%]`}
          />
        </div>

        <div className="contents md:relative md:order-3 md:col-span-1 md:block md:h-[500px] xl:order-3 xl:h-[490px]">
          <img
            src={chicken}
            alt="Signature grilled chicken catering dish"
            loading="lazy"
            decoding="async"
            className={`${photoBaseClass} md:right-0 md:top-0 md:w-[80%] xl:w-[90%]`}
          />
          <img
            src={tables}
            alt="Elegant wedding dining arrangement"
            loading="lazy"
            decoding="async"
            className={`${photoBaseClass} md:left-0 md:top-[44%] md:z-10 md:w-[80%] xl:top-[46%] xl:w-[90%]`}
          />
        </div>
      </div>
    </section>
  )
}
