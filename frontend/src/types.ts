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

export interface ProgressRow {
  resource_id: number
  title: string
  slug: string
  is_favourite: boolean
  exploited: boolean | null
  bookmarked: boolean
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
