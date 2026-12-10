export const imageLimit = 250
export const imageCollectionBytes = 250 * 1024 * 1024
export const imageTypes = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif' }

export const normalizedName = (value) => String(value || '').normalize('NFKC').toLowerCase()
  .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim()

const recognizedAliases = new Map([
  ['chk', 'chicken'], ['chkn', 'chicken'], ['ckn', 'chicken'], ['panner', 'paneer'], ['tika', 'tikka'],
  ['briyani', 'biryani'], ['biriyani', 'biryani'], ['veg', 'vegetarian'], ['nonveg', 'non vegetarian'],
  ['prawns', 'prawn'], ['shrimps', 'shrimp'], ['shrimp', 'prawn'], ['parotta', 'paratha'],
])
const protein = /\b(chicken|mutton|goat|lamb|beef|pork|fish|prawn|crab|egg|paneer|tofu|soya)\b/g
const animal = /^(chicken|mutton|goat|lamb|beef|pork|fish|prawn|crab|egg)$/
const ignore = new Set(['img', 'dsc', 'pxl', 'photo', 'picture', 'image', 'copy', 'edited', 'whatsapp', 'final'])
const stem = (filename) => filename.replace(/\.[^.]+$/, '')
const standardize = (value) => normalizedName(value.replace(/([a-z])([A-Z])/g, '$1 $2'))
  .split(' ').filter((word) => !ignore.has(word) && !/^\d+$/.test(word))
  .map((word) => recognizedAliases.get(word) || word).join(' ')
const numbersIn = (value) => normalizedName(value).match(/\b\d+\b/g) || []

function tokensOverlap(left, right) {
  const lhs = new Set(left.split(' '))
  const rhs = new Set(right.split(' '))
  return 2 * [...lhs].filter((word) => rhs.has(word)).length / (lhs.size + rhs.size)
}

function editSimilarity(left, right) {
  if (!left || !right) return 0
  if (left === right) return 1
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index)
  for (let i = 1; i <= left.length; i++) {
    const next = [i]
    for (let j = 1; j <= right.length; j++) {
      next[j] = Math.min(previous[j] + 1, next[j - 1] + 1, previous[j - 1] + Number(left[i - 1] !== right[j - 1]))
    }
    previous = next
  }
  return 1 - previous[right.length] / Math.max(left.length, right.length)
}

function similarity(left, right) {
  return left && right ? Math.max(tokensOverlap(left, right), editSimilarity(left, right)) : 0
}

function contradicts(dishName, category, imageName) {
  const wanted = new Set(dishName.match(protein) || [])
  const actual = new Set(imageName.match(protein) || [])
  if (wanted.size && actual.size && ![...wanted].some((word) => actual.has(word))) return true
  if ([...wanted].some((word) => animal.test(word)) && /\b(?:vegan|vegetarian)\b/.test(imageName) && !/\bnon vegetarian\b/.test(imageName)) return true
  return /^(?:pure )?(?:veg|vegetarian|vegan)$/.test(category) && [...actual].some((word) => animal.test(word))
}

export function findMatches(dishes, images, categories) {
  const categoryNames = new Map(categories.map((category) => [category.id, normalizedName(category.name)]))
  const indexed = images.filter((image) => image.token && !image.error).map((image) => ({
    image,
    filename: standardize(stem(image.file.name)),
    filenameNumbers: numbersIn(stem(image.file.name)),
    folders: image.path.split('/').slice(0, -1).map(standardize).filter(Boolean),
    visual: standardize(image.visualName || ''),
    visualNumbers: numbersIn(image.visualName),
  }))
  const proposed = new Map()
  const strongClaims = new Map()
  for (const dish of dishes) {
    const name = standardize(dish.name)
    const dishNumbers = numbersIn(dish.name)
    const category = categoryNames.get(dish.categoryId) || normalizedName(dish.documentCategory)
    const candidates = indexed.flatMap(({ image, filename, filenameNumbers, folders, visual, visualNumbers }) => {
      if (!name || contradicts(name, category, visual || filename || folders.join(' '))) return []
      const exact = normalizedName(stem(image.file.name)) === normalizedName(dish.name)
      const filenameScore = similarity(name, filename)
      const folderScore = Math.max(0, ...folders.map((folder) => similarity(name, folder)))
      const visualScore = similarity(name, visual)
      const sameCategory = Boolean(dish.categoryId && (dish.categoryId === image.visualCategoryId || folders.includes(standardize(category))))
      const numberMissing = dishNumbers.length > 0 && !dishNumbers.every((number) => [...filenameNumbers, ...visualNumbers].includes(number))
      const conflict = numberMissing || Boolean(visual && filenameScore >= .82 && visualScore < .62)
      const score = Math.min(1, Math.max(exact ? .99 : filenameScore * .96, folderScore * .85, visualScore * .96)
        + (sameCategory ? .025 : 0) + (filenameScore >= .82 && visualScore >= .82 ? .03 : 0) - (conflict ? .13 : 0))
      if (score < .60) return []
      return [{ id: image.id, score, conflict, reused: image.imageDuplicate, reason: numberMissing ? 'Dish number could not be confirmed'
        : conflict ? 'Filename and visual recognition disagree'
        : exact ? 'Exact filename' : filenameScore >= visualScore && filenameScore >= folderScore ? 'Similar filename'
          : visualScore >= folderScore ? 'Visual recognition' : 'Folder name' }]
    }).sort((first, second) => second.score - first.score || first.id.localeCompare(second.id))
    const [first, second] = candidates
    const close = Boolean(second && first.score - second.score < .10)
    const certain = first && !close && first.score >= .92 && !first.conflict && !first.reused
    if (certain) strongClaims.set(first.id, (strongClaims.get(first.id) || 0) + 1)
    proposed.set(dish.id, { candidates: candidates.slice(0, 8), certain, close, first })
  }
  return new Map(dishes.map((dish) => {
    const { candidates, certain, close, first } = proposed.get(dish.id)
    if (!first) return [dish.id, { candidates, proposal: 'Image Not Found', imageId: '' }]
    if (close || (certain && strongClaims.get(first.id) > 1)) return [dish.id, { candidates, proposal: 'Multiple Possible Matches', imageId: '' }]
    if (!certain) return [dish.id, { candidates, proposal: 'Review Required', imageId: '' }]
    return [dish.id, { candidates, proposal: 'Matched', imageId: first.id }]
  }))
}

export async function readImageZip(file, maxImageBytes, signal) {
  if (file.size > imageCollectionBytes) throw new Error('Image ZIP files cannot exceed 250 MB.')
  const { ZipReader, BlobReader } = await import('@zip.js/zip.js')
  const reader = new ZipReader(new BlobReader(file))
  const entries = []
  const paths = new Set()
  let size = 0
  let entryCount = 0
  try {
    for await (const entry of reader.getEntriesGenerator()) {
      signal.throwIfAborted()
      const name = entry.filename
      if (++entryCount > 3000 || /(^\/|[\\:\u0000-\u001f]|(?:^|\/)\.\.?($|\/))/.test(name) || entry.encrypted || ((entry.unixExternalUpper ?? 0) & 0xf000) === 0xa000) {
        throw new Error('The ZIP contains unsafe paths, encrypted entries, or too many files.')
      }
      if (entry.directory || name.startsWith('__MACOSX/') || name.split('/').at(-1).startsWith('.')) continue
      const filename = name.split('/').at(-1)
      const type = imageTypes[filename.split('.').at(-1).toLowerCase()]
      if (!type) continue
      size += entry.uncompressedSize
      if (entries.length >= imageLimit || size > imageCollectionBytes || entry.uncompressedSize > maxImageBytes || paths.has(name)) {
        throw new Error('The ZIP exceeds the image limits or contains repeated image paths.')
      }
      entries.push({ entry, filename, type })
      paths.add(name)
    }
    const files = []
    for (const { entry, filename, type } of entries) {
      signal.throwIfAborted()
      const chunks = []
      let length = 0
      await entry.getData(new WritableStream({
        write(chunk) {
          length += chunk.byteLength
          if (length > entry.uncompressedSize || length > maxImageBytes) throw new Error('A ZIP image exceeded its declared size.')
          chunks.push(chunk.slice())
        },
      }), { checkSignature: true, signal })
      files.push({ file: new File(chunks, filename, { type }), path: entry.filename })
    }
    if (!files.length) throw new Error('No supported images were found in the ZIP.')
    return files
  } finally {
    await reader.close()
  }
}
