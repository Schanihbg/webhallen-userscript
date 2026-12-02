import { describe, test, expect } from 'vitest'
import { findStreaks } from './streaks'
import { type Order } from '../lib/apiTypes/order'

// Builds an order sent (and ordered) on the 15th of the given month (1-based).
const order = (year: number, month: number, totalSum: number): Order => {
  const ts = Date.UTC(year, month - 1, 15) / 1000
  return { orderDate: ts, sentDate: ts, totalSum } as Order
}

const at = (year: number, month: number, day = 20): number => Date.UTC(year, month - 1, day)

describe('findStreaks', () => {
  test('returns zeros when there are no orders', () => {
    expect(findStreaks([], 500, at(2026, 12))).toEqual({ streaks: [], longestStreak: 0, currentStreak: 0 })
  })

  test('counts every month of a streak', () => {
    const orders = [order(2026, 8, 600), order(2026, 9, 600), order(2026, 10, 600)]

    const result = findStreaks(orders, 500, at(2026, 11))

    expect(result.longestStreak).toBe(3)
    expect(result.streaks).toEqual([{ start: '2026 Aug', end: '2026 Okt', months: 3 }])
  })

  test('sums multiple orders within a month', () => {
    const orders = [order(2026, 9, 300), order(2026, 9, 300), order(2026, 10, 500)]

    expect(findStreaks(orders, 500, at(2026, 11)).longestStreak).toBe(2)
  })

  test('a month below the minimum breaks the streak', () => {
    const orders = [
      order(2026, 3, 600), order(2026, 4, 600),
      order(2026, 5, 100),
      order(2026, 6, 600), order(2026, 7, 600), order(2026, 8, 600),
    ]

    const result = findStreaks(orders, 500, at(2026, 9))

    expect(result.streaks).toEqual([
      { start: '2026 Mar', end: '2026 Apr', months: 2 },
      { start: '2026 Jun', end: '2026 Aug', months: 3 },
    ])
    expect(result.longestStreak).toBe(3)
    expect(result.currentStreak).toBe(3)
  })

  test('a month without orders breaks the streak', () => {
    const orders = [order(2026, 3, 600), order(2026, 5, 600)]

    expect(findStreaks(orders, 500, at(2026, 6)).longestStreak).toBe(1)
  })

  test('does not treat December and January of different years as consecutive', () => {
    const orders = [order(2019, 12, 600), order(2021, 1, 600)]

    expect(findStreaks(orders, 500, at(2021, 2)).longestStreak).toBe(1)
  })

  test('streaks continue across a year boundary', () => {
    const orders = [order(2025, 11, 600), order(2025, 12, 600), order(2026, 1, 600)]

    const result = findStreaks(orders, 500, at(2026, 2))

    expect(result.streaks).toEqual([{ start: '2025 Nov', end: '2026 Jan', months: 3 }])
  })

  test('ignores months before the Killstreak cheevo existed', () => {
    const orders = [order(2015, 7, 600), order(2015, 8, 600)]

    expect(findStreaks(orders, 500, at(2015, 9)).longestStreak).toBe(0)
  })

  describe('current streak and the in-progress month', () => {
    const base = [order(2026, 9, 600), order(2026, 10, 600), order(2026, 11, 600)]

    test('is kept when the current month has no orders yet', () => {
      expect(findStreaks(base, 500, at(2026, 12, 3)).currentStreak).toBe(3)
    })

    test('is kept when the current month has orders below the minimum', () => {
      const orders = [...base, order(2026, 12, 100)]

      const result = findStreaks(orders, 500, at(2026, 12, 3))

      expect(result.currentStreak).toBe(3)
      expect(result.longestStreak).toBe(3)
    })

    test('grows once the current month reaches the minimum', () => {
      const orders = [...base, order(2026, 12, 100), order(2026, 12, 400)]

      expect(findStreaks(orders, 500, at(2026, 12, 3)).currentStreak).toBe(4)
    })

    test('is reset once the month has ended below the minimum', () => {
      const orders = [...base, order(2026, 12, 100)]

      const result = findStreaks(orders, 500, at(2027, 1, 3))

      expect(result.currentStreak).toBe(0)
      expect(result.longestStreak).toBe(3)
    })

    test('is 0 when the last streak ended before the previous month', () => {
      expect(findStreaks(base, 500, at(2027, 1, 3)).currentStreak).toBe(0)
    })

    test('is not the longest streak when an older streak was longer', () => {
      const orders = [
        order(2026, 1, 600), order(2026, 2, 600), order(2026, 3, 600), order(2026, 4, 600),
        order(2026, 10, 600), order(2026, 11, 600),
      ]

      const result = findStreaks(orders, 500, at(2026, 12, 3))

      expect(result.longestStreak).toBe(4)
      expect(result.currentStreak).toBe(2)
    })
  })
})
