import type { PublicBusiness } from '../../../shared/types/contracts'

const MIN_PHONE_DIGITS = 8

/**
 * Enlace wa.me al teléfono del negocio. El backend guarda el teléfono en
 * formato internacional (+549…); sin teléfono válido no hay enlace.
 */
export function businessWhatsAppLink(business: PublicBusiness | null): string | undefined {
  const digits = (business?.telefono ?? '').replace(/\D/g, '')
  return digits.length >= MIN_PHONE_DIGITS ? `https://wa.me/${digits}` : undefined
}

export interface Benefit {
  title: string
  text: string
}

/**
 * Beneficios que se muestran al cliente. Solo describen lo que el sistema
 * realmente hace: cancelación online según el plazo del negocio, correo con
 * archivo de calendario y contacto directo.
 */
export function bookingBenefits(business: PublicBusiness | null): Benefit[] {
  const hours = business?.plazo_cancelacion_horas
  return [
    hours == null
      ? { title: 'Cambios con el negocio', text: 'Coordiná cancelaciones o cambios directamente con el local.' }
      : { title: 'Cancelación online', text: `Hasta ${hours} horas antes, desde el enlace de tu reserva.` },
    { title: 'Confirmación al instante', text: 'Te llega por correo, con un archivo para agendarlo.' },
    { title: 'Contacto directo', text: 'Si tenés dudas, escribile al negocio por WhatsApp.' },
  ]
}
