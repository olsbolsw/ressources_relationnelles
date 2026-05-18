export type UserRole = 'citizen' | 'moderator' | 'admin' | 'super_admin'

export interface User {
  id: number
  email: string
  full_name: string
  role: UserRole
  is_active: boolean
  is_verified: boolean
  created_at: string
}

export interface Category {
  id: number
  name: string
  slug: string
  description: string
}

export interface Resource {
  id: number
  title: string
  slug: string
  summary: string
  body: string
  relation_types: string
  resource_type: string
  visibility: 'private' | 'shared' | 'public'
  status: 'draft' | 'pending' | 'published' | 'suspended'
  category_id: number | null
  author_id: number | null
  created_at: string
  updated_at?: string | null
}

export interface Comment {
  id: number
  resource_id: number
  author_id: number
  parent_id: number | null
  body: string
  is_hidden: boolean
  created_at: string
  author_name: string
}

export interface ProgressState {
  resource_id: number
  is_favourite: boolean
  exploited: boolean | null
  bookmarked: boolean
}

export interface ProgressRow {
  resource_id: number
  title: string
  slug: string
  resource_type: string
  is_favourite: boolean
  exploited: boolean | null
  bookmarked: boolean
}

export interface Participation {
  resource_id: number
  title: string
  slug: string
  resource_type: string
  author_name: string
  invited_at: string
}

export interface ProgressDashboard {
  favourites: ProgressRow[]
  exploited: ProgressRow[]
  not_exploited: ProgressRow[]
  bookmarked: ProgressRow[]
  participations: Participation[]
}

export interface ShareResult {
  share_url: string
  slug: string
  visibility: string
  message: string
}

export interface Participant {
  id: number
  user_id: number
  full_name: string
  email: string
  invited_by_id: number | null
  created_at: string
  is_owner: boolean
}

export interface ResourceMessage {
  id: number
  resource_id: number
  author_id: number
  author_name: string
  body: string
  created_at: string
}

export interface StatsSummary {
  total_resources: number
  published_public: number
  total_users: number
  views: number
  searches: number
  shares: number
  creations: number
}

export const COLLAB_TYPES = new Set(['activite', 'jeu', 'activity'])

export function isCollaborativeType(type: string) {
  return COLLAB_TYPES.has(type.toLowerCase())
}

export function canCitizenDelete(status: Resource['status']) {
  return status === 'draft' || status === 'pending'
}
