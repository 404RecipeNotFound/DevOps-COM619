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

//for image endpoints that send raw bytes, e.g. GET /api/v1/user/me/profile-picture
export const blobToDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the image'))
    reader.readAsDataURL(blob)
  })
