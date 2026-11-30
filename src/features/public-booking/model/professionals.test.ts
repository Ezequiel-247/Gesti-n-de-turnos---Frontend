import { describe, expect, it } from 'vitest'
import type { PublicProfessional, PublicService } from '../../../shared/types/contracts'
import { initials, isBookable, needsProfessionalChoice, professionalsFor, resolveProfessional } from './professionals'

const CORTE = { id: 1, nombre: 'Corte' } as PublicService
const ALISADO = { id: 4, nombre: 'Alisado' } as PublicService
const COLOR = { id: 3, nombre: 'Coloración' } as PublicService

const LUCIA: PublicProfessional = { id: 10, nombre: 'Lucía', servicios: [1, 3] }
const MARTIN: PublicProfessional = { id: 11, nombre: 'Martín', servicios: [1, 4] }
const EQUIPO = [LUCIA, MARTIN]

describe('profesionales por servicio (RN-19, RN-20)', () => {
  it('filtra quienes hacen el servicio', () => {
    expect(professionalsFor(CORTE, EQUIPO)).toEqual([LUCIA, MARTIN])
    expect(professionalsFor(ALISADO, EQUIPO)).toEqual([MARTIN])
    expect(professionalsFor(undefined, EQUIPO)).toEqual([])
  })

  it('solo pregunta con quién si hay más de uno', () => {
    expect(needsProfessionalChoice([LUCIA, MARTIN])).toBe(true)
    expect(needsProfessionalChoice([MARTIN])).toBe(false)
  })

  it('con un único candidato lo elige solo; con varios espera la elección', () => {
    expect(resolveProfessional([MARTIN], undefined)).toBe(MARTIN)
    expect(resolveProfessional([LUCIA, MARTIN], undefined)).toBeUndefined()
    expect(resolveProfessional([LUCIA, MARTIN], 11)).toBe(MARTIN)
    expect(resolveProfessional([MARTIN], 10)).toBe(MARTIN)
  })

  it('un servicio que nadie hace no se puede reservar', () => {
    const soloLucia = [
      { ...LUCIA, servicios: [1] },
      { ...MARTIN, servicios: [1] },
    ]
    expect(isBookable(COLOR, soloLucia)).toBe(false)
    expect(isBookable(CORTE, soloLucia)).toBe(true)
    expect(isBookable(COLOR, [])).toBe(true)
  })

  it('arma iniciales para el avatar', () => {
    expect(initials('Lucía Pérez')).toBe('LP')
    expect(initials('Martín')).toBe('M')
    expect(initials('  Ana  María  López ')).toBe('AM')
  })
})
