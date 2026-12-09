//turns a data URL (data:image/png;base64,...) back into a file that can be uploaded
export const dataUrlToBlob = (dataUrl: string): Blob => {
  const [header = '', base64 = ''] = dataUrl.split(',')
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
  return new Blob([bytes], { type: /^data:([^;]+)/.exec(header)?.[1] ?? 'image/jpeg' })
}
