// ── Enums ────────────────────────────────────────────────────────
export type Role = 'FIELD_AGENT' | 'REVIEWER' | 'ADMIN' | 'BANK_VIEWER' | 'IMPORTER_VIEWER'
export type RiskLevel = 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH'
export type DDSStatus = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'EXPIRED'
export type LandTenureStatus = 'FORMAL_TITLE' | 'INFORMAL_POSSESSION' | 'COOPERATIVE' | 'RENTED' | 'UNKNOWN'
export type GeometryType = 'Point' | 'Polygon'
export type Commodity = 'CACAO' | 'CAFE'
export type ObservationType = 'FIELD_VISIT' | 'DOCUMENT_CHECK' | 'INTERVIEW'
export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'GENERATE_DDS' | 'APPROVE_DDS' | 'GEO_CHECK'
export type EntityType = 'Producer' | 'Parcel' | 'DDS' | 'Photo' | 'User'

// ── Confidence Score ─────────────────────────────────────────────
export interface IConfidenceScore {
  scoreGfw: number       // 0 or 30 — GFW deforestation check
  scoreLegal: number     // 0 or 25 — land tenure legal status
  scorePhoto: number     // 0, 10 or 20 — photo evidence quality
  scoreNdvi: number      // 0 or 15 — NDVI crop consistency
  scoreNoFraud: number   // 0 or 10 — no fraud flags
  scoreTotalEudr: number // sum — max 100
}

// ── User ─────────────────────────────────────────────────────────
export interface IUser {
  id: string
  email: string
  name: string
  role: Role
  active: boolean
  createdAt: string
  updatedAt: string
}

// ── Producer ─────────────────────────────────────────────────────
export interface IProducer {
  id: string
  fullName: string
  ihcafeId?: string
  nationalId?: string
  phone?: string
  department: string
  municipality: string
  community?: string
  landTenureStatus: LandTenureStatus
  landTitleNumber?: string
  childLaborFree?: boolean
  childLaborChecked?: string
  formalContract?: boolean
  wageCompliant?: boolean
  fpicRequired: boolean
  fpicCompleted?: boolean
  active: boolean
  createdAt: string
  updatedAt: string
  createdById: string
  parcels?: IParcel[]
}

// ── Parcel ───────────────────────────────────────────────────────
export interface IParcel {
  id: string
  producerId: string
  geometryType: GeometryType
  geometryGeoJson: GeoJSON
  areaHa?: number
  department?: string
  municipality?: string
  withinHonduras?: boolean
  deforestationChecked: boolean
  deforestationRisk?: RiskLevel
  gfwCheckDate?: string
  gfwRawResponse?: unknown
  gfwForestLossHa?: number
  ndviValue?: number
  ndviImageDate?: string
  ndviImageId?: string
  ndviCropConsistent?: boolean
  intersectsProtectedArea?: boolean
  protectedAreaName?: string
  hasFraudFlags: boolean
  fraudFlagsJson?: unknown
  scoreGfw?: number
  scoreLegal?: number
  scorePhoto?: number
  scoreNdvi?: number
  scoreNoFraud?: number
  scoreTotalEudr?: number
  biomassEstTCo2?: number
  agroforestrySystem?: boolean
  shadeCoverPct?: number
  carbonCheckDate?: string
  active: boolean
  createdAt: string
  updatedAt: string
  photos?: IPhoto[]
}

// GeoJSON minimal types
export interface GeoJSONPoint {
  type: 'Point'
  coordinates: [number, number] // [lon, lat]
}

export interface GeoJSONPolygon {
  type: 'Polygon'
  coordinates: [number, number][][] // rings
}

export type GeoJSON = GeoJSONPoint | GeoJSONPolygon

// ── Photo ─────────────────────────────────────────────────────────
export interface IPhoto {
  id: string
  parcelId: string
  s3Key: string
  s3Bucket: string
  filename: string
  mimeType: string
  latCapture?: number
  lonCapture?: number
  altCapture?: number
  capturedAt: string
  capturedBy: string
  deviceId?: string
  createdAt: string
}

// ── DDS ──────────────────────────────────────────────────────────
export interface IDDS {
  id: string
  ddsNumber: string
  producerId: string
  parcelId: string
  commodity: Commodity
  hsCode: string
  countryOfProduction: string
  countryRiskClass: string
  eudrScoreAtGeneration?: number
  riskLevelAtGeneration?: RiskLevel
  status: DDSStatus
  generatedAt?: string
  approvedAt?: string
  approvedBy?: string
  rejectedAt?: string
  rejectedReason?: string
  expiresAt?: string
  pdfS3Key?: string
  jsonS3Key?: string
  tracesNtRef?: string
  tracesSubmittedAt?: string
  importerOutcome?: string
  importerOutcomeDate?: string
  importerOutcomeNote?: string
  createdAt: string
  updatedAt: string
  producer?: IProducer
  parcel?: IParcel
}

// ── AuditLog ─────────────────────────────────────────────────────
export interface IAuditLog {
  id: string
  userId?: string
  userEmail?: string
  userRole?: string
  action: AuditAction
  entityType: EntityType
  entityId: string
  previousData?: unknown
  newData?: unknown
  dataHash: string
  ipAddress?: string
  deviceId?: string
  userAgent?: string
  createdAt: string
  producerId?: string
  parcelId?: string
  ddsId?: string
}

// ── API Response types ────────────────────────────────────────────
export interface ApiResponse<T> {
  data: T
  success: boolean
  message?: string
  error?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  success: boolean
  pagination: {
    total: number
    page: number
    pageSize: number
    totalPages: number
  }
}

export interface AuthResponse {
  token: string
  refreshToken: string
  user: IUser
}
