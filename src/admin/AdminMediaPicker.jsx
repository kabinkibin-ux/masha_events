import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Image as ImageIcon, Images, Upload, X } from 'lucide-react'
import { apiRequest } from '../services/api.js'
import { resolveMediaUrl } from '../services/mediaUrl.js'

function asList(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.items)) return data.items
  if (Array.isArray(data?.results)) return data.results
  return []
}

function recordId(record) {
  return record?._id || record?.id || record?.slug || ''
}

export const isAcceptedImageFile = (file) => {
  if (!file) return false
  const acceptedMimes = [
    'image/jpeg', 'image/jpg', 'image/pjpeg', 'image/jfif',
    'image/png', 'image/x-png',
    'image/webp',
    'image/gif',
    'image/avif',
  ]
  const mime = String(file.type || '').toLowerCase().trim()
  if (acceptedMimes.includes(mime)) return true
  const name = String(file.name || '').toLowerCase()
  return /\.(jpe?g|png|webp|gif|avif|jfif)$/i.test(name)
}

function GalleryImagePicker({
  onClose,
  onSelect,
  title = 'Choose an Image',
  multiple = false,
  selectedValues = [],
  uploadEndpoint = '/admin/media/upload',
}) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(() => (
    multiple ? selectedValues.map((url) => ({ url })) : null
  ))
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const uploadRef = useRef(null)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      setItems(asList(await apiRequest('/admin/media')).filter((item) => !item.mimeType?.startsWith('video/')))
    } catch (requestError) {
      setError(requestError.message || 'Unable to load gallery images.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const uploadNew = async (event) => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (!files.length) return
    if (files.some((file) => !isAcceptedImageFile(file))) {
      setError('Only JPG, JPEG, PNG, WebP, GIF, and AVIF images are accepted.')
      return
    }
    if (files.some((file) => file.size > 5242880)) {
      setError('Image exceeds the 5 MB upload limit.')
      return
    }
    setUploading(true)
    setError('')
    const uploadedImages = []
    try {
      for (const file of files) {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('title', file.name)
        formData.append('description', file.name)
        formData.append('altText', 'Masha website image')
        const media = await apiRequest(uploadEndpoint, { method: 'POST', body: formData })
        uploadedImages.push({
          ...media,
          url: media.url,
          filename: media.filename || file.name,
        })
      }
      setSelected((current) => (
        multiple
          ? [...(Array.isArray(current) ? current.filter((item) => !uploadedImages.some((uploaded) => item.url === uploaded.url)) : []), ...uploadedImages]
          : uploadedImages[0]
      ))
      await load()
    } catch (requestError) {
      setError(requestError.message || 'Unable to upload image.')
    } finally {
      setUploading(false)
    }
  }

  const term = search.trim().toLowerCase()
  const filtered = items.filter((item) => {
    if (!term) return true
    return [item.filename, item.title, item.description, item.altText]
      .some((value) => String(value || '').toLowerCase().includes(term))
  })

  return createPortal(
    <div
      className="admin-media-picker-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="admin-media-picker" role="dialog" aria-modal="true" aria-labelledby="admin-media-picker-title">
        <header className="admin-media-picker-header">
          <div>
            <p className="admin-eyebrow">GALLERY &amp; MEDIA</p>
            <h2 id="admin-media-picker-title">{title}</h2>
          </div>
          <button type="button" className="admin-icon-button" aria-label="Close gallery" onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <div className="admin-media-picker-toolbar">
          <label className="admin-field">
            <span>Search gallery</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Filename or title" />
          </label>
          <input
            ref={uploadRef}
            className="admin-service-file-input"
            type="file"
            multiple={multiple}
            accept=".jpg,.jpeg,.png,.webp,.gif,.avif,.jfif,image/*"
            onChange={uploadNew}
          />
          <button type="button" className="admin-secondary-button" disabled={uploading} onClick={() => uploadRef.current?.click()}>
            <Upload size={16} />
            {uploading ? 'Uploading…' : 'Upload New Image'}
          </button>
        </div>

        {error && <p className="admin-alert admin-media-picker-alert" role="alert">{error}</p>}
        {loading ? (
          <p className="admin-muted admin-media-picker-loading" role="status">Loading gallery…</p>
        ) : filtered.length ? (
          <div className="admin-media-picker-grid">
            {filtered.map((item) => {
              const id = recordId(item)
              const url = item.url || item.image || item.path
              const isSelected = multiple
                ? selected.some((entry) => entry.url === url)
                : recordId(selected) === id
              return (
                <button
                  type="button"
                  key={id}
                  className={`admin-media-picker-item${isSelected ? ' is-selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => {
                    if (!multiple) {
                      setSelected({ ...item, url })
                      return
                    }
                    setSelected((current) => {
                      const entries = Array.isArray(current) ? current : []
                      return entries.some((entry) => entry.url === url)
                        ? entries.filter((entry) => entry.url !== url)
                        : [...entries, { ...item, url }]
                    })
                  }}
                >
                  <div className="admin-media-picker-image">
                    <div className="admin-media-image-placeholder" aria-hidden="true"><ImageIcon size={22} /><span>Image unavailable</span></div>
                    <img src={resolveMediaUrl(url)} alt={item.altText || item.description || item.filename || 'Gallery image'} onError={(event) => event.currentTarget.remove()} />
                  </div>
                  {item.createdAt && <small>{new Date(item.createdAt).toLocaleDateString()}</small>}
                  {isSelected && <span className="admin-media-picker-check" aria-hidden="true"><Check size={16} /></span>}
                </button>
              )
            })}
          </div>
        ) : (
          <p className="admin-empty-state admin-media-picker-empty">No uploaded images found.</p>
        )}

        <footer className="admin-media-picker-actions">
          <button type="button" className="admin-secondary-button" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="admin-primary-button"
            disabled={multiple ? !selected.length : !selected}
            onClick={() => {
              if (multiple) {
                onSelect(selected.map((item) => ({
                  url: item.url || item.image || item.path,
                  filename: item.filename,
                })))
              } else if (selected) {
                onSelect({
                  url: selected.url || selected.image || selected.path,
                  filename: selected.filename,
                })
              }
            }}
          >
            <Check size={16} />
            Confirm Selection
          </button>
        </footer>
      </section>
    </div>,
    document.body,
  )
}

export default function AdminMediaPicker({
  value,
  onChange,
  label = 'Select Image',
  onError,
  required = false,
  disabled = false,
  uploadEndpoint = '/admin/media/upload',
}) {
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [filename, setFilename] = useState('')
  const [previewFailed, setPreviewFailed] = useState(false)

  useEffect(() => {
    setFilename(value ? String(value).split('/').pop() || '' : '')
    setPreviewFailed(false)
  }, [value])

  const uploadImage = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!isAcceptedImageFile(file)) {
      onError?.('Only JPG, JPEG, PNG, WebP, GIF, and AVIF images are accepted.')
      return
    }
    if (file.size > 5242880) {
      onError?.('Image exceeds the 5 MB upload limit.')
      return
    }
    const formData = new FormData()
    formData.append('file', file)
    formData.append('title', file.name)
    formData.append('description', label)
    formData.append('altText', label)
    setUploading(true)
    onError?.('')
    try {
      const media = await apiRequest(uploadEndpoint, { method: 'POST', body: formData })
      setFilename(media.filename || file.name)
      onChange(media.url)
    } catch (requestError) {
      onError?.(requestError.message || 'Unable to upload image.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="admin-service-image">
      <p className="admin-service-image-label">{label}{required ? ' *' : ''}</p>
      <div className="admin-service-image-actions">
        <input
          ref={inputRef}
          className="admin-service-file-input"
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.gif,.avif,.jfif,image/*"
          onChange={uploadImage}
          disabled={disabled}
        />
        <button type="button" className="admin-secondary-button" disabled={disabled || uploading} onClick={() => inputRef.current?.click()}>
          <Upload size={16} />
          {uploading ? 'Uploading…' : 'Upload from Device'}
        </button>
        <button type="button" className="admin-secondary-button" disabled={disabled} onClick={() => setGalleryOpen(true)}>
          <Images size={16} />
          Choose from Gallery
        </button>
      </div>

      {value && (
        <div className="admin-service-image-preview">
          {previewFailed ? (
            <div className="admin-media-preview-placeholder" role="img" aria-label="Image preview unavailable">
              <ImageIcon size={22} />
            </div>
          ) : (
            <img src={resolveMediaUrl(value)} alt={filename ? `Selected image: ${filename}` : 'Selected image'} onError={() => setPreviewFailed(true)} />
          )}
          <div className="admin-service-image-preview-details">
            <span>{filename || 'Selected image'}</span>
            <div>
              <button type="button" disabled={disabled || uploading} onClick={() => inputRef.current?.click()}>Change Image</button>
              <button type="button" disabled={disabled} onClick={() => { setFilename(''); onChange('') }}>Remove Selection</button>
            </div>
          </div>
        </div>
      )}

      <label className="admin-field admin-service-image-url">
        <span>Paste Image URL</span>
        <input
          type="text"
          value={value || ''}
          disabled={disabled}
          onChange={(event) => {
            setFilename('')
            onChange(event.target.value)
          }}
          placeholder="Use an existing image URL"
        />
      </label>

      {galleryOpen && (
        <GalleryImagePicker
          uploadEndpoint={uploadEndpoint}
          onClose={() => setGalleryOpen(false)}
          onSelect={(media) => {
            const url = media.url || media.image || media.path || ''
            setFilename(media.filename || String(url).split('/').pop())
            onChange(url)
            setGalleryOpen(false)
          }}
        />
      )}
    </div>
  )
}

export function AdminMediaMultiPicker({
  value,
  onChange,
  label = 'Select Images',
  onError,
  disabled = false,
}) {
  const [galleryOpen, setGalleryOpen] = useState(false)
  const values = String(value || '').split(',').map((item) => item.trim()).filter(Boolean)

  const remove = (index) => onChange(values.filter((_, itemIndex) => itemIndex !== index).join(', '))
  const move = (index, direction) => {
    const next = [...values]
    const target = index + direction
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next.join(', '))
  }

  return (
    <div className="admin-service-image">
      <p className="admin-service-image-label">{label}</p>
      <div className="admin-service-image-actions">
        <button type="button" className="admin-secondary-button" disabled={disabled} onClick={() => setGalleryOpen(true)}>
          <Images size={16} />
          Choose from Gallery
        </button>
      </div>
      {values.length > 0 && (
        <div className="admin-media-multi-list">
          {values.map((url, index) => (
            <div className="admin-media-multi-item" key={`${url}-${index}`}>
              <div className="admin-media-multi-preview">
                <div className="admin-media-image-placeholder" aria-hidden="true"><ImageIcon size={22} /><span>Image unavailable</span></div>
                <img src={resolveMediaUrl(url)} alt={`Selected image ${index + 1}`} onError={(event) => event.currentTarget.remove()} />
              </div>
              <div className="admin-media-multi-actions">
                <button type="button" disabled={disabled || index === 0} onClick={() => move(index, -1)}>Move up</button>
                <button type="button" disabled={disabled || index === values.length - 1} onClick={() => move(index, 1)}>Move down</button>
                <button type="button" disabled={disabled} onClick={() => remove(index)}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {galleryOpen && (
        <GalleryImagePicker
          title="Choose Event Gallery Images"
          multiple
          selectedValues={values}
          onClose={() => setGalleryOpen(false)}
          onSelect={(media) => {
            onChange(media.map((item) => item.url).filter(Boolean).join(', '))
            setGalleryOpen(false)
          }}
        />
      )}
    </div>
  )
}
