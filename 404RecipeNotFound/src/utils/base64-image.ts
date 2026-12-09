//The API sends images as raw Base64, the page shows them as data URLs (data:image/png;base64,...)

//the API doesn't say what type an image is, so work it out from the first bytes
const typeOf = (base64: string) => {
  if (base64.startsWith('iVBORw0KGgo')) return 'image/png'
  if (base64.startsWith('UklGR')) return 'image/webp'
  if (base64.startsWith('R0lGOD')) return 'image/gif'
  return 'image/jpeg'
}

export const toDataUrl = (base64: string) => `data:${typeOf(base64)};base64,${base64}`
