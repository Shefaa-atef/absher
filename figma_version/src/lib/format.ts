export const jod = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const timeAgo = (t: number) => {
  const m = Math.round((Date.now() - t) / 60000)
  if (m < 1) return 'الآن'
  if (m < 60) return `قبل ${m} دقيقة`
  const h = Math.round(m / 60)
  if (h < 24) return `قبل ${h} ساعة`
  const d = Math.round(h / 24)
  if (d === 1) return 'أمس'
  if (d === 2) return 'قبل يومين'
  if (d <= 10) return `قبل ${d} أيام`
  return `قبل ${d} يوماً`
}

export const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}`

export const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}
