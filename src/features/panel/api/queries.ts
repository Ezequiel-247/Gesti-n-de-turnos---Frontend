import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { successToast } from '../../../shared/api/mutationMeta'
import type {
  AdminBreak,
  AdminBreakInput,
  AdminProfessional,
  AdminProfessionalInput,
  AdminProfessionalsResponse,
  AdminSchedule,
  AdminScheduleInput,
  AdminSchedulesResponse,
  AdminServiceInput,
  AdminServicesResponse,
  CreateManualBookingInput,
  PanelTurnsResponse,
  PublicService,
  TurnAction,
  TurnDetails,
} from '../../../shared/types/contracts'
import { removeBreak, sortSchedules, upsertBreak, upsertSchedule } from '../schedules/model/schedules'
import { upsertService } from '../services/model/catalog'
import type { StaffChange } from '../services/model/serviceStaff'
import {
  createPanelBreak,
  createPanelSchedule,
  deletePanelBreak,
  deletePanelSchedule,
  getPanelSchedules,
  updatePanelBreak,
  updatePanelSchedule,
} from './schedule.api'
import { createPanelService, deletePanelService, getPanelServices, updatePanelService } from './services.api'
import { downloadTurnsReport, getDailyReport } from './reports.api'
import {
  createManualBooking,
  getPanelTurn,
  getPanelTurnAvailability,
  getPanelTurns,
  performTurnAction,
  reschedulePanelTurn,
  type TurnFilters,
} from './turns.api'
import {
  createPanelProfessional,
  deletePanelProfessional,
  getPanelProfessionals,
  updatePanelProfessional,
} from './professionals.api'

export const panelKeys = {
  services: ['panel', 'services'] as const,
  schedules: ['panel', 'schedules'] as const,
  allTurns: ['panel', 'turns'] as const,
  turns: (filters: TurnFilters) => ['panel', 'turns', filters] as const,
  professionals: ['panel', 'professionals'] as const,
  turn: (turnId: number) => ['panel', 'turn', turnId] as const,
  dailyReport: (date: string) => ['panel', 'report', date] as const,
  turnTimes: (turnId: number, date: string) => ['panel', 'turn', turnId, 'times', date] as const,
}

/** Catálogo completo del negocio, activos e inactivos. */
export function usePanelServices() {
  return useQuery({ queryKey: panelKeys.services, queryFn: getPanelServices })
}

/** Actualiza el catálogo en caché sin volver a pedirlo. */
function useServicesCache() {
  const queryClient = useQueryClient()
  return (change: (services: PublicService[]) => PublicService[]) =>
    queryClient.setQueryData<AdminServicesResponse>(
      panelKeys.services,
      (current) => current && { servicios: change(current.servicios) },
    )
}

interface SaveServiceVariables {
  serviceId?: number
  input: AdminServiceInput
}

/** Crea un servicio, o lo actualiza si llega `serviceId`. */
export function useSaveService() {
  const updateCache = useServicesCache()
  return useMutation({
    mutationFn: ({ serviceId, input }: SaveServiceVariables) =>
      serviceId === undefined ? createPanelService(input) : updatePanelService(serviceId, input),
    onSuccess: ({ servicio }) => updateCache((services) => upsertService(services, servicio)),
    meta: successToast(({ servicio }: { servicio: PublicService }, { serviceId }: SaveServiceVariables) =>
      serviceId === undefined ? `Servicio «${servicio.nombre}» creado` : `Cambios en «${servicio.nombre}» guardados`,
    ),
  })
}

/** Publica u oculta un servicio. */
export function useToggleService() {
  const updateCache = useServicesCache()
  return useMutation({
    mutationFn: (service: PublicService) => updatePanelService(service.id, { esta_activo: !service.activo }),
    onSuccess: ({ servicio }) => updateCache((services) => upsertService(services, servicio)),
    meta: successToast(({ servicio }: { servicio: PublicService }) =>
      servicio.activo
        ? `«${servicio.nombre}» ya se puede reservar`
        : `«${servicio.nombre}» quedó oculto de la página de reservas`,
    ),
  })
}

/** Elimina un servicio sin turnos; con historial la API responde 409. */
export function useDeleteService() {
  const updateCache = useServicesCache()
  return useMutation({
    mutationFn: (service: PublicService) => deletePanelService(service.id),
    onSuccess: (_, service) => updateCache((services) => services.filter((item) => item.id !== service.id)),
    meta: successToast((_: unknown, service: PublicService) => `Servicio «${service.nombre}» eliminado`),
  })
}

/** Franjas de atención con sus descansos, ordenadas por día y hora. */
export function usePanelSchedules() {
  return useQuery({
    queryKey: panelKeys.schedules,
    queryFn: getPanelSchedules,
    select: (data) => sortSchedules(data.horarios),
  })
}

/** Actualiza las franjas en caché sin volver a pedirlas. */
function useSchedulesCache() {
  const queryClient = useQueryClient()
  return (change: (schedules: AdminSchedule[]) => AdminSchedule[]) =>
    queryClient.setQueryData<AdminSchedulesResponse>(
      panelKeys.schedules,
      (current) => current && { horarios: change(current.horarios) },
    )
}

/** Todas las escrituras de horarios comparten clave para saber si hay una en curso. */
export const scheduleMutationKey = ['panel', 'schedules', 'write'] as const

/** Crea una franja, o la edita si llega `scheduleId`. */
export function useSaveSchedule() {
  const updateCache = useSchedulesCache()
  return useMutation({
    mutationKey: scheduleMutationKey,
    mutationFn: ({ scheduleId, input }: { scheduleId?: number; input: AdminScheduleInput }) =>
      scheduleId === undefined ? createPanelSchedule(input) : updatePanelSchedule(scheduleId, input),
    onSuccess: ({ horario }) => updateCache((schedules) => upsertSchedule(schedules, horario)),
    meta: successToast((_: unknown, { scheduleId }: { scheduleId?: number }) =>
      scheduleId === undefined ? 'Franja agregada' : 'Franja actualizada',
    ),
  })
}

/** Crea un descanso en la franja, o lo edita si llega `breakId`. */
export function useSaveBreak() {
  const updateCache = useSchedulesCache()
  return useMutation({
    mutationKey: scheduleMutationKey,
    mutationFn: ({ scheduleId, breakId, input }: { scheduleId: number; breakId?: number; input: AdminBreakInput }) =>
      breakId === undefined ? createPanelBreak(scheduleId, input) : updatePanelBreak(breakId, input),
    onSuccess: ({ descanso }) => updateCache((schedules) => upsertBreak(schedules, descanso)),
    meta: successToast((_: unknown, { breakId }: { breakId?: number }) =>
      breakId === undefined ? 'Descanso agregado' : 'Descanso actualizado',
    ),
  })
}

/** Elimina una franja y sus descansos. */
export function useDeleteSchedule() {
  const updateCache = useSchedulesCache()
  return useMutation({
    mutationKey: scheduleMutationKey,
    mutationFn: (schedule: AdminSchedule) => deletePanelSchedule(schedule.id),
    onSuccess: (_, schedule) => updateCache((schedules) => schedules.filter((item) => item.id !== schedule.id)),
    meta: successToast(() => 'Franja eliminada'),
  })
}

/** Quita un descanso. */
export function useDeleteBreak() {
  const updateCache = useSchedulesCache()
  return useMutation({
    mutationKey: scheduleMutationKey,
    mutationFn: (rest: AdminBreak) => deletePanelBreak(rest.id),
    onSuccess: (_, rest) => updateCache((schedules) => removeBreak(schedules, rest.id)),
    meta: successToast(() => 'Descanso quitado'),
  })
}

/** Turnos de un día, opcionalmente de un estado. */
export function usePanelTurns(filters: TurnFilters) {
  return useQuery({
    queryKey: panelKeys.turns(filters),
    queryFn: () => getPanelTurns(filters),
    enabled: Boolean(filters.fecha || (filters.desde && filters.hasta)),
  })
}

/** Profesionales del negocio, activos e inactivos, por nombre. */
export function usePanelProfessionals() {
  return useQuery({
    queryKey: panelKeys.professionals,
    queryFn: getPanelProfessionals,
    select: (data) => data.profesionales,
  })
}

const TURN_ACTION_MESSAGES: Record<TurnAction, string> = {
  cancelar: 'Turno cancelado: el horario quedó libre',
  validar_sena: 'Seña validada: el turno quedó confirmado',
  rechazar_comprobante: 'Comprobante rechazado',
  marcar_atendido: 'Turno marcado como atendido',
  reenviar_confirmacion: 'Confirmación reenviada al cliente',
}

/** Ejecuta una acción sobre el turno y lo reemplaza en todas las listas en caché. */
export function useTurnAction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ turn, action }: { turn: TurnDetails; action: TurnAction }) => performTurnAction(turn.id, action),
    onSuccess: ({ turno }) =>
      queryClient.setQueriesData<PanelTurnsResponse>(
        { queryKey: panelKeys.allTurns },
        (current) => current && { turnos: current.turnos.map((item) => (item.id === turno.id ? turno : item)) },
      ),
    meta: successToast((_: unknown, { action }: { action: TurnAction }) => TURN_ACTION_MESSAGES[action]),
  })
}

/** Registra un turno manual; las agendas en caché vuelven a pedirse. */
export function useCreateManualBooking() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateManualBookingInput) => createManualBooking(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: panelKeys.allTurns }),
    meta: successToast(() => 'Turno creado'),
  })
}

/** Un turno del negocio con los datos del cliente. */
export function usePanelTurn(turnId: number) {
  return useQuery({
    queryKey: panelKeys.turn(turnId),
    queryFn: () => getPanelTurn(turnId),
    enabled: turnId > 0,
    select: (data) => data.turno,
  })
}

/** Horarios libres para mover el turno, sin contarlo a él mismo. */
export function useTurnAvailability(turnId: number | undefined, date: string) {
  const ready = turnId !== undefined && Boolean(date)
  return useQuery({
    queryKey: panelKeys.turnTimes(turnId ?? 0, date),
    queryFn: ({ signal }) => getPanelTurnAvailability(turnId ?? 0, date, signal),
    enabled: ready,
    select: (data) => data.horarios,
  })
}

/** Reprograma el turno; las agendas en caché vuelven a pedirse. */
export function useRescheduleTurn(turnId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ fecha, hora_inicio }: { fecha: string; hora_inicio: string }) =>
      reschedulePanelTurn(turnId, { accion: 'reprogramar', fecha, hora_inicio }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: panelKeys.allTurns }),
    meta: successToast(() => 'Turno reprogramado'),
  })
}

/** Reporte del día (CU-07). */
export function useDailyReport(date: string) {
  return useQuery({
    queryKey: panelKeys.dailyReport(date),
    queryFn: () => getDailyReport(date),
    enabled: Boolean(date),
    select: (data) => data.reporte,
  })
}

/** Descarga el Excel de turnos del rango. */
export function useTurnsExport() {
  return useMutation({
    mutationFn: ({ from, to }: { from: string; to: string }) => downloadTurnsReport(from, to),
    meta: successToast(() => 'Excel descargado: buscalo en tus descargas'),
  })
}

/**
 * Guarda los profesionales en caché y refresca los datos públicos: la reserva
 * muestra quién atiende cada servicio.
 */
function useProfessionalsCache() {
  const queryClient = useQueryClient()
  return (change: (professionals: AdminProfessional[]) => AdminProfessional[]) => {
    queryClient.setQueryData<AdminProfessionalsResponse>(
      panelKeys.professionals,
      (current) => current && { profesionales: change(current.profesionales) },
    )
    void queryClient.invalidateQueries({ queryKey: ['public-booking'] })
  }
}

function upsertProfessional(professionals: AdminProfessional[], saved: AdminProfessional): AdminProfessional[] {
  const others = professionals.filter((item) => item.id !== saved.id)
  return [...others, saved].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es-AR'))
}

interface SaveProfessionalVariables {
  professionalId?: number
  input: Partial<AdminProfessionalInput>
}

/** Aviso al guardar: alta, pausa o reactivación (solo cambia `esta_activo`), o edición. */
function professionalSavedMessage(
  { profesional }: { profesional: AdminProfessional },
  variables: SaveProfessionalVariables,
): string {
  const { nombre, activo } = profesional
  const onlyToggled = Object.keys(variables.input).join() === 'esta_activo'
  const messages: [boolean, string][] = [
    [variables.professionalId === undefined, `${nombre} se sumó al equipo`],
    [onlyToggled && activo, `${nombre} vuelve a recibir reservas`],
    [onlyToggled, `${nombre} dejó de recibir reservas nuevas`],
  ]
  return messages.find(([applies]) => applies)?.[1] ?? `Cambios de ${nombre} guardados`
}

/** Crea un profesional, o lo edita si llega `professionalId`. */
export function useSaveProfessional() {
  const updateCache = useProfessionalsCache()
  return useMutation({
    mutationFn: ({ professionalId, input }: SaveProfessionalVariables) =>
      professionalId === undefined
        ? createPanelProfessional(input as AdminProfessionalInput)
        : updatePanelProfessional(professionalId, input),
    onSuccess: ({ profesional }) => updateCache((items) => upsertProfessional(items, profesional)),
    meta: successToast(professionalSavedMessage),
  })
}

/** Asigna un servicio a varios profesionales a la vez: actualiza solo a quienes cambian. */
export function useAssignServiceStaff() {
  const updateCache = useProfessionalsCache()
  return useMutation({
    // De a uno: cada edición bloquea el negocio y en SQLite dos escrituras a la vez fallan.
    mutationFn: async (changes: StaffChange[]) => {
      const responses = []
      for (const change of changes) {
        responses.push(await updatePanelProfessional(change.professionalId, { servicios: change.servicios }))
      }
      return responses
    },
    onSuccess: (responses) =>
      updateCache((items) => responses.reduce((list, { profesional }) => upsertProfessional(list, profesional), items)),
  })
}

/** Elimina un profesional sin turnos; con historial la API responde 409. */
export function useDeleteProfessional() {
  const updateCache = useProfessionalsCache()
  return useMutation({
    mutationFn: (professional: AdminProfessional) => deletePanelProfessional(professional.id),
    onSuccess: (_, professional) => updateCache((items) => items.filter((item) => item.id !== professional.id)),
    meta: successToast(
      (_: unknown, professional: AdminProfessional) => `${professional.nombre} ya no está en el equipo`,
    ),
  })
}
