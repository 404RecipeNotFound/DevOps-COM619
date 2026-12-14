//The API sends and takes images as raw Base64, the page shows them as data URLs (data:image/png;base64,...)

//the API doesn't say what type an image is, so work it out from the first bytes
const typeOf = (base64: string) => {
  if (base64.startsWith('iVBORw0KGgo')) return 'image/png'
  if (base64.startsWith('UklGR')) return 'image/webp'
  if (base64.startsWith('R0lGOD')) return 'image/gif'
  return 'image/jpeg'
}

export const toDataUrl = (base64: string) => `data:${typeOf(base64)};base64,${base64}`

//strips the data:...;base64, prefix, leaving what the API expects
export const toBase64 = (dataUrl: string) => dataUrl.slice(dataUrl.indexOf(',') + 1)

//turns a data URL back into bytes, e.g. to upload a photo that is already on the page again
export const dataUrlToBlob = (dataUrl: string): Blob => {
  const type = /^data:([^;,]+)/.exec(dataUrl)?.[1] ?? 'application/octet-stream'
  const binary = atob(toBase64(dataUrl))
  //atob gives one character per byte (0-255), so each code point is the byte itself
  return new Blob([Uint8Array.from(binary, (char) => char.codePointAt(0) ?? 0)], { type })
}

//for image endpoints that send raw bytes, e.g. GET /api/v1/user/me/profile-picture
export const blobToDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the image'))
    reader.readAsDataURL(blob)
  })
