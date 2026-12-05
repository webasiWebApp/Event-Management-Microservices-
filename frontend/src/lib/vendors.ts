// Shapes returned by the vendor service (services/vendor-service/src/vendors/entities).
export type VendorStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'INFO_REQUESTED'
export type AvailabilityStatus = 'AVAILABLE' | 'BLOCKED'

export interface Package { id: string; vendorId: string; name: string; description: string; price: number }
export interface Availability { id: string; vendorId: string; date: string; status: AvailabilityStatus }
export interface Vendor {
  id: string
  ownerUserId: string
  businessName: string
  category: string
  district: string
  contactNumbers: string[]
  pastWorkExamples: string[]
  status: VendorStatus
  reviewNote: string | null
  packages: Package[]
  availability?: Availability[]
}

// The service stores free text and filters by exact match, so the UI offers fixed lists to keep values consistent.
export const CATEGORIES = ['PHOTOGRAPHY', 'CATERING', 'DECORATION', 'VENUE', 'MUSIC', 'MAKEUP', 'CAKES', 'TRANSPORT', 'OTHER']
export const DISTRICTS = [
  'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota', 'Jaffna',
  'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale', 'Matara', 'Monaragala',
  'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya',
]

export const lkr = (n: number) => `LKR ${n.toLocaleString('en-LK', { maximumFractionDigits: 2 })}`

export const fromPrice = (v: Vendor) => (v.packages.length ? Math.min(...v.packages.map((p) => p.price)) : null)

export const label = (s: string) => s.replace(/_/g, ' ')

/** Vendor-entered links: only http(s), so a saved `javascript:` URL can never run when clicked. */
export const isWebUrl = (url: string) => /^https?:\/\//i.test(url.trim())
