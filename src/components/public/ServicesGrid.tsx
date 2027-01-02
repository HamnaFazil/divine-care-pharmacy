import { io } from 'next/cache'
import { getServices } from '@/lib/services'
import { pharmacy } from '@/lib/pharmacy-info'
import { ServiceCard } from '@/components/public/ServiceCard'

const gridClass = 'grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3'

export function ServicesGridSkeleton() {
  return (
    <div className={gridClass} aria-hidden="true">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="h-64 animate-pulse rounded-xl bg-white ring-1 ring-brand-green/10"
        />
      ))}
    </div>
  )
}

export async function ServicesGrid() {
  await io()
  const services = await getServices()

  if (services.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-brand-green/30 bg-white px-6 py-10 text-center">
        <p className="font-heading font-semibold text-brand-dark-green">
          Our service list is not available right now.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Please call{' '}
          <a
            href={pharmacy.phoneHref}
            className="font-medium text-brand-dark-green underline underline-offset-4"
          >
            {pharmacy.phoneDisplay}
          </a>{' '}
          to book an appointment.
        </p>
      </div>
    )
  }

  return (
    <div className={gridClass}>
      {services.map((service) => (
        <ServiceCard key={service.id} service={service} />
      ))}
    </div>
  )
}
