import { useEffect, useState } from 'react'
import { Image as ImageIcon } from 'lucide-react'
import { resolveMediaUrl } from '../services/mediaUrl.js'

export default function AdminContentCard({
  image,
  fallbackImage,
  title,
  secondary,
  status,
  children,
}) {
  const primaryImage = resolveMediaUrl(image)
  const defaultImage = resolveMediaUrl(fallbackImage)
  const [currentSrc, setCurrentSrc] = useState('')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setCurrentSrc(primaryImage || defaultImage || '')
    setFailed(false)
  }, [primaryImage, defaultImage])

  const handleError = () => {
    // If primary upload image failed on frontend origin, try direct backend port 4000
    if (currentSrc && currentSrc === primaryImage && !currentSrc.includes(':4000') && currentSrc.includes('/uploads/')) {
      const directBackendUrl = currentSrc.replace(/https?:\/\/[^/]+/, 'http://localhost:4000')
      if (directBackendUrl !== currentSrc) {
        setCurrentSrc(directBackendUrl)
        return
      }
    }
    // Fallback to default/stock image if not already trying it
    if (defaultImage && currentSrc !== defaultImage) {
      setCurrentSrc(defaultImage)
      return
    }
    setFailed(true)
  }

  const imageSource = !failed && currentSrc ? currentSrc : ''

  return (
    <li className="admin-content-card">
      <div className="admin-content-card-image">
        <div className="admin-content-card-placeholder" aria-hidden="true">
          <ImageIcon size={25} strokeWidth={1.5} />
          <span>Image unavailable</span>
        </div>
        {imageSource && (
          <img
            src={imageSource}
            alt=""
            loading="lazy"
            onError={handleError}
          />
        )}
      </div>
      <div className="admin-content-card-body">
        <div className="admin-content-card-heading">
          <h4 title={title}>{title}</h4>
          {status && (
            <span className={`admin-status admin-status--${String(status).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>
              {status}
            </span>
          )}
        </div>
        {secondary && <p className="admin-content-card-secondary" title={secondary}>{secondary}</p>}
        {children && <div className="admin-content-card-actions admin-record-actions">{children}</div>}
      </div>
    </li>
  )
}
