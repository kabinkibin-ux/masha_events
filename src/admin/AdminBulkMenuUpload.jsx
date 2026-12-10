import { useEffect, useMemo, useRef, useState } from 'react'
import { Upload, X } from 'lucide-react'
import { apiRequest } from '../services/api.js'
import { imageCollectionBytes, imageLimit, imageTypes, normalizedName, readImageZip } from './bulkMenuMatching.js'
import './AdminBulkMenuUpload.css'

const endpoint = '/admin/menu-bulk'
const imageAccept = Object.values(imageTypes).filter((type, index, types) => types.indexOf(type) === index).join(',')
const eligible = (dish, categories) => normalizedName(dish.name) && dish.name.length <= 140 && dish.description.length <= 2000 &&
  categories.some((item) => item.id === dish.categoryId) &&
  (dish.price === '' || (Number.isFinite(Number(dish.price)) && Number(dish.price) >= 0))

function countBy(items, getKey) {
  const counts = new Map()
  for (const item of items) {
    const key = getKey(item)
    if (key) counts.set(key, (counts.get(key) || 0) + 1)
  }
  return counts
}

async function processInGroups(queue, signal, work, groupSize = 3) {
  let next = 0
  await Promise.all(Array.from({ length: Math.min(queue.length, groupSize) }, async () => {
    while (next < queue.length && !signal.aborted) await work(queue[next++])
  }))
  signal.throwIfAborted()
}

async function matchInWorker(dishes, images, categories, signal) {
  signal.throwIfAborted()
  const worker = new Worker(new URL('./bulkMenuMatchWorker.js', import.meta.url), { type: 'module' })
  let cancel
  try {
    return await new Promise((resolve, reject) => {
      cancel = () => reject(signal.reason)
      signal.addEventListener('abort', cancel, { once: true })
      worker.onmessage = ({ data }) => resolve(new Map(data))
      worker.onerror = () => reject(new Error('Matching could not finish. Run Analyse & Match Dishes again.'))
      worker.postMessage({ dishes, categories, images: images.map(({ preview, file, ...image }) => ({
        ...image, file: { name: file.name },
      })) })
    })
  } finally {
    signal.removeEventListener('abort', cancel)
    worker.terminate()
  }
}

export default function AdminBulkMenuUpload({ reload }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="admin-secondary-button" type="button" onClick={() => setOpen(true)}>
        <Upload size={17} aria-hidden="true" /> Smart Bulk Upload
      </button>
      {open && <BulkMenuDialog onClose={() => setOpen(false)} reload={reload} />}
    </>
  )
}

function ImagePicker({ dish, images, onSelect, onClose }) {
  const dialog = useRef(null)
  const [search, setSearch] = useState('')
  const candidates = new Map(dish.candidates?.map((item) => [item.id, item]) || [])
  const visible = images.filter((image) => image.path.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => (candidates.get(b.id)?.score || 0) - (candidates.get(a.id)?.score || 0))
  useEffect(() => { dialog.current.showModal() }, [])
  const close = () => { dialog.current.close(); onClose() }
  const choose = (id) => { dialog.current.close(); onSelect(id) }

  return (
    <dialog className="admin-modal admin-bulk-menu admin-bulk-picker" ref={dialog}
      aria-labelledby="admin-bulk-image-picker-title"
      onCancel={(event) => { event.preventDefault(); close() }}>
      <section className="admin-panel">
        <div className="admin-panel-heading">
          <h3 id="admin-bulk-image-picker-title">Choose an image for {dish.name}</h3>
          <button className="admin-icon-button" type="button" aria-label="Close image selection" onClick={close}><X size={18} /></button>
        </div>
        <label>Search by filename<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        {dish.imageId && <button className="admin-secondary-button" type="button" onClick={() => choose('')}>Clear image assignment</button>}
        {visible.length ? <div className="admin-bulk-image-grid">
          {visible.map((image) => (
            <button className="admin-bulk-image-option" type="button" key={image.id}
              disabled={Boolean(image.error)} aria-pressed={dish.imageId === image.id} onClick={() => choose(image.id)}>
              <img src={image.preview} alt="" loading="lazy" />
              <span>{image.path}</span>
              {(candidates.has(image.id) || image.error) && <small>{image.error || candidates.get(image.id).reason}</small>}
            </button>
          ))}
        </div> : <p>No images match this search.</p>}
      </section>
    </dialog>
  )
}

function BulkMenuDialog({ onClose, reload }) {
  const dialog = useRef(null)
  const previews = useRef(new Map())
  const operation = useRef(null)
  const replaceInput = useRef(null)
  const replacing = useRef('')
  const discardedImageDrafts = useRef(new Set())
  const [settings, setSettings] = useState(null)
  const [document, setDocument] = useState(null)
  const [images, setImages] = useState([])
  const [folderName, setFolderName] = useState('')
  const [dishes, setDishes] = useState([])
  const [busy, setBusy] = useState('')
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('document')
  const [category, setCategory] = useState('')
  const [picker, setPicker] = useState('')
  const [editing, setEditing] = useState('')

  useEffect(() => {
    dialog.current.showModal()
    const controller = new AbortController()
    const objectUrls = previews.current
    apiRequest(endpoint, { signal: controller.signal }).then(setSettings).catch((requestError) => {
      if (!controller.signal.aborted) setError(requestError.message)
    })
    return () => {
      controller.abort()
      operation.current?.abort()
      for (const url of objectUrls.values()) URL.revokeObjectURL(url)
    }
  }, [])

  const categories = settings?.categories || []
  const imageById = useMemo(() => new Map(images.map((image) => [image.id, image])), [images])
  const imageKey = (dish) => imageById.get(dish.imageId)?.hash || dish.imageId
  const reuseCounts = countBy(dishes, imageKey)
  const dishKey = (dish) => dish.categoryId && normalizedName(dish.name) && `${dish.categoryId}:${normalizedName(dish.name)}`
  const nameCounts = countBy(dishes, dishKey)
  const needsReuse = (dish) => Boolean(imageById.get(dish.imageId)?.imageDuplicate || reuseCounts.get(imageKey(dish)) > 1)
  const duplicate = (dish) => dish.existingDuplicate || nameCounts.get(dishKey(dish)) > 1
  const canVerify = (dish) => !duplicate(dish) && eligible(dish, categories) && (dish.imageId
    ? imageById.get(dish.imageId)?.token && !imageById.get(dish.imageId)?.error && (!needsReuse(dish) || dish.reuse)
    : dish.documentToken && images.length === 0)
  const status = (dish) => {
    if (dish.saved) return 'Imported'
    if (duplicate(dish)) return 'Duplicate Dish'
    if (dish.verified && canVerify(dish)) return 'Verified'
    if (dish.proposal === 'Multiple Possible Matches' && !dish.imageId) return dish.proposal
    if (!dish.imageId) return dish.proposal || 'Review Required'
    if (dish.review || dish.manual || !canVerify(dish) || dish.importError) return 'Review Required'
    return dish.proposal || 'Review Required'
  }
  const ready = dishes.filter((dish) => !dish.saved && canVerify(dish) && dish.verified)
  const selected = ready.filter((dish) => dish.selected)
  const visible = dishes.filter((dish) => {
    const value = status(dish)
    if (filter === 'matched') return ['Matched', 'Verified', 'Imported'].includes(value)
    if (filter === 'unmatched') return !dish.imageId
    if (filter === 'duplicates') return value === 'Duplicate Dish'
    if (filter === 'review') return ['Review Required', 'Multiple Possible Matches'].includes(value)
    return true
  })
  if (sort === 'name') visible.sort((first, second) => first.name.localeCompare(second.name))
  const usedImageIds = new Set(dishes.map((dish) => dish.imageId).filter(Boolean))
  const unmatchedImages = images.filter((image) => !usedImageIds.has(image.id))
  const pickedDish = dishes.find((dish) => dish.id === picker)

  function updateDish(id, patch, edits = false) {
    setDishes((current) => current.map((dish) => dish.id === id ? {
      ...dish,
      ...(edits ? { verified: false, importError: '' } : {}),
      ...patch,
    } : dish))
  }

  function editDish(dish, patch) {
    const namesChanged = Object.hasOwn(patch, 'name') || Object.hasOwn(patch, 'categoryId')
    updateDish(dish.id, { ...patch, ...(namesChanged ? { existingDuplicate: false, review: true } : {}) }, true)
  }

  function removeImage(image) {
    URL.revokeObjectURL(image.preview)
    previews.current.delete(image.id)
    setImages((current) => current.filter((item) => item.id !== image.id))
    setDishes((current) => current.map((dish) => dish.imageId === image.id && !dish.saved
      ? { ...dish, imageId: '', verified: false, reuse: false, manual: false, proposal: 'Image Not Found' } : dish))
  }

  function addImages(incoming, source, replacingId = '') {
    const previous = images.find((image) => image.id === replacingId)
    const current = previous ? images.filter((image) => image.id !== previous.id) : images
    let bytes = current.reduce((sum, image) => sum + image.file.size, 0)
    const rejected = []
    const additions = []
    for (const { file, path } of incoming) {
      const type = imageTypes[file.name.split('.').at(-1).toLowerCase()]
      if (!type || !file.size || file.size > settings.maxUploadBytes ||
          additions.length + current.length >= imageLimit || bytes + file.size > imageCollectionBytes) {
        rejected.push(file.name)
        continue
      }
      const id = crypto.randomUUID()
      const preview = URL.createObjectURL(file)
      previews.current.set(id, preview)
      additions.push({ id, file, path, preview })
      bytes += file.size
    }
    if (previous && additions.length) removeImage(previous)
    if (additions.length) {
      setImages((value) => [...value, ...additions])
      if (source) setFolderName(source)
    }
    if (rejected.length) setError(`Skipped ${rejected.length} unsupported or oversized images: ${rejected.slice(0, 5).join(', ')}${rejected.length > 5 ? '…' : ''}`)
  }

  async function run(label, task) {
    if (operation.current) return
    const controller = new AbortController()
    operation.current = controller
    setBusy(label)
    setProgress(null)
    setError('')
    try {
      await task(controller.signal)
    } catch (requestError) {
      if (!controller.signal.aborted) setError(requestError.message)
    } finally {
      operation.current = null
      if (!controller.signal.aborted) setBusy('')
    }
  }

  function uploadDocument(file) {
    if (!file || !settings) return
    run('Reading menu document', async (signal) => {
      if (file.size > settings.maxDocumentBytes) throw new Error('Menu documents cannot exceed 12 MB.')
      const body = new FormData()
      body.append('document', file)
      const result = await apiRequest(`${endpoint}/document`, { method: 'POST', body, signal })
      signal.throwIfAborted()
      setDocument({ name: file.name, count: result.dishes.length, warnings: result.warnings })
      setDishes((current) => [...current.filter((dish) => dish.saved), ...result.dishes])
      setFilter('all')
      setEditing('')
    })
  }

  async function checkDuplicates(rows, signal) {
    const queue = rows.filter((dish) => !dish.saved && dish.categoryId && eligible(dish, categories))
    const duplicates = new Set()
    for (let index = 0; index < queue.length; index += 25) {
      const entries = queue.slice(index, index + 25).map(({ id, name, categoryId }) => ({ id, name, categoryId }))
      const data = await apiRequest(`${endpoint}/duplicates`, { method: 'POST', body: { rows: entries }, signal })
      for (const id of data.duplicates) duplicates.add(id)
    }
    return duplicates
  }

  function analyse() {
    const label = !images.length ? 'Checking extracted dishes'
      : document ? 'Analysing images and matching dishes' : 'Analysing dish images'
    run(label, async (signal) => {
      const updated = new Map(imageById)
      const queue = images.filter((image) => !image.token || image.error || image.visionIssue)
      let done = images.length - queue.length
      if (images.length) setProgress({ done, total: images.length })
      await processInGroups(queue, signal, async (image) => {
        const body = new FormData()
        body.append('image', image.file)
        body.append('originalFilename', image.file.name)
        let patch
        try {
          const result = await apiRequest(`${endpoint}/${image.id}/analyse`, { method: 'POST', body, signal })
          if (result.id !== image.id) throw new Error('Analysis did not match this image ID.')
          patch = {
            token: result.token, hash: result.hash, visualName: result.visualName,
            visualCategoryId: result.visualCategoryId ?? result.categoryId, visionIssue: result.visionIssue,
            suggestedName: result.name, suggestedCategory: result.categoryId, recognitionStatus: result.status,
            recognitionNote: result.note, imageDuplicate: result.imageDuplicate, error: '',
          }
        } catch (requestError) {
          if (signal.aborted) return
          patch = { error: requestError.message }
        }
        if (signal.aborted) return
        updated.set(image.id, { ...image, ...patch })
        setImages((current) => current.map((item) => item.id === image.id ? { ...item, ...patch } : item))
        setProgress({ done: ++done, total: images.length })
      })
      if (!document) {
        const byOrigin = new Map(dishes.filter((dish) => dish.originImageId).map((dish) => [dish.originImageId, dish]))
        const drafts = [...updated.values()].filter((image) => !discardedImageDrafts.current.has(image.id)).map((image) => {
          const previous = byOrigin.get(image.id)
          if (previous?.saved) return previous
          return {
            id: image.id, originImageId: image.id, imageId: image.id, price: '', description: '',
            source: 'Uploaded image', proposal: image.recognitionStatus === 'Matched' ? 'Matched' : 'Review Required',
            ...previous,
            name: previous?.name || image.suggestedName || '',
            categoryId: previous?.categoryId || image.suggestedCategory || '',
            recognitionNote: image.recognitionNote || image.error || '',
          }
        })
        const currentIds = new Set(drafts.map((dish) => dish.id))
        const rows = [...dishes.filter((dish) => !currentIds.has(dish.id)), ...drafts]
        const existing = await checkDuplicates(rows, signal)
        setDishes(rows.map((dish) => dish.saved ? dish : { ...dish, existingDuplicate: existing.has(dish.id) }))
        return
      }
      const existing = await checkDuplicates(dishes, signal)
      if (!images.length) {
        setDishes((current) => current.map((dish) => dish.saved ? dish : {
          ...dish, existingDuplicate: existing.has(dish.id), proposal: 'Review Required',
        }))
        return
      }
      const reserved = new Set(dishes.filter((dish) => dish.manual || dish.saved).map((dish) => dish.imageId).filter(Boolean))
      const matches = await matchInWorker(dishes.filter((dish) => !dish.saved && !dish.manual),
        [...updated.values()].filter((image) => !reserved.has(image.id)), categories, signal)
      setDishes((current) => current.map((dish) => {
        if (dish.saved) return dish
        const proposal = matches.get(dish.id)
        const changed = proposal && proposal.imageId !== dish.imageId
        return {
          ...dish, ...proposal, existingDuplicate: existing.has(dish.id),
          ...(changed ? { verified: false, reuse: false, importError: '' } : {}),
        }
      }))
    })
  }

  function importDishes() {
    run('Importing verified dishes', async (signal) => {
      let done = 0
      let successes = 0
      setProgress({ done, total: selected.length })
      await processInGroups(selected, signal, async (dish) => {
        const image = imageById.get(dish.imageId)
        const fields = {
          verified: 'true', name: dish.name, categoryId: dish.categoryId, price: dish.price, description: dish.description,
        }
        let body = { ...fields, documentToken: dish.documentToken }
        if (image) {
          body = new FormData()
          body.append('image', image.file)
          for (const [name, value] of Object.entries({
            ...fields, imageId: image.id, token: image.token, reuseImage: String(Boolean(dish.reuse)),
          })) body.append(name, value)
        }
        try {
          const result = await apiRequest(`${endpoint}/${dish.id}/save`, { method: 'POST', body, signal })
          if (result.id !== dish.id || result.imageId !== (image?.id || '')) throw new Error('The saved dish did not match the selected record. Retry the dish to confirm.')
          if (signal.aborted) return
          successes++
          updateDish(dish.id, { saved: true, selected: false, importError: '' })
        } catch (requestError) {
          if (signal.aborted) return
          const conflict = requestError.status === 409
          const imageConflict = conflict && /^This image/.test(requestError.message)
          if (imageConflict && image) setImages((items) => items.map((item) => item.id === image.id ? { ...item, imageDuplicate: true } : item))
          updateDish(dish.id, {
            importError: requestError.message, existingDuplicate: conflict && !imageConflict,
            ...(conflict ? { verified: false } : {}),
          })
        }
        if (!signal.aborted) setProgress({ done: ++done, total: selected.length })
      })
      if (successes) await reload()
    })
  }

  function close() {
    if (busy === 'Importing verified dishes') return
    operation.current?.abort()
    dialog.current.close()
    onClose()
  }

  function addSelection(files) {
    if (!settings || busy) return
    setError('')
    const incoming = [...files].map((file) => ({ file, path: file.webkitRelativePath || file.name }))
    addImages(incoming, incoming[0]?.file.webkitRelativePath?.split('/')[0] || 'Selected images')
  }

  return (
    <dialog ref={dialog} className="admin-modal admin-bulk-menu" aria-labelledby="admin-bulk-menu-title"
      onCancel={(event) => { event.preventDefault(); close() }}>
      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div><p className="admin-eyebrow">MENU MANAGEMENT</p><h3 id="admin-bulk-menu-title">Smart Bulk Upload</h3></div>
          <button className="admin-icon-button" type="button" aria-label="Close bulk upload" disabled={busy === 'Importing verified dishes'} onClick={close}><X size={18} /></button>
        </div>
        {error && <p className="admin-bulk-sheet-message" role="alert">{error}</p>}
        <div className="admin-bulk-sources">
          <section className="admin-bulk-drop" aria-labelledby="admin-bulk-document-title">
            <h4 id="admin-bulk-document-title">Upload Menu Document</h4>
            <label>Menu document
              <input type="file" accept=".xlsx,.xls,.csv,.pdf,.docx,.txt" disabled={!settings || Boolean(busy)}
                onChange={(event) => { uploadDocument(event.target.files[0]); event.target.value = '' }} />
            </label>
            <small>Excel, CSV, PDF, Word or plain text. Up to 12 MB.</small>
            {document && <p role="status">{document.name} · {document.count} dishes extracted</p>}
            {document && <button className="admin-secondary-button" type="button" disabled={Boolean(busy)} onClick={() => {
              setDocument(null)
              setDishes((current) => current.filter((dish) => dish.saved))
              setFilter('all')
              setEditing('')
            }}>Remove document</button>}
            {!!document?.warnings.length && <p className="admin-bulk-sheet-message">{document.warnings.join('\n')}</p>}
          </section>
          <section className={`admin-bulk-drop${dragging ? ' is-dragging' : ''}`} aria-labelledby="admin-bulk-images-title"
            onDragOver={(event) => { event.preventDefault(); if (!busy && settings) setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => { event.preventDefault(); setDragging(false); addSelection(event.dataTransfer.files) }}>
            <h4 id="admin-bulk-images-title">Upload Image Folder</h4>
            <label>Image folder
              <input type="file" multiple webkitdirectory="" disabled={!settings || Boolean(busy)}
                onChange={(event) => { addSelection(event.target.files); event.target.value = '' }} />
            </label>
            <label>Image ZIP
              <input type="file" accept=".zip" disabled={!settings || Boolean(busy)} onChange={(event) => {
                const file = event.target.files[0]
                event.target.value = ''
                if (file) run('Reading image ZIP', async (signal) => addImages(await readImageZip(file, settings.maxUploadBytes, signal), file.name))
              }} />
            </label>
            <label>Individual images
              <input type="file" multiple accept={imageAccept} disabled={!settings || Boolean(busy)}
                onChange={(event) => { addSelection(event.target.files); event.target.value = '' }} />
            </label>
            <small>Drop images here or choose a nested folder. Up to 250 images and 250 MB per import.</small>
            {images.length > 0 && <p role="status">{folderName} · {images.length} images detected</p>}
          </section>
        </div>
        <input ref={replaceInput} type="file" accept={imageAccept} hidden onChange={(event) => {
          const file = event.target.files[0]
          event.target.value = ''
          if (file && !busy) addImages([{ file, path: file.name }], '', replacing.current)
        }} />
        {images.length > 0 && (
          <details className="admin-bulk-image-library">
            <summary>Uploaded images · {unmatchedImages.length} unassigned</summary>
            {[['Unassigned images', unmatchedImages], ['Assigned images', images.filter((image) => usedImageIds.has(image.id))]]
              .filter(([, list]) => list.length).map(([title, list]) => <section key={title}>
                <h4>{title}</h4>
                <div className="admin-bulk-image-grid">
              {list.map((image) => (
                <article className="admin-bulk-image-option" key={image.id}>
                  <img src={image.preview} alt="" loading="lazy" />
                  <span title={image.path}>{image.path}</span>
                  <small>{image.error || (usedImageIds.has(image.id) ? 'Assigned' : image.visionIssue || 'Unassigned')}</small>
                  <div className="admin-bulk-row-actions">
                    <button className="admin-secondary-button" type="button" disabled={Boolean(busy)} onClick={() => {
                      replacing.current = image.id
                      replaceInput.current.click()
                    }}>Replace</button>
                    <button className="admin-secondary-button" type="button" disabled={Boolean(busy)} onClick={() => removeImage(image)}>Remove</button>
                  </div>
                </article>
              ))}
                </div>
              </section>)}
          </details>
        )}
        <div className="admin-bulk-toolbar">
          <button className="admin-primary-button" type="button" disabled={Boolean(busy) || (!document && !images.length)}
            onClick={analyse}>Analyse &amp; Match Dishes</button>
          <label>Filter results
            <select value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="all">All dishes</option><option value="matched">Matched</option><option value="unmatched">Unmatched</option>
              <option value="duplicates">Duplicates</option><option value="review">Review required</option>
            </select>
          </label>
          <label>Sort by
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="document">Document order</option><option value="name">Dish name</option>
            </select>
          </label>
        </div>
        {busy && <div className="admin-bulk-progress" role="status">
          {busy}{progress ? ` · ${progress.done} of ${progress.total}` : ''}
          <progress value={progress?.done} max={progress?.total} aria-label={busy} />
        </div>}
        {dishes.length > 0 && <>
          <div className="admin-bulk-toolbar">
            <label>Category for selected dishes
              <select value={category} disabled={Boolean(busy)} onChange={(event) => setCategory(event.target.value)}>
                <option value="">Choose category</option>
                {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <button className="admin-secondary-button" type="button" disabled={Boolean(busy) || !category || !dishes.some((dish) => dish.selected && !dish.saved)}
              onClick={() => setDishes((items) => items.map((dish) => dish.selected && !dish.saved
                ? { ...dish, categoryId: category, verified: false, existingDuplicate: false, review: true } : dish))}>Apply category</button>
            <button className="admin-secondary-button" type="button" disabled={Boolean(busy) || !ready.length}
              onClick={() => {
                const ids = new Set(ready.map((dish) => dish.id))
                setDishes((items) => items.map((dish) => ({ ...dish, selected: ids.has(dish.id) })))
              }}>Select All Verified</button>
          </div>
          <p className="admin-bulk-counts" aria-live="polite">
            {dishes.length} dishes · {images.filter((image) => image.token).length} images analysed · {ready.length} verified · {selected.length} selected for import · {dishes.filter((dish) => dish.saved).length} imported · {dishes.filter((dish) => dish.importError).length} import failures
          </p>
          {visible.length ? <table className="admin-bulk-table">
            <thead><tr><th scope="col">Select</th><th scope="col">Matched image</th><th scope="col">Dish</th><th scope="col">Verification</th></tr></thead>
            <tbody>
              {visible.map((dish) => {
                const image = imageById.get(dish.imageId)
                const disabled = Boolean(busy) || dish.saved
                const value = status(dish)
                return (
                  <tr key={dish.id}>
                    <td><input type="checkbox" aria-label={`Select ${dish.name}`} checked={Boolean(dish.selected)} disabled={disabled}
                      onChange={(event) => updateDish(dish.id, { selected: event.target.checked })} /></td>
                    <td>
                      {image ? <><img src={image.preview} alt="" loading="lazy" /><span>{image.path}</span></> : <span>No image selected</span>}
                      {!dish.saved && <button className="admin-secondary-button admin-bulk-change" type="button" disabled={disabled || !images.length}
                        onClick={() => setPicker(dish.id)}>Change Image{dish.candidates?.length > 1 ? ` (${dish.candidates.length} suggestions)` : ''}</button>}
                    </td>
                    <td>
                      {editing === dish.id ? <>
                        <label>Dish name<input value={dish.name} maxLength={140} disabled={disabled}
                          onChange={(event) => editDish(dish, { name: event.target.value })} /></label>
                        <label>Existing category<select value={dish.categoryId} disabled={disabled}
                          onChange={(event) => editDish(dish, { categoryId: event.target.value })}>
                          <option value="">Choose category</option>
                          {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                        </select></label>
                        <label>Price (optional)<input type="number" min="0" step="0.01" value={dish.price} disabled={disabled}
                          onChange={(event) => editDish(dish, { price: event.target.value })} /></label>
                        <label>Description<textarea value={dish.description} maxLength={2000} disabled={disabled}
                          onChange={(event) => editDish(dish, { description: event.target.value })} /></label>
                      </> : <>
                        <strong>{dish.name || 'Dish name required'}</strong>
                        <p>{categories.find((item) => item.id === dish.categoryId)?.name || (dish.documentCategory ? `${dish.documentCategory} · select existing category` : 'Category required')}{dish.price !== '' ? ` · ₹${dish.price}` : ''}</p>
                        {dish.description && <p>{dish.description}</p>}
                      </>}
                      <small>{dish.source}</small>
                    </td>
                    <td>
                      <strong>{value}</strong>
                      {dish.review && !dish.saved && <p>{dish.originImageId ? 'Confirm the dish name and category.' : 'Check the extracted document text and category.'}</p>}
                      {dish.recognitionNote && !dish.saved && <p>{dish.recognitionNote}</p>}
                      {!images.length && dish.documentToken && !dish.saved && <p>You can add a photo after importing.</p>}
                      {image?.error && <p>{image.error}</p>}
                      {dish.importError && <p role="status">{dish.importError}</p>}
                      {!dish.saved && <>
                        {needsReuse(dish) && <label className="admin-bulk-verify">
                          <input type="checkbox" checked={Boolean(dish.reuse)} disabled={disabled}
                            onChange={(event) => updateDish(dish.id, { reuse: event.target.checked }, true)} /> Approve reuse of this image
                        </label>}
                        <label className="admin-bulk-verify"><input type="checkbox" checked={value === 'Verified'}
                          disabled={disabled || !canVerify(dish)}
                          onChange={(event) => updateDish(dish.id, { verified: event.target.checked })} /> Verify dish</label>
                        <div className="admin-bulk-row-actions">
                          <button className="admin-secondary-button" type="button" disabled={disabled}
                            onClick={() => setEditing(editing === dish.id ? '' : dish.id)}>{editing === dish.id ? 'Done' : 'Edit'}</button>
                          <button className="admin-secondary-button" type="button" disabled={disabled}
                            onClick={() => {
                              if (dish.originImageId) discardedImageDrafts.current.add(dish.originImageId)
                              setDishes((items) => items.filter((item) => item.id !== dish.id))
                            }}>Remove</button>
                        </div>
                      </>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table> : <p>No dishes match this filter.</p>}
        </>}
        <div className="admin-bulk-toolbar admin-bulk-footer">
          <button className="admin-secondary-button" type="button" disabled={busy === 'Importing verified dishes'} onClick={close}>Cancel</button>
          <button className="admin-primary-button" type="button" disabled={Boolean(busy) || !selected.length}
            onClick={importDishes}>Import Verified Dishes</button>
        </div>
      </section>
      {pickedDish && <ImagePicker dish={pickedDish} images={images} onClose={() => setPicker('')}
        onSelect={(imageId) => {
          updateDish(pickedDish.id, { imageId, reuse: false, manual: Boolean(imageId), proposal: imageId ? 'Review Required' : 'Image Not Found' }, true)
          setPicker('')
        }} />}
    </dialog>
  )
}
