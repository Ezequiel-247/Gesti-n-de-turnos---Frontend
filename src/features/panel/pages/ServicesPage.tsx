import { CheckCircle2, EyeOff, Plus, Scissors } from 'lucide-react'
import { useState } from 'react'
import type { PublicService } from '../../../shared/types/contracts'
import { Button } from '../../../shared/ui/Button'
import { MetricCard } from '../../../shared/ui/MetricCard'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { usePanelServices } from '../api/queries'
import { ServiceCatalog } from '../services/components/ServiceCatalog'
import { ServiceEditor } from '../services/components/ServiceEditor'

type EditorState = { open: false } | { open: true; service?: PublicService }

/** Catálogo de servicios del negocio (RF-11, CU-05). */
export function ServicesPage() {
  const servicesQuery = usePanelServices()
  const services = servicesQuery.data?.servicios ?? []
  const [editor, setEditor] = useState<EditorState>({ open: false })
  const activeCount = services.filter((service) => service.activo).length
  const openCreate = () => setEditor({ open: true })

  return (
    <>
      <PageHeader
        actions={
          <Button data-tour="nuevo-servicio" onClick={openCreate}>
            <Plus aria-hidden="true" className="size-4" /> Nuevo servicio
          </Button>
        }
        description="Lo que ofrecés, cuánto dura, cuánto cuesta y si pedís seña."
        eyebrow="Catálogo"
        title="Servicios"
      />
      <section aria-label="Resumen de servicios" data-tour="servicios-resumen" className="grid gap-3 sm:grid-cols-3">
        <MetricCard icon={Scissors} label="Servicios en total" tone="brand" value={services.length} />
        <MetricCard icon={CheckCircle2} label="Visibles para reservar" tone="accent" value={activeCount} />
        <MetricCard icon={EyeOff} label="Ocultos" tone="neutral" value={services.length - activeCount} />
      </section>
      {editor.open && (
        <ServiceEditor
          key={editor.service?.id ?? 'nuevo'}
          onClose={() => setEditor({ open: false })}
          service={editor.service}
        />
      )}
      <ServiceCatalog
        isLoading={servicesQuery.isPending}
        loadError={servicesQuery.error}
        onCreate={openCreate}
        onEdit={(service) => setEditor({ open: true, service })}
        onRetry={() => void servicesQuery.refetch()}
        services={services}
      />
    </>
  )
}
