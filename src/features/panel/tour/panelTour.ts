import { driver, type DriveStep, type Driver, type Side } from 'driver.js'
import 'driver.js/dist/driver.css'

/** Secciones del panel que tienen su propio recorrido. */
export type TourId =
  | 'hoy'
  | 'agenda'
  | 'senas'
  | 'profesionales'
  | 'servicios'
  | 'horarios'
  | 'reportes'
  | 'nuevo-turno'
  | 'editor-profesional'
  | 'editor-servicio'
  | 'editor-franja'

interface TourStop {
  /** Valor de `data-tour` del elemento; sin valor, el paso va centrado en pantalla. */
  target?: string
  title: string
  description: string
  side?: Side
}

const TOUR_BY_PATH: Record<string, TourId> = {
  '/panel': 'hoy',
  '/panel/agenda': 'agenda',
  '/panel/senas': 'senas',
  '/panel/profesionales': 'profesionales',
  '/panel/servicios': 'servicios',
  '/panel/horarios': 'horarios',
  '/panel/reportes': 'reportes',
  '/panel/turnos/nuevo': 'nuevo-turno',
}

/** Recorrido de la pantalla abierta; fuera de las secciones (p. ej. Nuevo turno), ninguno. */
export function tourForPath(pathname: string): TourId | undefined {
  return TOUR_BY_PATH[pathname.replace(/\/$/, '') || '/']
}

/** Menú lateral y barra superior: se muestran una vez, dentro del recorrido de Hoy. */
const LAYOUT_STOPS: TourStop[] = [
  {
    target: 'nav-agenda',
    title: 'Agenda',
    description: 'Los turnos de cualquier día. Desde cada uno lo marcás como atendido, lo reprogramás o lo cancelás.',
    side: 'right',
  },
  {
    target: 'nav-senas',
    title: 'Señas',
    description:
      'Los comprobantes que mandan los clientes. Abrís uno, lo comparás con el turno y validás o rechazás la seña.',
    side: 'right',
  },
  {
    target: 'nav-profesionales',
    title: 'Profesionales',
    description: 'Quiénes atienden en el negocio y qué servicios hace cada uno.',
    side: 'right',
  },
  {
    target: 'nav-servicios',
    title: 'Servicios',
    description: 'Lo que ofrecés: duración, precio, si pedís seña y quién lo hace.',
    side: 'right',
  },
  {
    target: 'nav-horarios',
    title: 'Horarios',
    description:
      'Los días y horas de cada profesional, con sus descansos. Los clientes solo reservan dentro de estas franjas.',
    side: 'right',
  },
  {
    target: 'nav-reportes',
    title: 'Reportes',
    description: 'Los números de un día y la exportación de los turnos de un período.',
    side: 'right',
  },
  {
    target: 'notificaciones',
    title: 'Notificaciones',
    description:
      'Lo que necesita tu atención: comprobantes por revisar, configuración pendiente y turnos de mañana sin seña.',
    side: 'bottom',
  },
  {
    target: 'nuevo-turno',
    title: 'Nuevo turno',
    description: 'Para cargar a mano un turno que te pidieron por teléfono o en persona.',
    side: 'bottom',
  },
  {
    target: 'pagina-reservas',
    title: 'Tu página de reservas',
    description: 'Lo que ven tus clientes para reservar solos. Se abre en otra pestaña.',
    side: 'bottom',
  },
]

/** Cierre común: dónde repetir el recorrido. */
const REPEAT_STOP: TourStop = {
  target: 'tour',
  title: '¿Lo querés ver de nuevo?',
  description: 'Tocá este botón en cualquier sección y te mostramos cómo se usa esa pantalla.',
  side: 'bottom',
}

/** Cierre de los formularios en panel lateral: su propio botón de ayuda. */
const EDITOR_REPEAT_STOP: TourStop = {
  target: 'drawer-ayuda',
  title: '¿Lo querés ver de nuevo?',
  description: 'Tocá este botón y te volvemos a mostrar cómo se completa el formulario.',
  side: 'left',
}

/** Pasos de cada sección y formulario: solo funciones que el panel tiene de verdad. */
const SECTION_STOPS: Record<TourId, TourStop[]> = {
  hoy: [
    {
      title: 'Bienvenido a tu panel',
      description: 'Te mostramos dónde está cada cosa. Podés salir cuando quieras con Esc.',
    },
    {
      target: 'hoy-configuracion',
      title: 'Lo que falta configurar',
      description:
        'Si algo impide que te reserven (un servicio sin profesional, alguien sin horarios), aparece acá con el botón para resolverlo.',
    },
    {
      target: 'hoy-resumen',
      title: 'El día en números',
      description:
        'Cuántos turnos hay hoy, cuántos ya atendiste, los comprobantes por validar y lo que llevás cobrado.',
    },
    {
      target: 'hoy-comprobantes',
      title: 'Comprobantes para validar',
      description:
        'Las señas que mandaron los clientes para los próximos días. Validala desde acá o abrí el comprobante para revisarlo.',
    },
    {
      target: 'hoy-proximos',
      title: 'Próximos turnos',
      description:
        'Los turnos de hoy que todavía no terminaron, en orden. Cuando el cliente se va, marcalo como atendido.',
    },
    {
      target: 'ver-agenda',
      title: 'Agenda completa',
      description: 'Para ver otros días o los turnos que ya pasaron.',
      side: 'bottom',
    },
    ...LAYOUT_STOPS,
  ],
  agenda: [
    {
      target: 'agenda-fecha',
      title: 'Elegí el día',
      description: 'Movete con las flechas o elegí una fecha en el calendario. "Hoy" te devuelve al día actual.',
      side: 'bottom',
    },
    {
      target: 'agenda-estado',
      title: 'Filtrá por estado',
      description: 'Mirá solo los pendientes de seña, los confirmados, los atendidos o los cancelados.',
      side: 'bottom',
    },
    {
      target: 'agenda-profesional',
      title: 'Agenda de cada profesional',
      description: 'Todos juntos o la agenda de una sola persona del equipo.',
      side: 'bottom',
    },
    {
      target: 'agenda-resumen',
      title: 'Resumen del día',
      description: 'Cuántos turnos hay y cuántos están confirmados o esperando la seña.',
      side: 'bottom',
    },
    {
      target: 'turno',
      title: 'Cada turno',
      description:
        'Horario, cliente, servicio, profesional, estado de la seña y precio. El color del borde indica el estado.',
      side: 'bottom',
    },
    {
      target: 'turno-accion',
      title: 'La acción principal',
      description: 'Según el estado: validar la seña si llegó el comprobante, o marcarlo atendido si está confirmado.',
      side: 'left',
    },
    {
      target: 'turno-detalle',
      title: 'Más opciones',
      description:
        'Abrí el detalle para ver los datos del cliente, el comprobante, y para reprogramar o cancelar el turno.',
      side: 'left',
    },
  ],
  senas: [
    {
      target: 'senas-pestanas',
      title: 'Las señas, ordenadas',
      description:
        'Por validar: comprobantes que esperan tu revisión. Sin comprobante: turnos con seña que todavía no la mandaron. Validadas y Rechazadas: el historial.',
      side: 'bottom',
    },
    {
      target: 'sena',
      title: 'Cada seña',
      description: 'El turno, el cliente y el monto. La etiqueta te avisa si el turno es hoy, mañana o si ya pasó.',
      side: 'right',
    },
    {
      target: 'sena-accion',
      title: 'Qué podés hacer',
      description:
        'Con comprobante, lo abrís al costado para compararlo con el turno y validarlo o rechazarlo. Sin comprobante, llamás al cliente o cancelás el turno para liberar el horario.',
      side: 'top',
    },
  ],
  profesionales: [
    {
      target: 'nuevo-profesional',
      title: 'Sumá a tu equipo',
      description: 'Cargá a cada persona que atiende y elegí qué servicios hace.',
      side: 'bottom',
    },
    {
      target: 'profesional',
      title: 'Cada profesional',
      description: 'Su nombre, si está activo y los servicios que hace.',
      side: 'right',
    },
    {
      target: 'profesional-semana',
      title: 'Su semana',
      description:
        'Los días que atiende y las horas totales. Si no tiene horarios, te avisa y te lleva a cargarlos: sin horarios nadie puede reservarle.',
      side: 'right',
    },
    {
      target: 'profesional-acciones',
      title: 'Editar, pausar o eliminar',
      description:
        'Desactivalo si deja de atender por un tiempo: sus turnos se conservan. Solo se puede eliminar a quien no tiene turnos.',
      side: 'top',
    },
  ],
  servicios: [
    {
      target: 'nuevo-servicio',
      title: 'Nuevo servicio',
      description: 'Nombre, duración, precio, si pedís seña y qué profesionales lo hacen.',
      side: 'bottom',
    },
    {
      target: 'servicios-resumen',
      title: 'Tu catálogo',
      description: 'Cuántos servicios tenés y cuántos se ven en la página de reservas.',
      side: 'bottom',
    },
    {
      target: 'servicios-filtros',
      title: 'Filtrá y buscá',
      description: 'Por publicación o por tipo de seña, o escribí el nombre.',
      side: 'bottom',
    },
    {
      target: 'servicio',
      title: 'Cada servicio',
      description: 'Duración, precio y seña: obligatoria (el turno se confirma al validarla), opcional o sin seña.',
      side: 'bottom',
    },
    {
      target: 'servicio-visible',
      title: 'Visible u oculto',
      description: 'Ocultalo para que no aparezca en la página de reservas, sin perder sus datos ni sus turnos.',
      side: 'left',
    },
    {
      target: 'servicio-acciones',
      title: 'Editar o eliminar',
      description:
        'Cambiá precio, duración, seña o quién lo hace. Los turnos ya reservados mantienen el precio con el que se reservaron.',
      side: 'left',
    },
  ],
  horarios: [
    {
      target: 'horarios-profesional',
      title: 'Elegí a quién',
      description: 'Cada profesional tiene sus propios horarios.',
      side: 'bottom',
    },
    {
      target: 'horarios-resumen',
      title: 'Su semana en números',
      description: 'Cuántos días atiende, cuántas horas en total y cuántos descansos tiene.',
      side: 'bottom',
    },
    {
      target: 'franja',
      title: 'Las franjas',
      description:
        'Cada barra es un rango en el que atiende; lo naranja son los descansos. Tocala para cambiar las horas o agregar descansos.',
      side: 'bottom',
    },
    {
      target: 'franja-dia',
      title: 'Otra franja ese día',
      description: 'Por ejemplo, si atendés de mañana y de tarde por separado.',
      side: 'left',
    },
    {
      target: 'agregar-franja',
      title: 'Agregar franja',
      description: 'Elegí el día y el horario. Los clientes solo pueden reservar dentro de las franjas.',
      side: 'bottom',
    },
  ],
  'nuevo-turno': [
    {
      title: 'Cargar un turno a mano',
      description:
        'Para los turnos que te piden por teléfono, WhatsApp o en el local. Queda en la agenda igual que una reserva online.',
    },
    {
      target: 'turno-servicio',
      title: 'El servicio',
      description: 'Define cuánto dura el turno y cuánto cuesta.',
      side: 'bottom',
    },
    {
      target: 'turno-profesional',
      title: 'Con quién',
      description: 'Solo aparecen los profesionales que hacen ese servicio.',
      side: 'bottom',
    },
    {
      target: 'turno-fecha',
      title: 'Fecha y hora',
      description: 'Elegí el día y escribí la hora de inicio, o tocá uno de los horarios libres que aparecen debajo.',
      side: 'bottom',
    },
    {
      target: 'turno-cliente',
      title: 'Los datos del cliente',
      description:
        'Nombre, apellido y teléfono; el email es opcional. Si el turno lo pidió otra persona, como un familiar, marcalo abajo.',
      side: 'left',
    },
    {
      target: 'turno-crear',
      title: 'Crear turno',
      description: 'Si pediste seña, el turno queda pendiente hasta que se registre y valide el pago.',
      side: 'top',
    },
  ],
  'editor-profesional': [
    {
      target: 'profesional-nombre',
      title: 'Nombre visible',
      description: 'Es el que ven los clientes cuando eligen con quién atenderse.',
      side: 'left',
    },
    {
      target: 'profesional-activo',
      title: 'Recibe reservas nuevas',
      description: 'Destildalo si se toma vacaciones o deja de atender. Los turnos que ya tiene se mantienen.',
      side: 'left',
    },
    {
      target: 'profesional-servicios',
      title: 'Servicios que hace',
      description:
        'Solo aparece como opción en los servicios que marques. Si es el único profesional activo, hace todos.',
      side: 'left',
    },
    {
      target: 'guardar',
      title: 'Guardar',
      description: 'Después cargale los horarios en la sección Horarios: sin horarios nadie le puede reservar.',
      side: 'top',
    },
  ],
  'editor-servicio': [
    {
      target: 'servicio-nombre',
      title: 'Nombre',
      description: 'Así lo ven los clientes en la página de reservas.',
      side: 'left',
    },
    {
      target: 'servicio-duracion',
      title: 'Duración',
      description: 'Cuánto tiempo ocupa en la agenda. Los horarios que se ofrecen se calculan con esta duración.',
      side: 'left',
    },
    {
      target: 'servicio-precio',
      title: 'Precio',
      description: 'Debajo del campo te mostramos cómo se va a guardar el importe.',
      side: 'left',
    },
    {
      target: 'servicio-sena',
      title: 'Seña',
      description:
        'Sin seña; opcional, si el cliente elige pagarla; u obligatoria, y el turno queda pendiente hasta que validás el comprobante. Si pedís seña, indicá el mínimo.',
      side: 'left',
    },
    {
      target: 'servicio-publicado',
      title: 'Visible para reservar',
      description: 'Si lo destildás, el servicio queda guardado pero no aparece en la página de reservas.',
      side: 'left',
    },
    {
      target: 'servicio-quien',
      title: 'Quién lo hace',
      description: 'Elegí qué profesionales lo hacen. Si no lo hace nadie, los clientes no lo pueden reservar.',
      side: 'left',
    },
    {
      target: 'guardar',
      title: 'Guardar',
      description: 'Los cambios se ven en la página de reservas apenas guardás.',
      side: 'top',
    },
  ],
  'editor-franja': [
    {
      target: 'franja-profesional',
      title: 'Profesional',
      description: 'De quién es este horario.',
      side: 'left',
    },
    {
      target: 'franja-dia',
      title: 'Día',
      description: 'El día de la semana: la franja se repite todas las semanas.',
      side: 'left',
    },
    {
      target: 'franja-horas',
      title: 'Desde y hasta',
      description:
        'El rango en el que atiende. Podés crear varias franjas el mismo día, siempre que no se superpongan.',
      side: 'left',
    },
    {
      target: 'franja-descansos',
      title: 'Descansos',
      description:
        'Horarios dentro de la franja en los que no se reservan turnos, como el almuerzo. Se agregan una vez guardada la franja.',
      side: 'left',
    },
    {
      target: 'guardar',
      title: 'Guardar',
      description: 'Los clientes ven los horarios nuevos apenas guardás.',
      side: 'top',
    },
  ],
  reportes: [
    {
      target: 'reporte-dia',
      title: 'Elegí el día',
      description: 'Con las flechas o el calendario.',
      side: 'bottom',
    },
    {
      target: 'reporte-indicadores',
      title: 'Los números del día',
      description: 'Turnos, atendidos, cancelados, señas cobradas y el total de lo atendido.',
      side: 'bottom',
    },
    {
      target: 'exportar',
      title: 'Exportar a Excel',
      description:
        'Descargá los turnos de un período con cliente, servicio, profesional, precio, estado y seña. Al final suma el total de los turnos atendidos.',
      side: 'top',
    },
  ],
}

/** Elemento del paso, o null si no existe o está oculto (por ejemplo, el menú en el celular). */
function visibleTarget(target: string): Element | null {
  const element = document.querySelector(`[data-tour="${target}"]`)
  return element && element.getClientRects().length > 0 ? element : null
}

/** Pasos de driver.js: se saltean los que apuntan a algo que no está en pantalla. */
function tourSteps(id: TourId): DriveStep[] {
  const closing = id.startsWith('editor-') ? EDITOR_REPEAT_STOP : REPEAT_STOP
  return [...SECTION_STOPS[id], closing]
    .filter((stop) => !stop.target || visibleTarget(stop.target))
    .map((stop) => ({
      element: stop.target && `[data-tour="${stop.target}"]`,
      popover: { title: stop.title, description: stop.description, side: stop.side, align: 'start' },
    }))
}

const seenKey = (id: TourId) => `panel-tour-visto:${id}`

let active: Driver | undefined

/** Arranca el recorrido de la sección (cerrando otro abierto) y lo marca como visto. */
export function startTour(id: TourId): void {
  localStorage.setItem(seenKey(id), '1')
  active?.destroy()
  active = driver({
    steps: tourSteps(id),
    showProgress: true,
    progressText: '{{current}} de {{total}}',
    nextBtnText: 'Siguiente',
    prevBtnText: 'Anterior',
    doneBtnText: 'Listo',
    popoverClass: 'panel-tour',
    overlayColor: '#120e3d',
    overlayOpacity: 0.55,
    stagePadding: 6,
    stageRadius: 14,
  })
  active.drive()
}

/** La persona todavía no vio el recorrido de esa sección en este navegador. */
export function isFirstVisit(id: TourId): boolean {
  return localStorage.getItem(seenKey(id)) === null
}
