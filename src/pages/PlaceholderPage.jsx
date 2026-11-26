export default function PlaceholderPage({ title }) {
  return (
    <section className="mx-auto flex min-h-[50vh] max-w-6xl flex-col items-center justify-center px-6 py-24 text-center">
      <h1 className="text-4xl font-bold text-deep">{title}</h1>
      <div className="my-5 h-0.5 w-16 bg-gold" />
      <p className="max-w-md text-deep/80">This page will be built next.</p>
    </section>
  )
}
