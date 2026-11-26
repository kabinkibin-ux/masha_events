import { useEffect, useState } from 'react'
import { apiRequest } from './api.js'

function asList(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.items)) return data.items
  if (Array.isArray(data?.results)) return data.results
  return []
}

let publishedContentRequest
let publicSettingsRequest

export const EMPTY_PUBLIC_LIST = Object.freeze([])

export function usePublicList(endpoint, fallbackItems) {
  const [state, setState] = useState({
    items: fallbackItems,
    loading: true,
    available: false,
    error: null,
  })

  useEffect(() => {
    let active = true
    apiRequest(endpoint)
      .then((data) => {
        const items = asList(data)
        if (active) setState({
          items,
          loading: false,
          available: true,
          error: null,
        })
      })
      .catch((error) => {
        console.error(`Unable to load public data from ${endpoint}; using existing site content.`, error)
        if (active) setState({ items: fallbackItems, loading: false, available: false, error })
      })
    return () => { active = false }
  }, [endpoint, fallbackItems])

  return state
}

export function usePublicContent(defaults) {
  const [content, setContent] = useState(defaults)

  useEffect(() => {
    let active = true
    if (!publishedContentRequest) {
      publishedContentRequest = apiRequest('/public/content')
        .then((data) => {
          const records = asList(data)
          const updates = {}
          records.forEach((record) => {
            if (!record?.key) return
            if (typeof record.value === 'string') updates[record.key] = record.value
            if (typeof record.image === 'string' && record.image) updates[`${record.key}.image`] = record.image
            if (typeof record.altText === 'string' && record.altText) updates[`${record.key}.imageAlt`] = record.altText
          })
          return updates
        })
        .catch((error) => {
          console.error('Unable to load published website content; using existing site content.', error)
          return {}
        })
        .finally(() => { publishedContentRequest = undefined })
    }
    publishedContentRequest.then((updates) => {
      if (active) setContent({ ...defaults, ...updates })
    })
    return () => { active = false }
  }, [defaults])

  return content
}

export function usePublicSettings(defaults) {
  const [settings, setSettings] = useState(defaults)

  useEffect(() => {
    let active = true
    if (!publicSettingsRequest) {
      publicSettingsRequest = apiRequest('/public/settings')
        .then((data) => data?.business || data || {})
        .catch((error) => {
          console.error('Unable to load public business settings; using existing site defaults.', error)
          return {}
        })
        .finally(() => { publicSettingsRequest = undefined })
    }
    publicSettingsRequest.then((updates) => {
      if (active) setSettings({ ...defaults, ...updates })
    })
    return () => { active = false }
  }, [defaults])

  return settings
}
