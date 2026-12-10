import { findMatches } from './bulkMenuMatching.js'

self.onmessage = ({ data }) => {
  self.postMessage([...findMatches(data.dishes, data.images, data.categories)])
}
