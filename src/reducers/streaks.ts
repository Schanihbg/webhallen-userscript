import { type Order } from '../lib/apiTypes/order'
import MONTH_NAMES from '../lib/months'

interface OrderDatesWithSum {
  sentDate: number
  totalSum: number
}
function getOrderDatesPerMonthWithSumKillstreak (orders: Order[]): OrderDatesWithSum[] {
  const groupedData = Object.entries(
    orders.reduce<Record<number, { totalSum: number }>>((acc, { orderDate, sentDate, totalSum }) => {
      const dateOrdered = new Date(orderDate * 1000)
      const orderedYear = dateOrdered.getUTCFullYear()
      const orderedMonth = dateOrdered.getUTCMonth()

      const dateSent = new Date(sentDate * 1000)
      const sentYear = dateSent.getUTCFullYear()
      const sentMonth = dateSent.getUTCMonth()

      const sentKey = new Date(Date.UTC(sentYear, sentMonth)).getTime() / 1000
      if (!acc[sentKey]) {
        acc[sentKey] = { totalSum }
      } else {
        acc[sentKey].totalSum += totalSum
      }

      if (sentYear !== orderedYear || sentMonth !== orderedMonth) {
        const orderKey = new Date(Date.UTC(orderedYear, orderedMonth)).getTime() / 1000
        if (!acc[orderKey]) {
          acc[orderKey] = { totalSum }
        } else {
          acc[orderKey].totalSum += totalSum
        }
      }

      return acc
    },
    {},
    ),
  ).map(([key, { totalSum }]) => ({
    sentDate: parseInt(key, 10),
    totalSum,
  }))

  const sortedGroupedData = groupedData.sort((a, b) => a.sentDate - b.sentDate)
  return sortedGroupedData
}

interface Streak {
  start: string | null
  end: string | null
  months: number
}
export interface Streaks {
  streaks: Streak[]
  longestStreak: number
  currentStreak: number
}
const monthIndex = (date: Date): number => date.getUTCFullYear() * 12 + date.getUTCMonth()
const monthLabel = (index: number): string => `${Math.floor(index / 12)} ${MONTH_NAMES[index % 12]}`

/**
 * A streak is a run of consecutive calendar months where each month has at least
 * `minimumSum` in orders. Streaks that start before the Killstreak cheevo existed
 * are ignored.
 *
 * The current (in-progress) month never breaks a streak: until it ends there is
 * still time to reach `minimumSum`. `currentStreak` is therefore the streak that
 * ends in the current month (if it already qualifies) or in the previous month.
 *
 * `now` is injectable for testing.
 */
export const findStreaks = (orders: Order[], minimumSum = 500, now: number = Date.now()): Streaks => {
  const cheevoStartDate = Date.parse('2015-09-01')
  const nowMonth = monthIndex(new Date(now))

  const qualifyingMonths = getOrderDatesPerMonthWithSumKillstreak(orders)
    .filter(({ sentDate, totalSum }) => sentDate * 1000 >= cheevoStartDate && totalSum >= minimumSum)
    .map(({ sentDate }) => monthIndex(new Date(sentDate * 1000)))

  // Group into runs of consecutive months. Input is sorted ascending and unique.
  const runs: Array<{ start: number, end: number }> = []
  for (const month of qualifyingMonths) {
    const last = runs[runs.length - 1]
    if (last && month === last.end + 1) {
      last.end = month
    } else {
      runs.push({ start: month, end: month })
    }
  }

  const output = { streaks: [], longestStreak: 0, currentStreak: 0 } as Streaks
  for (const { start, end } of runs) {
    const months = end - start + 1
    output.longestStreak = Math.max(output.longestStreak, months)
    // A single month is not a streak, so only list runs of two or more months.
    if (months >= 2) {
      output.streaks.push({ start: monthLabel(start), end: monthLabel(end), months })
    }
  }

  const lastRun = runs[runs.length - 1]
  if (lastRun && lastRun.end >= nowMonth - 1) {
    output.currentStreak = lastRun.end - lastRun.start + 1
  }

  return output
}
