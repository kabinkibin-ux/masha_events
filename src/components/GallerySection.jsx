import wraps from '../assets/gallery/wraps.jpg'
import pancakes from '../assets/gallery/pancakes.jpg'
import rice from '../assets/gallery/rice.jpg'
import salad from '../assets/gallery/salad.jpg'
import chicken from '../assets/gallery/grilled-chicken.jpg'
import canapes from '../assets/gallery/canapes.jpg'
import buffet from '../assets/gallery/buffet.jpg'
import tables from '../assets/gallery/tables.jpg'

// Placeholder images cropped from the design reference; swap for real photography.
const images = [
  { src: wraps, alt: 'Wrapped appetisers served in kraft paper' },
  { src: pancakes, alt: 'Pancakes with blueberries and almonds' },
  { src: rice, alt: 'Steamed rice on a wooden board' },
  { src: salad, alt: 'Fresh garden salad with tomatoes and cheese' },
  { src: chicken, alt: 'Grilled chicken salad' },
  { src: canapes, alt: 'Smoked salmon canapés' },
  { src: buffet, alt: 'Buffet line with chafing dishes' },
  { src: tables, alt: 'Wedding tables set with white floral centrepieces' },
]

export default function GallerySection() {
  return (
    <section className="bg-cream px-4 pb-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl rounded-3xl bg-teal-masha px-5 py-12 sm:px-8 lg:px-10 lg:py-14">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-cream sm:text-4xl">Curated Menus for Every Occasion</h2>
          <div className="mx-auto my-5 h-0.5 w-16 bg-gold" />
          <p className="mx-auto max-w-xl text-cream">
            Explore a selection of our signature dishes and event setups, crafted with fresh ingredients and elegant presentation.
          </p>
        </div>

        <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {images.map((img) => (
            <li key={img.alt} className="overflow-hidden rounded-md border border-cream/70 bg-deep">
              <img src={img.src} alt={img.alt} loading="lazy" decoding="async" className="aspect-[5/4] w-full object-cover" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
