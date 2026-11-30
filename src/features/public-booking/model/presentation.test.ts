import { Hand, Palette, Scissors, Wind } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import type { PublicBusiness } from '../../../shared/types/contracts'
import { bookingBenefits, businessWhatsAppLink } from './business'
import { serviceIcon } from './serviceIcon'

function business(changes: Partial<PublicBusiness> = {}): PublicBusiness {
  return {
    nombre: 'Peluquería Demo',
    rubro: 'Peluquería',
    telefono: '+5491112345678',
    direccion: 'Av. de Mayo 1234',
    email: '',
    alias: '',
    plazo_cancelacion_horas: 24,
    intervalo_inicios_minutos: 30,
    ...changes,
  }
}

describe('presentación de la reserva', () => {
  it('elige el ícono por palabras del nombre, sin acentos ni mayúsculas', () => {
    expect(serviceIcon('Coloración y brushing')).toBe(Palette)
    expect(serviceIcon('ALISADO')).toBe(Wind)
    expect(serviceIcon('Uñas esculpidas')).toBe(Hand)
    expect(serviceIcon('Barba')).toBe(Scissors)
  })

  it('arma el enlace de WhatsApp solo con un teléfono válido', () => {
    expect(businessWhatsAppLink(business())).toBe('https://wa.me/5491112345678')
    expect(businessWhatsAppLink(business({ telefono: '' }))).toBeUndefined()
    expect(businessWhatsAppLink(null)).toBeUndefined()
  })

  it('los beneficios reflejan el plazo real de cancelación', () => {
    expect(bookingBenefits(business())[0].text).toContain('24 horas')
    expect(bookingBenefits(business({ plazo_cancelacion_horas: null }))[0].title).toBe('Cambios con el negocio')
  })
})
