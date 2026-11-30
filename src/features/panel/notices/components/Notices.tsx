import { ArrowRight, Bell, CircleCheck, ClipboardList, Wrench } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Drawer } from '../../../../shared/ui/Drawer'
import { Tooltip } from '../../../../shared/ui/Tooltip'
import { cx } from '../../../../shared/ui/styles'
import { usePanelNotices } from '../hooks/usePanelNotices'
import type { Notice, NoticeGroup } from '../model/notices'

const GROUPS: Record<NoticeGroup, { title: string; icon: typeof Wrench; tile: string; hover: string }> = {
  setup: {
    title: 'Falta configurar',
    icon: Wrench,
    tile: 'bg-warning-soft text-warning',
    hover: 'hover:border-warning/40 hover:bg-warning-soft/30',
  },
  todo: {
    title: 'Para resolver',
    icon: ClipboardList,
    tile: 'bg-brand-soft text-brand',
    hover: 'hover:border-brand/40 hover:bg-brand-soft/30',
  },
}

/** Campanita de la barra superior con la cantidad de avisos; abre el panel con todos. */
export function NoticesButton() {
  const notices = usePanelNotices()
  const [open, setOpen] = useState(false)
  const count = notices.length
  return (
    <>
      <Tooltip label="Notificaciones">
        <button
          aria-label={count ? `Notificaciones: ${count} pendientes` : 'Notificaciones: nada pendiente'}
          className="relative grid size-10 cursor-pointer place-items-center rounded-xl border border-line bg-surface text-ink-soft transition-colors hover:border-brand/40 hover:text-brand"
          onClick={() => setOpen(true)}
          type="button"
        >
          <Bell aria-hidden="true" className="size-5" />
          {count > 0 && (
            <span className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-xs font-bold text-white ring-2 ring-surface">
              {count}
            </span>
          )}
        </button>
      </Tooltip>
      {open && (
        <Drawer description="Se van solos cuando los resolvés." onClose={() => setOpen(false)} title="Notificaciones">
          <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-5">
            {count === 0 ? (
              <AllClear />
            ) : (
              (['setup', 'todo'] as const).map((group) => (
                <NoticeGroupList
                  group={group}
                  key={group}
                  notices={notices.filter((notice) => notice.group === group)}
                  onNavigate={() => setOpen(false)}
                />
              ))
            )}
          </div>
        </Drawer>
      )}
    </>
  )
}

function AllClear() {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent">
        <CircleCheck aria-hidden="true" className="size-7" />
      </span>
      <strong className="text-lg">Todo en orden</strong>
      <p className="m-0 text-sm text-ink-soft">No falta configurar nada ni hay pendientes.</p>
    </div>
  )
}

interface NoticeGroupListProps {
  group: NoticeGroup
  notices: Notice[]
  onNavigate?: () => void
}

function NoticeGroupList({ group, notices, onNavigate }: NoticeGroupListProps) {
  return notices.length === 0 ? null : (
    <section className="flex flex-col gap-2.5">
      <h3 className="m-0 text-xs font-bold tracking-widest text-ink-soft uppercase">
        {GROUPS[group].title} · {notices.length}
      </h3>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {notices.map((notice) => (
          <NoticeItem key={notice.id} notice={notice} onNavigate={onNavigate} />
        ))}
      </ul>
    </section>
  )
}

function NoticeItem({ notice, onNavigate }: { notice: Notice; onNavigate?: () => void }) {
  const { icon: Icon, tile, hover } = GROUPS[notice.group]
  return (
    <li className="list-none">
      <Link
        className={cx(
          'group flex items-start gap-3 rounded-2xl border border-line bg-surface p-3.5 text-ink no-underline transition-all duration-200',
          'hover:-translate-y-0.5 hover:shadow-raised focus-visible:-translate-y-0.5 focus-visible:shadow-raised',
          hover,
        )}
        onClick={onNavigate}
        to={notice.action.to}
      >
        <span
          aria-hidden="true"
          className={cx(
            'grid size-9 shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-110',
            tile,
          )}
        >
          <Icon className="size-4" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="flex flex-col gap-0.5">
            <strong className="text-sm">{notice.title}</strong>
            <span className="text-xs text-ink-soft">{notice.text}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 self-start rounded-xl bg-brand-soft px-3 py-1.5 text-sm font-semibold text-brand transition-colors group-hover:bg-brand group-hover:text-white">
            {notice.action.label}
            <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
          </span>
        </span>
      </Link>
    </li>
  )
}

/** En Hoy: lo que falta configurar para recibir reservas. Sin pendientes no se muestra. */
export function SetupChecklist() {
  const pending = usePanelNotices().filter((notice) => notice.group === 'setup')
  return pending.length === 0 ? null : (
    <section
      aria-labelledby="setup-title"
      data-tour="hoy-configuracion"
      className="flex flex-col overflow-hidden rounded-3xl border border-warning/20 bg-surface shadow-card"
    >
      <header className="flex items-center gap-3 bg-linear-to-r from-warning-soft to-surface px-5 py-4">
        <span
          aria-hidden="true"
          className="grid size-10 place-items-center rounded-xl bg-linear-to-br from-[#c2410c] to-[#f59e0b] text-white shadow-raised"
        >
          <Wrench className="size-5" />
        </span>
        <div className="flex flex-col">
          <h2 className="m-0 text-lg font-bold" id="setup-title">
            Para que te puedan reservar
          </h2>
          <span className="text-sm text-ink-soft">
            {pending.length === 1 ? 'Queda 1 cosa por configurar.' : `Quedan ${pending.length} cosas por configurar.`}
          </span>
        </div>
      </header>
      <ul className="m-0 grid list-none gap-2 p-4 md:grid-cols-2">
        {pending.map((notice) => (
          <NoticeItem key={notice.id} notice={notice} />
        ))}
      </ul>
    </section>
  )
}
