import { PrismaClient, Role, LandTenureStatus, GeometryType, Commodity, RiskLevel } from '@prisma/client'
import bcryptjs from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding ADG database...')

  // ── Users ──────────────────────────────────────────────────────
  const adminHash = await bcryptjs.hash('ADG_Admin_2026!', 12)
  const agentHash = await bcryptjs.hash('Agent_2026!', 12)
  const bankHash  = await bcryptjs.hash('Bank_2026!', 12)

  const admin = await prisma.user.upsert({
    where: { email: 'admin@agrodignity.com' },
    update: {},
    create: {
      email: 'admin@agrodignity.com',
      passwordHash: adminHash,
      name: 'Administrador ADG',
      role: Role.ADMIN,
      active: true,
    },
  })

  const agent = await prisma.user.upsert({
    where: { email: 'agent1@agrodignity.com' },
    update: {},
    create: {
      email: 'agent1@agrodignity.com',
      passwordHash: agentHash,
      name: 'Carlos Mejía Flores',
      role: Role.FIELD_AGENT,
      active: true,
    },
  })

  await prisma.user.upsert({
    where: { email: 'banhprovi@viewer.com' },
    update: {},
    create: {
      email: 'banhprovi@viewer.com',
      passwordHash: bankHash,
      name: 'BANHPROVI Viewer',
      role: Role.BANK_VIEWER,
      active: true,
    },
  })

  console.log('Users created.')

  // ── Producers ──────────────────────────────────────────────────
  const producer1 = await prisma.producer.upsert({
    where: { nationalId: '0801-1975-00123' },
    update: {},
    create: {
      fullName: 'José María López Reyes',
      ihcafeId: 'IHCAFE-COP-001234',
      nationalId: '0801-1975-00123',
      phone: '+504 9812-3456',
      department: 'Copán',
      municipality: 'Santa Rosa de Copán',
      community: 'El Paraíso',
      landTenureStatus: LandTenureStatus.FORMAL_TITLE,
      landTitleNumber: 'COPAN-2018-00456',
      childLaborFree: true,
      childLaborChecked: new Date('2025-11-10'),
      formalContract: true,
      wageCompliant: true,
      fpicRequired: false,
      active: true,
      createdById: agent.id,
    },
  })

  const producer2 = await prisma.producer.upsert({
    where: { nationalId: '0513-1982-00789' },
    update: {},
    create: {
      fullName: 'María Elena Castellanos Vega',
      ihcafeId: 'IHCAFE-COP-005678',
      nationalId: '0513-1982-00789',
      phone: '+504 9923-7654',
      department: 'Copán',
      municipality: 'Cucuyagua',
      community: 'La Esperanza',
      landTenureStatus: LandTenureStatus.COOPERATIVE,
      childLaborFree: true,
      childLaborChecked: new Date('2025-10-15'),
      formalContract: true,
      wageCompliant: true,
      fpicRequired: true,
      fpicCompleted: true,
      active: true,
      createdById: agent.id,
    },
  })

  const producer3 = await prisma.producer.upsert({
    where: { nationalId: '0601-1969-00334' },
    update: {},
    create: {
      fullName: 'Roberto Antonio Mejía Cruz',
      ihcafeId: 'IHCAFE-COP-009901',
      nationalId: '0601-1969-00334',
      phone: '+504 9745-2233',
      department: 'Copán',
      municipality: 'San Agustín',
      community: 'Monte Verde',
      landTenureStatus: LandTenureStatus.INFORMAL_POSSESSION,
      childLaborFree: true,
      formalContract: false,
      wageCompliant: false,
      fpicRequired: false,
      active: true,
      createdById: agent.id,
    },
  })

  console.log('Producers created.')

  // ── Parcels ────────────────────────────────────────────────────
  // Parcel 1 — Polygon ~2.5 ha cacao, near Santa Rosa de Copán
  const parcel1 = await prisma.parcel.create({
    data: {
      producerId: producer1.id,
      geometryType: GeometryType.Polygon,
      geometryGeoJson: {
        type: 'Polygon',
        coordinates: [[
          [-89.0521, 14.7832],
          [-89.0498, 14.7832],
          [-89.0498, 14.7810],
          [-89.0521, 14.7810],
          [-89.0521, 14.7832],
        ]],
      },
      areaHa: 2.47,
      department: 'Copán',
      municipality: 'Santa Rosa de Copán',
      withinHonduras: true,
      deforestationChecked: true,
      deforestationRisk: RiskLevel.NONE,
      gfwCheckDate: new Date('2026-03-01'),
      gfwForestLossHa: 0,
      ndviValue: 0.72,
      ndviImageDate: new Date('2026-02-15'),
      ndviCropConsistent: true,
      intersectsProtectedArea: false,
      hasFraudFlags: false,
      scoreGfw: 30,
      scoreLegal: 25,
      scorePhoto: 20,
      scoreNdvi: 15,
      scoreNoFraud: 10,
      scoreTotalEudr: 100,
      biomassEstTCo2: 48.3,
      agroforestrySystem: true,
      shadeCoverPct: 45,
      carbonCheckDate: new Date('2026-03-05'),
      active: true,
    },
  })

  // Parcel 2 — Point geometry, near Cucuyagua
  const parcel2 = await prisma.parcel.create({
    data: {
      producerId: producer2.id,
      geometryType: GeometryType.Point,
      geometryGeoJson: {
        type: 'Point',
        coordinates: [-89.1145, 14.8234],
      },
      areaHa: 1.8,
      department: 'Copán',
      municipality: 'Cucuyagua',
      withinHonduras: true,
      deforestationChecked: true,
      deforestationRisk: RiskLevel.LOW,
      gfwCheckDate: new Date('2026-03-02'),
      gfwForestLossHa: 0.12,
      ndviValue: 0.64,
      ndviImageDate: new Date('2026-02-20'),
      ndviCropConsistent: true,
      intersectsProtectedArea: false,
      hasFraudFlags: false,
      scoreGfw: 20,
      scoreLegal: 15,
      scorePhoto: 20,
      scoreNdvi: 15,
      scoreNoFraud: 10,
      scoreTotalEudr: 80,
      biomassEstTCo2: 32.1,
      agroforestrySystem: true,
      shadeCoverPct: 38,
      carbonCheckDate: new Date('2026-03-06'),
      active: true,
    },
  })

  // Parcel 3 — Polygon ~5.2 ha café, near San Agustín
  const parcel3 = await prisma.parcel.create({
    data: {
      producerId: producer3.id,
      geometryType: GeometryType.Polygon,
      geometryGeoJson: {
        type: 'Polygon',
        coordinates: [[
          [-89.0890, 14.8550],
          [-89.0845, 14.8550],
          [-89.0845, 14.8503],
          [-89.0890, 14.8503],
          [-89.0890, 14.8550],
        ]],
      },
      areaHa: 5.18,
      department: 'Copán',
      municipality: 'San Agustín',
      withinHonduras: true,
      deforestationChecked: false,
      hasFraudFlags: false,
      scoreGfw: 0,
      scoreLegal: 0,
      scorePhoto: 10,
      scoreNdvi: 0,
      scoreNoFraud: 10,
      scoreTotalEudr: 20,
      agroforestrySystem: false,
      active: true,
    },
  })

  console.log('Parcels created.')

  // ── DDS ────────────────────────────────────────────────────────
  await prisma.dDS.create({
    data: {
      ddsNumber: 'ADG-HN-2026-000001',
      producerId: producer1.id,
      parcelId: parcel1.id,
      commodity: Commodity.CAFE,
      hsCode: '0901.10',
      countryOfProduction: 'HN',
      countryRiskClass: 'STANDARD',
      eudrScoreAtGeneration: 100,
      riskLevelAtGeneration: RiskLevel.NONE,
      status: 'APPROVED',
      generatedAt: new Date('2026-03-10'),
      approvedAt: new Date('2026-03-12'),
      approvedBy: admin.id,
      expiresAt: new Date('2027-03-10'),
    },
  })

  await prisma.dDS.create({
    data: {
      ddsNumber: 'ADG-HN-2026-000002',
      producerId: producer2.id,
      parcelId: parcel2.id,
      commodity: Commodity.CAFE,
      hsCode: '0901.10',
      countryOfProduction: 'HN',
      countryRiskClass: 'STANDARD',
      eudrScoreAtGeneration: 80,
      riskLevelAtGeneration: RiskLevel.LOW,
      status: 'PENDING_REVIEW',
      generatedAt: new Date('2026-03-15'),
      expiresAt: new Date('2027-03-15'),
    },
  })

  await prisma.dDS.create({
    data: {
      ddsNumber: 'ADG-HN-2026-000003',
      producerId: producer3.id,
      parcelId: parcel3.id,
      commodity: Commodity.CACAO,
      hsCode: '1801.00',
      countryOfProduction: 'HN',
      countryRiskClass: 'STANDARD',
      eudrScoreAtGeneration: 20,
      riskLevelAtGeneration: RiskLevel.HIGH,
      status: 'DRAFT',
    },
  })

  console.log('DDS records created.')
  console.log('Seed complete!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
