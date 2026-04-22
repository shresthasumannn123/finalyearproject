// API Configuration
export const API_BASE_URL = 'http://localhost:8000'
export const API_ENDPOINT = `${API_BASE_URL}/api`
export const STORAGE_URL = `${API_BASE_URL}/storage`

// Helper function to build storage URLs
export const getStorageUrl = (path) => {
  if (!path) return null
  // Remove leading slash if present
  const cleanPath = path.startsWith('/') ? path.slice(1) : path
  return `${STORAGE_URL}/${cleanPath}`
}

// Helper function to get profile photo URL
export const getProfilePhotoUrl = (profilePhotoPath, fallback = null) => {
  return profilePhotoPath ? getStorageUrl(profilePhotoPath) : fallback
}
