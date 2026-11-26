export type BillCategory = 'electricity' | 'water' | 'education' | 'medical' | 'telecom' | 'rent' | 'other'

export type BillStatus = 'pending' | 'active' | 'rejected'

export type ReportType = 'paid' | 'partial' | 'false'

export interface BillDoc {
  /** Stylised rendering details used when no uploaded image exists (mock data). */
  customer: string
  period: string
  issued: string
}

export interface Bill {
  id: string
  ownerId: string
  category: BillCategory
  company: string
  reference: string
  amount: number
  dueDate?: string
  bio: string
  story: string
  city: string
  image?: string
  imageKind?: 'image' | 'pdf'
  doc?: BillDoc
  status: BillStatus
  createdAt: number
  updatedAt: number
  /** Set by an admin after reviewing a false-info report; restores normal priority. */
  restoredAt?: number
}

export interface Report {
  id: string
  billId: string
  type: ReportType
  note?: string
  createdAt: number
  resolved: boolean
  resolution?: 'restored' | 'upheld' | 'dismissed'
}

export interface Applicant {
  id: string
  name: string
  phone: string
  password: string
  createdAt: number
}

export interface Notification {
  id: string
  userId: string
  billId: string
  kind: 'partial' | 'approved' | 'rejected' | 'false'
  createdAt: number
  read: boolean
}
