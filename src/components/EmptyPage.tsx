import type { LucideIcon } from 'lucide-react'
import { Music2 } from 'lucide-react'
import usePageTitle from '../hooks/usePageTitle'

interface EmptyPageProps {
  title: string
  description: string
  icon?: LucideIcon
}

function EmptyPage({ title, description, icon: Icon = Music2 }: EmptyPageProps) {
  usePageTitle(title)

  return (
    <section className="page-section">
      <p className="eyebrow">KARRIM MUNITOUND</p>
      <h1>{title}</h1>
      <div className="empty-card">
        <span className="empty-icon">
          <Icon aria-hidden="true" size={26} />
        </span>
        <p>{description}</p>
      </div>
    </section>
  )
}

export default EmptyPage
