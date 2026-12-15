export const validDate = (date: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(date)
  && Number.isFinite(Date.parse(`${date}T00:00:00Z`)) && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date
export const shiftDate = (date: string, days: number): string => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10)
export const formatDailyDate = (date: string, short = false): string => new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC', day: 'numeric', month: short ? 'short' : 'long', ...(short ? {} : { weekday: 'long', year: 'numeric' }),
}).format(new Date(`${date}T12:00:00Z`))
