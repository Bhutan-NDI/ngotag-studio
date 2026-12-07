import { describe, expect, it } from 'vitest'
import { firstUnmetPasswordRule, isPasswordValid } from './passwordRules'

import { passwordRegex } from './CommonConstant'

describe('passwordRules', () => {
  it('names the first unmet rule', () => {
    expect(firstUnmetPasswordRule('')?.id).toBe('length')
    expect(firstUnmetPasswordRule('ABCDEFG1!')?.id).toBe('lowercase')
    expect(firstUnmetPasswordRule('abcdefg1!')?.id).toBe('uppercase')
    expect(firstUnmetPasswordRule('Abcdefgh!')?.id).toBe('number')
    expect(firstUnmetPasswordRule('Abcdefg12')?.id).toBe('symbol')
    expect(firstUnmetPasswordRule('Abcdef1!#')?.id).toBe('allowed')
    expect(firstUnmetPasswordRule('Abcdef1!')).toBeNull()
  })

  it('agrees with passwordRegex, which the platform enforces', () => {
    const samples = [
      '',
      'short1!A',
      'Abcdef1!',
      'Abcdefgh',
      'abcdefg1!',
      'ABCDEFG1!',
      'Abcdefg12',
      'Abcdef1!#',
      'Abcdef1 !',
      'Pässword1!',
      'Long-enough_Passphrase9',
      'N0-symbols-but-dash',
      'all.lower.1',
      'Ok1"$%*,./:;=@^_-',
    ]
    for (const sample of samples) {
      const meetsEveryRule = firstUnmetPasswordRule(sample) === null
      expect(meetsEveryRule, sample).toBe(passwordRegex.test(sample))
      expect(isPasswordValid(sample), sample).toBe(passwordRegex.test(sample))
    }
  })
})
