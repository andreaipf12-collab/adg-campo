import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as Location from 'expo-location'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RouteProp } from '@react-navigation/native'
import type { RootStackParamList } from '../../App'

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'ParcelMap'>
  route: RouteProp<RootStackParamList, 'ParcelMap'>
}

interface Coordinate {
  latitude: number
  longitude: number
}

const ADG_GREEN = '#064e3b'

export function ParcelMapScreen({ navigation, route }: Props) {
  const { producerId } = route.params
  const [currentLocation, setCurrentLocation] = useState<Coordinate | null>(null)
  const [polygonPoints, setPolygonPoints] = useState<Coordinate[]>([])
  const [mode, setMode] = useState<'point' | 'polygon'>('polygon')
  const [isLocating, setIsLocating] = useState(false)
  const [areaHa, setAreaHa] = useState<number | null>(null)

  useEffect(() => {
    requestLocationPermission()
  }, [])

  async function requestLocationPermission() {
    const { status } = await Location.requestForegroundPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('Permiso requerido', 'Se necesita acceso a la ubicación para registrar parcelas.')
    }
  }

  async function getCurrentLocation() {
    setIsLocating(true)
    try {
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      })
      const coord: Coordinate = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      }
      setCurrentLocation(coord)
      return coord
    } catch {
      Alert.alert('Error', 'No se pudo obtener la ubicación GPS.')
      return null
    } finally {
      setIsLocating(false)
    }
  }

  async function handleAddPoint() {
    const coord = await getCurrentLocation()
    if (!coord) return

    if (mode === 'point') {
      setPolygonPoints([coord])
      Alert.alert('Punto Capturado', `Lat: ${coord.latitude.toFixed(6)}\nLon: ${coord.longitude.toFixed(6)}`)
    } else {
      const newPoints = [...polygonPoints, coord]
      setPolygonPoints(newPoints)
      if (newPoints.length >= 3) {
        setAreaHa(estimateArea(newPoints))
      }
    }
  }

  function estimateArea(points: Coordinate[]): number {
    // Shoelace formula approximation in hectares
    let area = 0
    const n = points.length
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      area += points[i].longitude * points[j].latitude
      area -= points[j].longitude * points[i].latitude
    }
    const areaInDegrees = Math.abs(area) / 2
    // Approximate conversion: 1 degree² ≈ 12,308 km² at equator → simplified
    const areaInKm2 = areaInDegrees * 111.32 * 111.32 * Math.cos((14.8 * Math.PI) / 180)
    return areaInKm2 * 100 // km² to ha
  }

  function handleReset() {
    setPolygonPoints([])
    setAreaHa(null)
    setCurrentLocation(null)
  }

  function handleSave() {
    if (mode === 'polygon' && polygonPoints.length < 3) {
      Alert.alert('Polígono incompleto', 'Necesita al menos 3 puntos para definir una parcela.')
      return
    }
    if (mode === 'point' && polygonPoints.length === 0) {
      Alert.alert('Sin punto', 'Capture su ubicación GPS primero.')
      return
    }

    const geoJson = mode === 'polygon'
      ? {
          type: 'Polygon',
          coordinates: [[
            ...polygonPoints.map((p) => [p.longitude, p.latitude]),
            [polygonPoints[0].longitude, polygonPoints[0].latitude],
          ]],
        }
      : {
          type: 'Point',
          coordinates: [polygonPoints[0].longitude, polygonPoints[0].latitude],
        }

    Alert.alert(
      'Guardar Parcela',
      `Tipo: ${mode === 'polygon' ? 'Polígono' : 'Punto'}\nPuntos: ${polygonPoints.length}${areaHa ? `\nÁrea estimada: ${areaHa.toFixed(2)} ha` : ''}`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Guardar',
          onPress: () => {
            console.log('Saving parcel for producer', producerId, geoJson)
            navigation.navigate('PhotoCapture', { parcelId: 'new-parcel-' + Date.now() })
          },
        },
      ]
    )
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Map placeholder */}
      <View style={styles.mapPlaceholder}>
        <Text style={styles.mapPlaceholderText}>🗺️</Text>
        <Text style={styles.mapPlaceholderSubtext}>
          Mapa GPS — Copán, Honduras
        </Text>
        {currentLocation && (
          <Text style={styles.coordText}>
            {currentLocation.latitude.toFixed(6)}°N, {currentLocation.longitude.toFixed(6)}°W
          </Text>
        )}
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        {/* Mode selector */}
        <View style={styles.modeRow}>
          {(['polygon', 'point'] as const).map((m) => (
            <TouchableOpacity
              key={m}
              style={[styles.modeBtn, mode === m && styles.modeBtnActive]}
              onPress={() => { setMode(m); handleReset() }}
            >
              <Text style={[styles.modeBtnText, mode === m && styles.modeBtnTextActive]}>
                {m === 'polygon' ? 'Polígono' : 'Punto GPS'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Stats */}
        {polygonPoints.length > 0 && (
          <View style={styles.statsRow}>
            <Text style={styles.statItem}>Puntos: <Text style={styles.statValue}>{polygonPoints.length}</Text></Text>
            {areaHa && (
              <Text style={styles.statItem}>Área: <Text style={styles.statValue}>{areaHa.toFixed(2)} ha</Text></Text>
            )}
          </View>
        )}

        {/* Buttons */}
        <View style={styles.btnRow}>
          <TouchableOpacity
            style={[styles.gpsBtn, isLocating && styles.gpsBtnLoading]}
            onPress={handleAddPoint}
            disabled={isLocating}
          >
            {isLocating ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.gpsBtnText}>
                {mode === 'polygon' ? '+ Agregar Punto GPS' : '📍 Capturar Ubicación'}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.btnRow}>
          <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
            <Text style={styles.resetBtnText}>Reiniciar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.saveBtn, polygonPoints.length === 0 && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={polygonPoints.length === 0}
          >
            <Text style={styles.saveBtnText}>Guardar Parcela →</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  mapPlaceholder: {
    flex: 1,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    margin: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    borderStyle: 'dashed',
  },
  mapPlaceholderText: { fontSize: 48, marginBottom: 8 },
  mapPlaceholderSubtext: { fontSize: 14, color: '#64748b', fontWeight: '500' },
  coordText: { marginTop: 8, fontSize: 12, color: ADG_GREEN, fontFamily: 'monospace' },
  controls: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  modeBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, borderWidth: 1.5, borderColor: '#e2e8f0', alignItems: 'center' },
  modeBtnActive: { backgroundColor: ADG_GREEN, borderColor: ADG_GREEN },
  modeBtnText: { fontSize: 13, fontWeight: '600', color: '#64748b' },
  modeBtnTextActive: { color: '#fff' },
  statsRow: { flexDirection: 'row', gap: 16, marginBottom: 12, padding: 10, backgroundColor: '#f0fdf4', borderRadius: 8 },
  statItem: { fontSize: 13, color: '#475569' },
  statValue: { fontWeight: '700', color: ADG_GREEN },
  btnRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  gpsBtn: { flex: 1, backgroundColor: ADG_GREEN, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  gpsBtnLoading: { opacity: 0.7 },
  gpsBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  resetBtn: { flex: 0.4, backgroundColor: '#f1f5f9', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  resetBtnText: { color: '#64748b', fontWeight: '600', fontSize: 14 },
  saveBtn: { flex: 0.6, backgroundColor: '#0f766e', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  saveBtnDisabled: { opacity: 0.5 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
})
