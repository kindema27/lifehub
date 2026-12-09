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
