import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { apiRequest } from '../services/api.js'
import { EventPresentation, PortfolioImage, PortfolioVideo } from '../pages/EventPortfolio.jsx'
import { portfolioVideoSource } from '../../server/src/lib/portfolioVideo.js'
import './AdminOurWorks.css'

const steps = ['Event Details', 'Photos & Videos', 'Preview & Publish']
const statuses = ['draft', 'published', 'unpublished', 'archived']
const photoTypes = '.jpg,.jpeg,.png,.webp'
const videoTypes = '.mp4,.webm'
const statusOf = (item) => item.isPublished ? 'published' : item.status === 'published' ? 'unpublished' : item.status || 'unpublished'
const categoryName = (category) => category?.title || category?.name || 'Unassigned'
const slugOf = (text) => text.normalize('NFKD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function errorMessage(error) {
  const details = Object.values(error.details || {}).filter((value) => typeof value === 'string')
  return details.length ? details.join('. ') : error.message || 'This action could not be completed.'
}

export async function loadPortfolioRecords(resource) {
  const rows = []
  for (let page = 1; ; page += 1) {
    const batch = await apiRequest(`/admin/${resource}?limit=100&page=${page}`)
    rows.push(...batch)
    if (batch.length < 100) return rows
  }
}

function eventForm(record, categoryId) {
  return {
    title: record?.title || '', slug: record?.slug || '', categoryId: record?.categoryId || categoryId || '',
    location: record?.location || '', venue: record?.venue || '', eventDate: record?.eventDate?.slice(0, 10) || '',
    shortDescription: record?.shortDescription || '', description: record?.description || '',
    coverImage: record?.coverImage || '',
    gallery: (record?.galleryImages || []).map((url, index) => ({ key: crypto.randomUUID(), url, caption: record.galleryCaptions?.[index] || '' })),
    videos: (record?.videos || []).map((video) => ({ ...video, key: crypto.randomUUID() })),
    status: record ? statusOf(record) : 'draft',
  }
}

function Input({ label, value, onChange, type = 'text', maxLength, required = false }) {
  return <label className="admin-field"><span>{label}{required ? ' *' : ''}</span>
    <input type={type} value={value} maxLength={maxLength} required={required} onChange={(event) => onChange(event.target.value)} />
  </label>
}

function UploadInput({ children, accept, multiple, folder, upload }) {
  return <label className="works-upload-input">
    <span>{children}</span>
    <input type="file" accept={accept} multiple={multiple || folder} {...(folder ? { webkitdirectory: '' } : {})}
      onChange={(event) => {
        upload([...event.target.files])
        event.target.value = ''
      }} />
  </label>
}

async function optimizedPhoto(file) {
  if (file.size <= 2 * 1024 * 1024 || typeof createImageBitmap !== 'function') return file
  const image = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 2400 / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', .9))
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.[^.]+$/, '.webp'), { type: 'image/webp' }) : file
  } finally {
    image.close()
  }
}

function moveRow(rows, from, to) {
  if (from === to || from < 0 || to < 0 || from >= rows.length || to >= rows.length) return rows
  const next = [...rows]
  const [entry] = next.splice(from, 1)
  next.splice(to, 0, entry)
  return next
}

function ReorderButtons({ index, size, move }) {
  return <>
    <button type="button" disabled={!index} onClick={() => move(index - 1)}>Move up</button>
    <button type="button" disabled={index === size - 1} onClick={() => move(index + 1)}>Move down</button>
  </>
}

function EventEditor({ record, categories, initialCategory, previewOnly, onClose, onSaved }) {
  const [form, setForm] = useState(() => eventForm(record, initialCategory))
  const initial = useRef(form)
  const [step, setStep] = useState(previewOnly ? 2 : 0)
  const [message, setMessage] = useState('')
  const [progress, setProgress] = useState(null)
  const [saving, setSaving] = useState(false)
  const [selected, setSelected] = useState([])
  const [videoLink, setVideoLink] = useState('')
  const [photoPreview, setPhotoPreview] = useState(null)
  const job = useRef(false)
  const dragPhoto = useRef(null)
  const creationKey = useRef(crypto.randomUUID())
  const dirty = JSON.stringify(form) !== JSON.stringify(initial.current) || Boolean(videoLink)
  const category = categories.find(({ id }) => id === form.categoryId)
  const set = (field, value) => setForm((current) => ({ ...current, [field]: value }))
  const updateEntry = (field, key, patch) => setForm((current) => ({
    ...current, [field]: current[field].map((item) => item.key === key ? { ...item, ...patch } : item),
  }))
  const reorder = (field, from, to) => setForm((current) => ({ ...current, [field]: moveRow(current[field], from, to) }))
  const preview = {
    ...form, category: { title: categoryName(category), slug: category?.slug },
    galleryImages: form.gallery.map(({ url }) => url), galleryCaptions: form.gallery.map(({ caption }) => caption),
  }
  const close = () => {
    if (!job.current && (!dirty || window.confirm('Discard unsaved changes to this event?'))) onClose()
  }

  useEffect(() => {
    if (!dirty && progress === null && !saving) return
    const unload = (event) => { event.preventDefault(); event.returnValue = '' }
    const navigation = (event) => {
      const anchor = event.target.closest('a[href]')
      if (!anchor || anchor.target || event.ctrlKey || event.metaKey || event.shiftKey || anchor.origin !== location.origin) return
      if (job.current || !window.confirm('Leave this editor and discard unsaved changes?')) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    window.addEventListener('beforeunload', unload)
    document.addEventListener('click', navigation, true)
    return () => {
      window.removeEventListener('beforeunload', unload)
      document.removeEventListener('click', navigation, true)
    }
  }, [dirty, progress, saving])

  const detailsValid = () => {
    if (!form.title.trim() || !form.location.trim() || !category) {
      setMessage('Select a category and enter the event name and location.')
      setStep(0)
      return false
    }
    if (form.slug.trim() && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim())) {
      setMessage('The event URL can contain lowercase letters, numbers and hyphens.')
      setStep(0)
      return false
    }
    return true
  }

  const navigate = (target) => {
    setMessage('')
    if (target > 0 && !detailsValid()) return
    setStep(target)
  }

  const upload = async (files, purpose, key) => {
    if (job.current || !files.length) return
    const isVideo = purpose === 'videos' || purpose === 'replace'
    const remaining = purpose === 'gallery' ? 30 - form.gallery.length : purpose === 'videos' ? 20 - form.videos.length : 1
    const accepted = files.filter((file) => (isVideo ? /\.(mp4|webm)$/i : /\.(jpe?g|png|webp)$/i).test(file.name))
    if (!accepted.length || remaining < 1) {
      setMessage(remaining < 1 ? 'This event has reached its upload limit.' : isVideo ? 'Choose MP4 or WebM files.' : 'Choose JPEG, PNG or WebP photographs.')
      return
    }
    job.current = true
    setMessage('')
    const queue = accepted.slice(0, remaining)
    const failures = accepted.length < files.length ? ['Some unsupported files were skipped.'] : []
    if (accepted.length > queue.length) failures.push('Files above the event upload limit were skipped.')
    for (let index = 0; index < queue.length; index += 1) {
      const file = queue[index]
      setProgress({ index, total: queue.length, name: file.name, value: 0 })
      try {
        if (isVideo && file.size > 100 * 1024 * 1024) throw new Error('Video exceeds 100 MB.')
        const mediaFile = isVideo ? file : await optimizedPhoto(file)
        const data = new FormData()
        data.append('file', mediaFile)
        const media = await apiRequest(`/admin/media/event-${isVideo ? 'video' : 'photo'}`, {
          method: 'POST', body: data,
          onUploadProgress: (value) => setProgress((current) => current && ({ ...current, value })),
        })
        if (purpose === 'cover') set('coverImage', media.url)
        else if (purpose === 'thumbnail') updateEntry('videos', key, { thumbnail: media.url })
        else if (purpose === 'replace') updateEntry('videos', key, { url: media.url })
        else {
          const item = { key: crypto.randomUUID(), url: media.url, ...(isVideo ? { title: file.name.replace(/\.[^.]+$/, '').slice(0, 180), thumbnail: '' } : { caption: '' }) }
          setForm((current) => ({ ...current, [purpose]: [...current[purpose], item] }))
        }
      } catch (error) {
        failures.push(`${file.name}: ${errorMessage(error)}`)
      }
    }
    job.current = false
    setProgress(null)
    setMessage(failures.join(' '))
  }

  const save = async (status) => {
    if (job.current || !detailsValid()) return
    const { gallery, videos, slug, ...details } = form
    const data = {
      ...details, status, title: details.title.trim(), location: details.location.trim(),
      ...(slug.trim() && { slug: slug.trim() }),
      ...(!record && { creationKey: creationKey.current }),
      galleryImages: gallery.map(({ url }) => url), galleryCaptions: gallery.map(({ caption }) => caption),
      videos: videos.map(({ url, title, thumbnail }) => ({ url, title, thumbnail })),
    }
    job.current = true
    setSaving(true)
    setMessage('')
    try {
      const saved = await apiRequest(record ? `/admin/event-items/${record.id}` : '/admin/event-items', {
        method: record ? 'PATCH' : 'POST', body: data,
      })
      onSaved(saved, statusOf(saved))
    } catch (error) {
      setMessage(errorMessage(error))
    } finally {
      job.current = false
      setSaving(false)
    }
  }

  const removePhotos = (ids) => {
    if (!window.confirm(`Remove ${ids.length === 1 ? 'this photograph' : `${ids.length} photographs`} from the event gallery?`)) return
    setForm((current) => ({ ...current, gallery: current.gallery.filter(({ key }) => !ids.includes(key)) }))
    setSelected((current) => current.filter((key) => !ids.includes(key)))
  }

  const addLink = () => {
    const url = videoLink.trim()
    if (!portfolioVideoSource(url)) { setMessage('Enter a YouTube or HTTPS MP4/WebM link.'); return }
    if (form.videos.length >= 20) { setMessage('An event can contain up to 20 videos.'); return }
    set('videos', [...form.videos, { key: crypto.randomUUID(), url, title: 'Event highlight', thumbnail: '' }])
    setVideoLink('')
    setMessage('')
  }

  return (
    <section className="admin-panel works-editor" aria-labelledby="works-editor-title">
      <header className="admin-panel-heading">
        <h2 id="works-editor-title">{previewOnly ? 'Event Preview' : record ? 'Edit Event' : 'Add New Event'}</h2>
        <button type="button" className="admin-secondary-button" disabled={saving || progress !== null} onClick={close}>Close</button>
      </header>
      {!previewOnly && <nav className="admin-tabs" aria-label="Event editor steps">
        {steps.map((label, index) => <button key={label} type="button" aria-current={step === index ? 'step' : undefined}
          disabled={saving || progress !== null || (!record && index > step + 1)}
          onClick={() => navigate(index)}>{index + 1}. {index === 1 && !record ? 'Upload Media' : label}</button>)}
      </nav>}
      {message && <p className="works-message" role="alert">{message}</p>}
      {progress && <div className="works-progress" role="status">
        <span>Uploading {progress.name} ({progress.index + 1}/{progress.total})</span>
        <progress max={progress.total} value={progress.index + progress.value} aria-label="Upload progress" />
      </div>}
      <fieldset className="works-fields" disabled={saving || progress !== null}>
        {step === 0 && <div className="admin-form-grid works-detail-fields">
          <label className="admin-field"><span>Event Category *</span><select value={form.categoryId} required onChange={(event) => set('categoryId', event.target.value)}>
            <option value="">Select a category</option>
            {categories.map((item) => <option key={item.id} value={item.id}>{categoryName(item)}{item.isPublished ? '' : ' (hidden)'}</option>)}
          </select></label>
          <Input label="Event Name" value={form.title} onChange={(value) => set('title', value)} maxLength={180} required />
          <Input label="Location" value={form.location} onChange={(value) => set('location', value)} maxLength={180} required />
          <Input label="Venue (optional)" value={form.venue} onChange={(value) => set('venue', value)} maxLength={180} />
          <Input label="Event Date (optional)" type="date" value={form.eventDate} onChange={(value) => set('eventDate', value)} />
          <label className="admin-field admin-field--wide"><span>Short Description (optional)</span><textarea rows={3} value={form.shortDescription} maxLength={500} onChange={(event) => set('shortDescription', event.target.value)} /></label>
          {record?.description && <label className="admin-field admin-field--wide"><span>Full Description (optional)</span><textarea rows={4} value={form.description} maxLength={6000} onChange={(event) => set('description', event.target.value)} /></label>}
          <details className="admin-field--wide"><summary>Advanced URL settings</summary>
            <Input label="Event URL slug" value={form.slug} maxLength={200} onChange={(value) => set('slug', value)} />
            {!form.slug && form.title && <small>Suggested URL: {slugOf(form.title) || 'event'}</small>}
          </details>
        </div>}
        {step === 1 && <>
          <section className="works-media-section" aria-label="Cover Photograph">
            <h3>Cover Photograph</h3>
            {form.coverImage && <PortfolioImage className="works-cover" src={form.coverImage} alt="Current event cover" />}
            <div className="works-actions">
              <UploadInput accept={photoTypes} upload={(files) => upload(files, 'cover')}>{form.coverImage ? 'Replace Cover' : 'Upload Cover'}</UploadInput>
              {form.coverImage && <button type="button" onClick={() => { if (window.confirm('Remove the cover selection?')) set('coverImage', '') }}>Remove Cover</button>}
            </div>
          </section>
          <section className="works-media-section" aria-label="Gallery Photographs" onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); upload([...event.dataTransfer.files], 'gallery') }}>
            <h3>Gallery Photographs</h3>
            <p>Drop photos here or select up to 30 per event.</p>
            <div className="works-actions">
              <UploadInput accept={photoTypes} multiple upload={(files) => upload(files, 'gallery')}>Add Photos</UploadInput>
              <UploadInput accept={photoTypes} folder upload={(files) => upload(files, 'gallery')}>Choose Folder</UploadInput>
              {selected.length > 0 && <button type="button" onClick={() => removePhotos(selected)}>Remove Selected ({selected.length})</button>}
            </div>
            <div className="works-media-grid">
              {form.gallery.map((photo, index) => <article key={photo.key} onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  const from = dragPhoto.current
                  dragPhoto.current = null
                  if (from === null || event.dataTransfer.files.length) return
                  event.stopPropagation()
                  event.preventDefault()
                  reorder('gallery', from, index)
                }}>
                <button className="works-photo-preview" type="button" draggable onDragStart={(event) => {
                  dragPhoto.current = index
                  event.dataTransfer.setData('text/plain', String(index))
                }} onDragEnd={() => { dragPhoto.current = null }} onClick={() => setPhotoPreview(photo)} aria-label={`Preview photograph ${index + 1}`}>
                  <PortfolioImage src={photo.url} />
                </button>
                <label className="admin-check-field"><input type="checkbox" checked={selected.includes(photo.key)}
                  onChange={(event) => setSelected((current) => event.target.checked ? [...current, photo.key] : current.filter((key) => key !== photo.key))} />
                  <span>Select photo {index + 1}</span>
                </label>
                <Input label="Caption (optional)" value={photo.caption} onChange={(caption) => updateEntry('gallery', photo.key, { caption })} maxLength={300} />
                <div className="works-actions">
                  <button type="button" disabled={form.coverImage === photo.url} onClick={() => set('coverImage', photo.url)}>{form.coverImage === photo.url ? 'Current Cover' : 'Set as Cover'}</button>
                  <ReorderButtons index={index} size={form.gallery.length} move={(to) => reorder('gallery', index, to)} />
                  <button type="button" onClick={() => removePhotos([photo.key])}>Remove</button>
                </div>
              </article>)}
            </div>
          </section>
          <section className="works-media-section" aria-label="Event Videos">
            <h3>Event Videos</h3>
            <div className="works-actions">
              <UploadInput accept={videoTypes} multiple upload={(files) => upload(files, 'videos')}>Add Video Files</UploadInput>
              <Input label="YouTube or video link" value={videoLink} onChange={setVideoLink} maxLength={1000} />
              <button type="button" onClick={addLink}>Add Video Link</button>
            </div>
            <div className="works-media-grid">
              {form.videos.map((video, index) => <article key={video.key}>
                <PortfolioVideo key={video.url} video={video} />
                <Input label="Video Title" value={video.title || ''} onChange={(title) => updateEntry('videos', video.key, { title })} maxLength={180} />
                <details><summary>Replace video link</summary><Input label="Video URL" value={video.url} onChange={(url) => updateEntry('videos', video.key, { url })} maxLength={1000} /></details>
                <div className="works-actions">
                  <UploadInput accept={photoTypes} upload={(files) => upload(files, 'thumbnail', video.key)}>{video.thumbnail ? 'Replace Thumbnail' : 'Add Thumbnail'}</UploadInput>
                  <UploadInput accept={videoTypes} upload={(files) => upload(files, 'replace', video.key)}>Replace File</UploadInput>
                  <ReorderButtons index={index} size={form.videos.length} move={(to) => reorder('videos', index, to)} />
                  <button type="button" onClick={() => {
                    if (window.confirm(`Remove “${video.title || 'this video'}” from the event?`)) set('videos', form.videos.filter((entry) => entry.key !== video.key))
                  }}>Remove</button>
                </div>
              </article>)}
            </div>
          </section>
        </>}
        {step === 2 && <>
          {!previewOnly && <p className="works-preview-label">Public page preview</p>}
          {!previewOnly && category && !category.isPublished && <p role="note">This category is hidden. Publish the category to make its published events visible.</p>}
          <EventPresentation event={preview} preview />
          {record && !previewOnly && <label className="admin-field works-publication"><span>Publication status</span>
            <select value={form.status} onChange={(event) => set('status', event.target.value)}>
              {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </label>}
        </>}
        {!previewOnly && <div className="works-actions works-editor-actions">
          {step > 0 && <button type="button" className="admin-secondary-button" onClick={() => navigate(step - 1)}>Back</button>}
          {step < 2 ? (
            <>
              <button type="button" className="admin-primary-button" onClick={() => navigate(step + 1)}>Continue</button>
              {record && <button type="button" className="admin-secondary-button" onClick={() => save(form.status)}>Save Changes</button>}
            </>
          ) : record ? (
            <button type="button" className="admin-primary-button" onClick={() => save(form.status)}>{saving ? 'Saving…' : 'Save Changes'}</button>
          ) : (
            <><button type="button" className="admin-secondary-button" onClick={() => save('draft')}>Save as Draft</button>
            <button type="button" className="admin-primary-button" onClick={() => save('published')}>{saving ? 'Saving…' : 'Publish Event'}</button></>
          )}
        </div>}
      </fieldset>
      {photoPreview && <PhotoEditorPreview photo={photoPreview} close={() => setPhotoPreview(null)} />}
    </section>
  )
}

function PhotoEditorPreview({ photo, close }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  return <dialog ref={ref} className="works-photo-dialog" aria-label="Photograph preview" onCancel={close}>
    <button type="button" className="admin-secondary-button" onClick={close}>Close Preview</button>
    <PortfolioImage src={photo.url} alt={photo.caption || 'Event photograph'} eager />
  </dialog>
}

export default function AdminOurWorks({ categories, initialCategory, onEditingChange }) {
  const [records, setRecords] = useState([])
  const [editor, setEditor] = useState(null)
  const [filter, setFilter] = useState({ category: initialCategory, location: '', status: '', search: '' })
  const [feedback, setFeedback] = useState({ loading: true })
  const saving = useRef(false)
  useEffect(() => { onEditingChange(Boolean(editor)) }, [editor, onEditingChange])
  useEffect(() => {
    let active = true
    loadPortfolioRecords('event-items').then((items) => {
      if (active) { setRecords(items); setFeedback({}) }
    }).catch((error) => {
      if (active) setFeedback({ error: errorMessage(error) })
    })
    return () => { active = false }
  }, [])

  const locations = [...new Map(records.filter(({ location }) => location).map(({ location }) => [location.toLowerCase(), location]))]
    .sort(([, left], [, right]) => left.localeCompare(right))
  const filtered = records.filter((item) => (
    (!filter.category || item.categoryId === filter.category) &&
    (!filter.location || item.location?.toLowerCase() === filter.location) &&
    (filter.status ? statusOf(item) === filter.status : statusOf(item) !== 'archived') &&
    [item.title, item.location, item.venue].some((value) => (value || '').toLowerCase().includes(filter.search.trim().toLowerCase()))
  ))
  const stats = [
    ['Total events', records.filter((item) => statusOf(item) !== 'archived').length],
    ['Published events', records.filter((item) => statusOf(item) === 'published').length],
    ['Draft events', records.filter((item) => statusOf(item) === 'draft').length],
    ['Photographs', new Set(records.flatMap((item) => [item.coverImage, ...(item.galleryImages || [])]).filter(Boolean)).size],
    ['Videos', records.reduce((count, item) => count + (item.videos?.length || 0), 0)],
  ]
  const setFilterField = (field, value) => setFilter((current) => ({ ...current, [field]: value }))
  const saved = (event, status) => {
    setRecords((current) => current.some(({ id }) => id === event.id) ? current.map((item) => item.id === event.id ? event : item) : [event, ...current])
    setFeedback({ success: status === 'published' ? `“${event.title}” published.` : `“${event.title}” saved as ${status}.` })
    setEditor(null)
  }
  const changeStatus = async (event, status) => {
    if (saving.current) return
    if (status === 'archived' && !window.confirm(`Archive “${event.title}”? It will be removed from public listings. Its details and media will be retained.`)) return
    saving.current = true
    setFeedback({ busy: true })
    try {
      const result = await apiRequest(`/admin/event-items/${event.id}`, { method: 'PATCH', body: { status } })
      saved(result, status)
    } catch (error) {
      setFeedback({ error: errorMessage(error) })
    } finally {
      saving.current = false
    }
  }

  if (editor) return <EventEditor record={editor.record} categories={categories} initialCategory={filter.category} previewOnly={editor.preview}
    onClose={() => setEditor(null)} onSaved={saved} />

  return (
    <section className="admin-panel works-manager" aria-label="Individual events">
      <div className="admin-panel-heading"><h2>Individual Events</h2>
        <button type="button" className="admin-primary-button" onClick={() => { setFeedback((current) => ({ ...current, success: '' })); setEditor({}) }} disabled={!categories.length}>
          <Plus size={16} aria-hidden="true" /> Add New Event
        </button>
      </div>
      {!categories.length && <p>Add an event category before creating an event.</p>}
      {feedback.error && <p role="alert">{feedback.error}</p>}
      {feedback.success && <p role="status">{feedback.success}</p>}
      {feedback.loading ? <p role="status">Loading events…</p> : <>
        <dl className="works-stats">{stats.map(([label, count]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}</dl>
        <div className="works-filters">
          <Input label="Search events" value={filter.search} onChange={(value) => setFilterField('search', value)} />
          <label className="admin-field">Category<select value={filter.category} onChange={(event) => setFilterField('category', event.target.value)}>
            <option value="">All categories</option>{categories.map((item) => <option key={item.id} value={item.id}>{categoryName(item)}</option>)}
          </select></label>
          <label className="admin-field">Location<select value={filter.location} onChange={(event) => setFilterField('location', event.target.value)}>
            <option value="">All locations</option>{locations.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select></label>
          <label className="admin-field">Publication status<select value={filter.status} onChange={(event) => setFilterField('status', event.target.value)}>
            <option value="">All active statuses</option>{statuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select></label>
        </div>
        {filtered.length ? <ul className="works-event-list">
          {filtered.map((item) => {
            const category = categories.find(({ id }) => id === item.categoryId)
            const status = statusOf(item)
            const photos = new Set([item.coverImage, ...(item.galleryImages || [])].filter(Boolean)).size
            return <li key={item.id}>
              <PortfolioImage className="works-list-cover" src={item.coverImage || item.galleryImages?.[0]} />
              <div><strong>{item.title}</strong><p>{[categoryName(category), item.location].filter(Boolean).join(' · ')}</p></div>
              <p>{photos} photos · {item.videos?.length || 0} videos</p><span className="works-status">{status}</span>
              <div className="works-actions">
                <button type="button" onClick={() => setEditor({ record: item })}>Edit</button>
                <button type="button" onClick={() => setEditor({ record: item, preview: true })}>Preview</button>
                {item.isPublished && category?.isPublished && <Link to={`/events/${category.slug}/${item.slug}`} target="_blank" rel="noopener">Public Page</Link>}
                {status === 'published' && <button type="button" disabled={feedback.busy} onClick={() => changeStatus(item, 'unpublished')}>Unpublish</button>}
                {status === 'archived'
                  ? <button type="button" disabled={feedback.busy} onClick={() => changeStatus(item, 'draft')}>Restore Draft</button>
                  : <button type="button" disabled={feedback.busy} onClick={() => changeStatus(item, 'archived')}>Archive</button>}
              </div>
            </li>
          })}
        </ul> : <p>No events match these filters.</p>}
      </>}
    </section>
  )
}
