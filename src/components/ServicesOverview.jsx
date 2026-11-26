import { ConciergeBell, Briefcase, PartyPopper } from 'lucide-react'

function RingsIcon({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="14" cy="26" r="9" />
      <circle cx="26" cy="26" r="9" />
      <path d="M11 11l3-4 3 4-3 3z" />
    </svg>
  )
}

const services = [
  { Icon: ConciergeBell, title: 'Premium Catering', text: 'Delicious, high-quality menus for any occasion.' },
  { Icon: RingsIcon, title: 'Wedding Events', text: 'Elegant catering for your big day.' },
  { Icon: Briefcase, title: 'Corporate Events', text: 'Professional, reliable, and seamlessly executed.' },
  { Icon: PartyPopper, title: 'Private Celebrations', text: 'Birthdays, anniversaries, and special gatherings.' },
]

export default function ServicesOverview() {
  return (
    <ul className="space-y-5">
      {services.map(({ Icon, title, text }) => (
        <li key={title} className="flex items-start gap-4">
          <span className="mt-0.5 shrink-0 text-gold-dark">
            <Icon size={34} strokeWidth={1.4} />
          </span>
          <div>
            <h3 className="text-lg font-bold text-teal-masha">{title}</h3>
            <p className="mt-1 text-sm text-deep">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
