import { describe, expect, it, test } from 'vitest'

import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  validateSignInBody,
  validateSignUpBody,
  validateUpdateUserBody,
} from '@/services/auth/authValidation/authValidation.js'

const validSignUpBody = {
  name: 'Marc',
  email: 'marc@x.com',
  password: 'motdepasse',
}

describe('Paquet 2 : Valeurs refusées', () => {
  describe('RM10 : email mal formé ou mot de passe court, refusé', () => {
    it('accepte un signup valide et rend les données validées', () => {
      const signUpValidation = validateSignUpBody(validSignUpBody)

      expect(signUpValidation).toEqual({ success: true, data: validSignUpBody })
    })

    test.each(['marc', 'marc@', '@x.com', 'marc x@x.com', ''])(
      "refuse l'email mal formé %j en VALIDATION_ERROR",
      (malformedEmail) => {
        const bodyWithMalformedEmail = { ...validSignUpBody, email: malformedEmail }

        const signUpValidation = validateSignUpBody(bodyWithMalformedEmail)

        expect(signUpValidation).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
      },
    )

    it("refuse un signup sans email en VALIDATION_ERROR", () => {
      const { email: _email, ...bodyWithoutEmail } = validSignUpBody

      const signUpValidation = validateSignUpBody(bodyWithoutEmail)

      expect(signUpValidation).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
    })

    it('fixe le minimum du mot de passe à 8 caractères', () => {
      const expectedPasswordMinLength = 8

      expect(PASSWORD_MIN_LENGTH).toBe(expectedPasswordMinLength)
    })

    it('fixe le maximum du mot de passe à 128 caractères (défaut Better Auth)', () => {
      const expectedPasswordMaxLength = 128

      expect(PASSWORD_MAX_LENGTH).toBe(expectedPasswordMaxLength)
    })

    it('refuse un mot de passe de 7 caractères en VALIDATION_ERROR', () => {
      const bodyWithShortPassword = { ...validSignUpBody, password: 'a'.repeat(7) }

      const signUpValidation = validateSignUpBody(bodyWithShortPassword)

      expect(signUpValidation).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
    })

    it("indique le minimum de 8 dans le message d'un mot de passe trop court", () => {
      const bodyWithShortPassword = { ...validSignUpBody, password: 'a'.repeat(7) }

      const signUpValidation = validateSignUpBody(bodyWithShortPassword)

      expect(signUpValidation).toMatchObject({ success: false, error: { message: expect.stringContaining('8') } })
    })

    it('accepte un mot de passe de 8 caractères exactement', () => {
      const passwordOfMinLength = 'a'.repeat(8)
      const bodyWithMinLengthPassword = { ...validSignUpBody, password: passwordOfMinLength }

      const signUpValidation = validateSignUpBody(bodyWithMinLengthPassword)

      expect(signUpValidation).toEqual({ success: true, data: bodyWithMinLengthPassword })
    })

    it('accepte un mot de passe de 128 caractères exactement', () => {
      const bodyWithMaxLengthPassword = { ...validSignUpBody, password: 'a'.repeat(128) }

      const signUpValidation = validateSignUpBody(bodyWithMaxLengthPassword)

      expect(signUpValidation).toEqual({ success: true, data: bodyWithMaxLengthPassword })
    })

    it('refuse un mot de passe de 129 caractères en VALIDATION_ERROR', () => {
      const bodyWithLongPassword = { ...validSignUpBody, password: 'a'.repeat(129) }

      const signUpValidation = validateSignUpBody(bodyWithLongPassword)

      expect(signUpValidation).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
    })

    it('refuse un signup sans mot de passe en VALIDATION_ERROR', () => {
      const { password: _password, ...bodyWithoutPassword } = validSignUpBody

      const signUpValidation = validateSignUpBody(bodyWithoutPassword)

      expect(signUpValidation).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
    })

    test.each([[null], [undefined], ['marc@x.com'], [42], [[]]])(
      'refuse un corps qui n’est pas un objet (%j) en VALIDATION_ERROR',
      (bodyNotAnObject) => {
        const signUpValidation = validateSignUpBody(bodyNotAnObject)

        expect(signUpValidation).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
      },
    )

    it('rend un message non vide avec chaque refus', () => {
      const bodyWithMalformedEmail = { ...validSignUpBody, email: 'marc' }

      const signUpValidation = validateSignUpBody(bodyWithMalformedEmail)

      expect(signUpValidation).toMatchObject({ success: false, error: { message: expect.stringMatching(/\S/) } })
    })
  })

  describe('RM11 : signup sans prénom, refusé', () => {
    it('refuse un signup sans prénom en VALIDATION_ERROR', () => {
      const { name: _name, ...bodyWithoutName } = validSignUpBody

      const signUpValidation = validateSignUpBody(bodyWithoutName)

      expect(signUpValidation).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
    })

    it('refuse un prénom vide en VALIDATION_ERROR', () => {
      const bodyWithEmptyName = { ...validSignUpBody, name: '' }

      const signUpValidation = validateSignUpBody(bodyWithEmptyName)

      expect(signUpValidation).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
    })

    it("refuse un prénom qui n'est pas une chaîne en VALIDATION_ERROR", () => {
      const bodyWithNumericName = { ...validSignUpBody, name: 42 }

      const signUpValidation = validateSignUpBody(bodyWithNumericName)

      expect(signUpValidation).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
    })
  })

  describe("RM20 : prénom d'espaces seulement, refusé", () => {
    it("refuse un prénom d'espaces seulement en VALIDATION_ERROR", () => {
      const bodyWithBlankName = { ...validSignUpBody, name: '   ' }

      const signUpValidation = validateSignUpBody(bodyWithBlankName)

      expect(signUpValidation).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
    })

    it("refuse un prénom d'espaces seulement exactement comme un signup sans prénom", () => {
      const { name: _name, ...bodyWithoutName } = validSignUpBody
      const bodyWithBlankName = { ...validSignUpBody, name: ' \t  ' }
      const refusalWithoutName = validateSignUpBody(bodyWithoutName)

      const refusalWithBlankName = validateSignUpBody(bodyWithBlankName)

      expect(refusalWithBlankName).toMatchObject({ success: false })
      expect(refusalWithBlankName).toEqual(refusalWithoutName)
    })

    it('retire les espaces autour du prénom', () => {
      const bodyWithPaddedName = { ...validSignUpBody, name: '  Marc  ' }

      const signUpValidation = validateSignUpBody(bodyWithPaddedName)

      expect(signUpValidation).toEqual({ success: true, data: { ...validSignUpBody, name: 'Marc' } })
    })
  })
})

describe("Paquet 3 : Unicité de l'email", () => {
  describe('RM21 : unicité insensible à la casse et aux espaces (normalisation)', () => {
    it("normalise ' MARC@x.com ' en 'marc@x.com' au lieu de le refuser", () => {
      const bodyWithUnnormalizedEmail = { ...validSignUpBody, email: ' MARC@x.com ' }

      const signUpValidation = validateSignUpBody(bodyWithUnnormalizedEmail)

      expect(signUpValidation).toEqual({ success: true, data: { ...validSignUpBody, email: 'marc@x.com' } })
    })

    it('met en minuscules un email en casse mixte', () => {
      const bodyWithMixedCaseEmail = { ...validSignUpBody, email: 'Marc@X.COM' }

      const signUpValidation = validateSignUpBody(bodyWithMixedCaseEmail)

      expect(signUpValidation).toEqual({ success: true, data: { ...validSignUpBody, email: 'marc@x.com' } })
    })

    it("refuse un email fait seulement d'espaces en VALIDATION_ERROR", () => {
      const bodyWithBlankEmail = { ...validSignUpBody, email: '   ' }

      const signUpValidation = validateSignUpBody(bodyWithBlankEmail)

      expect(signUpValidation).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
    })
  })
})

describe('Signin : normalisation et refus avant Better Auth', () => {
  const validSignInBody = { email: 'marc@x.com', password: 'motdepasse' }

  it("normalise ' MARC@x.com ' comme au signup", () => {
    const bodyWithUnnormalizedEmail = { ...validSignInBody, email: ' MARC@x.com ' }

    const signInValidation = validateSignInBody(bodyWithUnnormalizedEmail)

    expect(signInValidation).toEqual({ success: true, data: validSignInBody })
  })

  it('refuse un email mal formé en VALIDATION_ERROR', () => {
    const bodyWithMalformedEmail = { ...validSignInBody, email: 'marc' }

    const signInValidation = validateSignInBody(bodyWithMalformedEmail)

    expect(signInValidation).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
  })

  it('laisse passer un mot de passe court, qui ressortira en INVALID_CREDENTIALS (RM13)', () => {
    const bodyWithShortPassword = { ...validSignInBody, password: 'court' }

    const signInValidation = validateSignInBody(bodyWithShortPassword)

    expect(signInValidation).toEqual({ success: true, data: bodyWithShortPassword })
  })

  it('refuse un mot de passe vide en VALIDATION_ERROR', () => {
    const bodyWithEmptyPassword = { ...validSignInBody, password: '' }

    const signInValidation = validateSignInBody(bodyWithEmptyPassword)

    expect(signInValidation).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
  })
})

describe("Mise à jour de l'utilisateur : même règle de prénom qu'au signup (RM20)", () => {
  it("refuse un prénom d'espaces seulement en VALIDATION_ERROR", () => {
    const bodyWithBlankName = { name: '   ' }

    const updateUserValidation = validateUpdateUserBody(bodyWithBlankName)

    expect(updateUserValidation).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
  })

  it('retire les espaces autour du prénom et garde les autres champs', () => {
    const bodyWithPaddedName = { name: '  Marc  ', image: 'https://x.com/marc.png' }

    const updateUserValidation = validateUpdateUserBody(bodyWithPaddedName)

    expect(updateUserValidation).toEqual({ success: true, data: { name: 'Marc', image: 'https://x.com/marc.png' } })
  })

  it('accepte une mise à jour sans prénom', () => {
    const bodyWithoutName = { image: 'https://x.com/marc.png' }

    const updateUserValidation = validateUpdateUserBody(bodyWithoutName)

    expect(updateUserValidation).toEqual({ success: true, data: bodyWithoutName })
  })
})
