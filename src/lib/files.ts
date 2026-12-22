// Save a text file the user can keep or send. In the Android app a browser download does nothing, so there
// the file is written to the app cache and handed to the share sheet (save to Files/Drive, send on WhatsApp…).
import { Capacitor } from '@capacitor/core'

export async function saveTextFile(filename: string, text: string, mime = 'text/plain') {
  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem')
    const { Share } = await import('@capacitor/share')
    const { uri } = await Filesystem.writeFile({ path: filename, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 })
    await Share.share({ title: filename, files: [uri] })
    return
  }
  const blob = new Blob([text], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Save a binary file (e.g. a PDF): share sheet on the phone, download in the browser. */
export async function saveBlobFile(filename: string, blob: Blob) {
  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory } = await import('@capacitor/filesystem')
    const { Share } = await import('@capacitor/share')
    const data = await new Promise<string>((ok, ko) => {
      const r = new FileReader()
      r.onload = () => ok(String(r.result).split(',')[1] ?? '')
      r.onerror = () => ko(r.error)
      r.readAsDataURL(blob)
    })
    const { uri } = await Filesystem.writeFile({ path: filename, data, directory: Directory.Cache })
    await Share.share({ title: filename, files: [uri] })
    return
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Send text through the share sheet (phone) or the browser's share; without either, copy it.
 *  Returns 'copied' when it ended up on the clipboard. */
export async function shareText(title: string, text: string): Promise<'shared' | 'copied'> {
  if (Capacitor.isNativePlatform()) {
    const { Share } = await import('@capacitor/share')
    await Share.share({ title, text, dialogTitle: title })
    return 'shared'
  }
  if (navigator.share) {
    try {
      await navigator.share({ title, text })
      return 'shared'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'shared'
    }
  }
  await navigator.clipboard.writeText(text)
  return 'copied'
}

/** The `accept` of a file input. In the Android app the system picker often filters by the first type only
 *  (only text files showed up for bank exports), so there every file can be chosen and the code checks it. */
export const fileAccept = (types: string) => (Capacitor.isNativePlatform() ? '' : types)
