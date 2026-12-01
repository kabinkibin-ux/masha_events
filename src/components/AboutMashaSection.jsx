import InteractivePlateShowcase from './InteractivePlateShowcase.jsx'

export default function AboutMashaSection() {
  return (
    <section
      id="who-we-are-section"
      aria-labelledby="about-masha-heading"
      className="signature-hospitality-section"
    >
      <header className="signature-hospitality-heading">
        <h1 id="about-masha-heading" className="signature-hospitality-title">
          <span>The Art of</span>{' '}
          <span>Exceptional Taste</span>
        </h1>
      </header>
      <InteractivePlateShowcase />
    </section>
  )
}
