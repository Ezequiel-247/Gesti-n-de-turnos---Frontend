export type Money = string
export type DepositMode = 'sin_sena' | 'opcional' | 'obligatoria'

export interface PublicService {
  id: number
  nombre: string
  duracion_minutos: number
  precio: Money
  modalidad_sena: DepositMode
  modalidad_sena_label: string
  monto_sena: Money
  activo: boolean
}

export interface AdminServiceInput {
  nombre: string
  duracion_servicio: number
  precio: Money
  modalidad_sena: DepositMode
  monto_sena: Money
  esta_activo: boolean
}

export interface AdminServicesResponse {
  servicios: PublicService[]
}

export interface AdminServiceResponse {
  servicio: PublicService
}

export interface AdminBreak {
  id: number
  hora_inicio: string
  hora_fin: string
}

export interface AdminSchedule {
  id: number
  profesional_id: number
  dia_semana: number
  hora_inicio: string
  hora_fin: string
  descansos: AdminBreak[]
}

export interface AdminSchedulesResponse {
  horarios: AdminSchedule[]
}

export interface AdminScheduleResponse {
  horario: AdminSchedule
}

export interface AdminBreakResponse {
  descanso: AdminBreak & { horario_id: number }
}

export interface AdminScheduleInput {
  /** Opcional si el negocio tiene un solo profesional (ADR 0009). */
  profesional?: number
  dia_semana: number
  hora_inicio: string
  hora_fin: string
}

export interface AdminBreakInput {
  hora_inicio: string
  hora_fin: string
}

export interface PublicBusiness {
  nombre: string
  rubro: string
  telefono: string
  direccion: string
  email: string
  alias: string
  plazo_cancelacion_horas: number | null
  intervalo_inicios_minutos: number
}

export interface PublicProfessional {
  id: number
  nombre: string
  servicios: number[]
}

export interface PublicServicesResponse {
  negocio: PublicBusiness | null
  servicios: PublicService[]
  profesionales: PublicProfessional[]
}

export interface AvailabilityDay {
  fecha: string
  completo: boolean
}

export interface AvailabilityDaysResponse {
  servicio_id: number | null
  profesional_id: number | null
  dias: AvailabilityDay[]
}

export interface ServiceAvailabilityResponse {
  servicio_id: number
  fecha: string
  horarios: string[]
}

export interface PanelTurnAvailabilityResponse {
  turno_id: number
  fecha: string
  horarios: string[]
}

export interface CreateBookingInput {
  servicio: string
  fecha: string
  hora_inicio: string
  nombre: string
  apellido: string
  telefono: string
  email: string
  profesional?: number
  reservado_por?: string
  abonar_sena?: boolean
  monto_sena?: Money
}

export interface CreateManualBookingInput extends Omit<CreateBookingInput, 'email'> {
  email?: string
}

export interface BookingCreationResponse {
  turno: TurnDetails
  codigo_cancelacion: string
  calendario_url: string
  whatsapp_url: string | null
}

export interface TurnDetails {
  id: number
  fecha: string
  hora_inicio: string
  hora_fin: string
  estado: string
  servicio: { id: number; nombre: string }
  profesional: { id: number; nombre: string }
  precio_cobrado: Money
  monto_sena: Money
  sena_recibida: boolean
  servicio_pagado: boolean
  saldo_pendiente: Money
  comprobante_adjunto: boolean
  estado_comprobante: string
  notificado?: boolean
  cliente?: {
    id: number
    nombre: string
    apellido: string
    telefono: string
    email: string
    reservado_por: string
  }
}

export interface TurnResponse {
  turno: TurnDetails
}

export interface PanelTurnsResponse {
  turnos: TurnDetails[]
}

/** Profesional tal como lo administra el panel (ADR 0009). */
export interface AdminProfessional {
  id: number
  nombre: string
  activo: boolean
  servicios: number[]
}

export interface AdminProfessionalsResponse {
  profesionales: AdminProfessional[]
}

export interface AdminProfessionalResponse {
  profesional: AdminProfessional
}

export interface AdminProfessionalInput {
  nombre: string
  esta_activo: boolean
  servicios: number[]
}

export type TurnAction =
  | 'cancelar'
  | 'validar_sena'
  | 'rechazar_comprobante'
  | 'marcar_atendido'
  | 'reenviar_confirmacion'

export interface DailyReport {
  fecha: string
  cantidad_turnos: number
  atendidos: number
  cancelados: number
  senas_cobradas: Money
  total_dia: Money
}

export interface DailyReportResponse {
  reporte: DailyReport
}

export interface CancellationResponse {
  detail: string
  turno: TurnDetails
}

export interface ApiContact {
  telefono: string
  email: string
}

export interface SignInInput {
  email: string
  password: string
}

export interface PanelSessionResponse {
  usuario: {
    id: number
    email: string
    nombre: string
  }
}
