import { expect, it } from 'vitest'
import { newer } from './update'

it('compares versions', () => {
  expect(newer('1.10.0', '1.9.2')).toBe(true)
  expect(newer('v1.9.0', '1.8.0')).toBe(true)
  expect(newer('1.8.0', '1.8.0')).toBe(false)
  expect(newer('1.7.9', '1.8.0')).toBe(false)
})
