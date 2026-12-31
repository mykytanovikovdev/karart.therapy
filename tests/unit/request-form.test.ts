import { describe, expect, it } from 'vitest'

import { findMistakes, hasMistakes, readAnswers } from '@/lib/requests/form'

const complete = {
  name: ' Мария ',
  contactMethod: 'telegram',
  contact: '@example_name',
  preferredTime: 'По будням',
  consent: 'on',
}

const fill = (answers: Record<string, string> = {}) => {
  const form = new FormData()
  for (const [name, value] of Object.entries({ ...complete, ...answers })) form.set(name, value)
  return form
}

const wrongFields = (answers: Record<string, string>) => {
  const mistakes = findMistakes(fill(answers))
  return Object.keys(mistakes).filter((name) => mistakes[name as keyof typeof mistakes])
}

describe('the request form', () => {
  it('needs only a name, a contact, a time and a consent', () => {
    expect(hasMistakes(findMistakes(fill()))).toBe(false)
    expect(readAnswers(fill())).toEqual({
      name: 'Мария',
      contactMethod: 'telegram',
      contact: '@example_name',
      confirmationEmail: undefined,
      preferredTime: 'По будням',
      message: undefined,
      age: undefined,
      gender: undefined,
      consent: true,
    })
  })

  it('does not ask about the time when a person books an event, which has its own', () => {
    expect(wrongFields({ preferredTime: '' })).toEqual(['preferredTime'])
    expect(wrongFields({ preferredTime: '', event: '1', age: '30' })).toEqual([])
  })

  it('needs the age of an adult for an event', () => {
    expect(wrongFields({ event: '1' })).toEqual(['age'])
    expect(wrongFields({ event: '1', age: '17' })).toEqual(['age'])
    expect(wrongFields({ event: '1', age: '18' })).toEqual([])
    // The field is not optional there, so nobody is told to leave it empty.
    expect(findMistakes(fill({ event: '1', age: 'много' })).age).toBe('Напиши число, например 30')
  })

  it('reads nothing about health when an event is booked', () => {
    const answers = readAnswers(fill({ event: '1', message: 'Private', age: '30', gender: 'male' }))
    expect(answers).toEqual({
      name: 'Мария',
      contactMethod: 'telegram',
      contact: '@example_name',
      confirmationEmail: undefined,
      age: 30,
      consent: true,
    })
  })

  it('names only what is wrong, so the first name is the field to go to', () => {
    expect(Object.keys(findMistakes(fill({ age: '30', consent: '' })))).toEqual(['consent'])
  })

  it('names every gap at once', () => {
    expect(Object.keys(findMistakes(new FormData())).sort()).toEqual([
      'consent',
      'contactMethod',
      'name',
      'preferredTime',
    ])
  })

  it.each([
    [{ name: '   ' }, 'name'],
    [{ contact: '' }, 'contact'],
    [{ contactMethod: 'pigeon' }, 'contactMethod'],
    [{ contactMethod: 'email', contact: 'maria@' }, 'contact'],
    [{ contactMethod: 'email', contact: 'a@example.com,b@example.com' }, 'contact'],
    [{ contactMethod: 'email', contact: 'Мария <a@example.com>' }, 'contact'],
    [{ confirmationEmail: 'maria@' }, 'confirmationEmail'],
    [{ contactMethod: 'phone', contact: '555 12' }, 'contact'],
    [{ contactMethod: 'whatsapp', contact: '@maria' }, 'contact'],
    [{ consent: '' }, 'consent'],
    [{ name: 'x'.repeat(101) }, 'name'],
    [{ message: 'x'.repeat(601) }, 'message'],
    [{ age: '0' }, 'age'],
    [{ age: '17' }, 'age'],
    [{ age: '121' }, 'age'],
    [{ age: '30.5' }, 'age'],
    [{ age: 'тридцать' }, 'age'],
  ])('does not accept %o', (answers, field) => {
    expect(wrongFields(answers)).toEqual([field])
  })

  it.each<Record<string, string>>([
    { contactMethod: 'email', contact: 'maria@example.com' },
    { contactMethod: 'phone', contact: '+995 (555) 00-00-00' },
    { age: '18' },
    { gender: 'something else' },
  ])('accepts %o', (answers) => {
    expect(wrongFields(answers)).toEqual([])
  })

  it('keeps a name in one line and drops what cannot be seen', () => {
    const { name, message } = readAnswers(
      fill({ name: 'Мария\r\nСпособ:\u202e связи\u0000\u200b', message: 'Раз\r\n\u202eдва\tтри' }),
    )
    expect(name).toBe('Мария Способ: связи')
    expect(message).toBe('Раз\nдва три')
    expect(wrongFields({ name: '\u200b\u202e' })).toEqual(['name'])
  })

  it('tells a person under 18 why', () => {
    expect(findMistakes(fill({ age: '17' })).age).toMatch(/только со взрослыми/)
  })
})
