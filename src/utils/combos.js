// Combo rules and wording, the same as the mobile app's.
export const AUTO_IMAGE_PREFIX = 'combo-auto-'
export const COVER_SIZE = 144

export const same = (a, b) => String(a) === String(b)
export const onlyDigits = (value) => value.replace(/\D/g, '')
export const toDecimal = (value) => {
  const [whole, ...rest] = value.replace(/[^0-9.]/g, '').split('.')
  return rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole
}
export const isMoney = (value) => /^\d+(\.\d{1,2})?$/.test(String(value).trim())
export const money = (value) => {
  const number = Number(value)
  if (value === null || value === undefined || value === '' || Number.isNaN(number)) return '-'
  return `₹${number % 1 === 0 ? number : number.toFixed(2)}`
}

export const itemName = (item) => item?.displayLabel || item?.label || item?.productName || item?.name || 'Menu item'
export const isFixed = (combo) => String(combo.comboType || 'fixed').toLowerCase() === 'fixed'
export const typeLabel = (combo) => (isFixed(combo) ? 'Fixed' : 'Customizable')
export const contentsLabel = (combo) => {
  const fixed = isFixed(combo)
  const count = combo.contentsCount ?? (fixed
    ? (combo.items || []).reduce((sum, row) => sum + Number(row.quantity || 1), 0)
    : (combo.groups || []).length)
  return `${count} ${fixed ? 'item' : 'group'}${count === 1 ? '' : 's'}`
}
export const discountPercent = (combo) => {
  const original = Number(combo.originalPrice)
  const selling = Number(combo.sellingPrice)
  if (!isFixed(combo) || !original || !Number.isFinite(selling) || selling >= original) return 0
  return Math.round(((original - selling) / original) * 100)
}

// Where each photo sits in the generated cover: the combo product in front, the items behind.
export const photoPosition = (index, count) => {
  if (index === 0) {
    return count === 1 ? { left: 15, top: 15, width: 114, height: 114 } : { left: 21, top: 49, width: 102, height: 89 }
  }
  const supporting = count - 1
  if (supporting === 1) return { left: 77, top: 10, width: 57, height: 59 }
  const columns = Math.max(2, Math.ceil(Math.sqrt(supporting * 2)))
  const size = Math.min(56, 128 / columns, 64 / Math.ceil(supporting / columns))
  const row = Math.floor((index - 1) / columns)
  const inRow = Math.min(columns, supporting - row * columns)
  return { left: (COVER_SIZE - inRow * size) / 2 + ((index - 1) % columns) * size, top: 7 + row * size, width: size, height: size }
}

// A canvas can only be saved with same-origin pictures, so uploads go through our own /uploads proxy.
const sameOrigin = (url) => {
  const { pathname, search } = new URL(url, window.location.href)
  return pathname.startsWith('/uploads/') ? pathname + search : url
}

const loadImage = (url) => new Promise((resolve, reject) => {
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.onload = () => resolve(image)
  image.onerror = () => reject(new Error('Photo did not load'))
  image.src = sameOrigin(url)
})

// Draws the cover as a JPEG file, or null when the photos can't be used.
export const drawCover = async (urls) => {
  try {
    const images = await Promise.all(urls.map(loadImage))
    const scale = 4
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = COVER_SIZE * scale
    const context = canvas.getContext('2d')
    context.fillStyle = '#FFFFFF'
    context.fillRect(0, 0, canvas.width, canvas.height)
    // The first photo is drawn last so that it stays on top.
    for (let index = images.length - 1; index >= 0; index -= 1) {
      const image = images[index]
      const box = photoPosition(index, images.length)
      const fit = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight)
      const width = image.naturalWidth * fit
      const height = image.naturalHeight * fit
      context.drawImage(image, (box.left + (box.width - width) / 2) * scale, (box.top + (box.height - height) / 2) * scale, width * scale, height * scale)
    }
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92))
    return blob && new File([blob], `${AUTO_IMAGE_PREFIX}${Date.now()}.jpg`, { type: 'image/jpeg' })
  } catch (error) {
    console.warn('Combo cover not generated:', error.message)
    return null
  }
}
