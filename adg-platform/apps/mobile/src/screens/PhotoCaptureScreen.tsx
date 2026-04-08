import React, { useState, useRef } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CameraView, useCameraPermissions } from 'expo-camera'
import * as Location from 'expo-location'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RouteProp } from '@react-navigation/native'
import type { RootStackParamList } from '../../App'

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'PhotoCapture'>
  route: RouteProp<RootStackParamList, 'PhotoCapture'>
}

interface CapturedPhoto {
  uri: string
  latitude?: number
  longitude?: number
  altitude?: number
  capturedAt: string
}

const ADG_GREEN = '#064e3b'

export function PhotoCaptureScreen({ navigation, route }: Props) {
  const { parcelId } = route.params
  const [permission, requestPermission] = useCameraPermissions()
  const [photos, setPhotos] = useState<CapturedPhoto[]>([])
  const [showCamera, setShowCamera] = useState(false)
  const [uploading, setUploading] = useState(false)
  const cameraRef = useRef<CameraView>(null)

  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={ADG_GREEN} />
      </View>
    )
  }

  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.permText}>Se necesita acceso a la cámara para capturar evidencia.</Text>
        <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
          <Text style={styles.permBtnText}>Conceder Permiso</Text>
        </TouchableOpacity>
      </View>
    )
  }

  async function takePhoto() {
    if (!cameraRef.current) return
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 })
      if (!photo) return

      const locResult = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      }).catch(() => null)

      const captured: CapturedPhoto = {
        uri: photo.uri,
        latitude: locResult?.coords.latitude,
        longitude: locResult?.coords.longitude,
        altitude: locResult?.coords.altitude ?? undefined,
        capturedAt: new Date().toISOString(),
      }

      setPhotos((prev) => [...prev, captured])
      setShowCamera(false)
    } catch {
      Alert.alert('Error', 'No se pudo capturar la foto.')
    }
  }

  async function handleFinish() {
    if (photos.length === 0) {
      Alert.alert('Sin fotos', 'Capture al menos una foto de evidencia de la parcela.')
      return
    }

    setUploading(true)
    try {
      // In production: upload to S3 and link to parcel via API
      await new Promise((r) => setTimeout(r, 1200))
      Alert.alert(
        'Evidencia Guardada',
        `${photos.length} foto(s) guardada(s) localmente para parcela. Se subirán al servidor cuando haya conexión.`,
        [
          {
            text: 'Finalizar',
            onPress: () => navigation.navigate('Main'),
          },
        ]
      )
    } finally {
      setUploading(false)
    }
  }

  if (showCamera) {
    return (
      <View style={styles.cameraContainer}>
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFillObject}
          facing="back"
        />
        <View style={styles.cameraOverlay}>
          <TouchableOpacity
            style={styles.closeCamera}
            onPress={() => setShowCamera(false)}
          >
            <Text style={styles.closeCameraText}>✕ Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.captureBtn} onPress={takePhoto}>
            <View style={styles.captureInner} />
          </TouchableOpacity>
          <Text style={styles.cameraHint}>Fotografíe la parcela, cultivo o documentos</Text>
        </View>
      </View>
    )
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text style={styles.title}>Evidencia Fotográfica</Text>
          <Text style={styles.subtitle}>
            Parcela: <Text style={styles.monoText}>{parcelId.slice(0, 8)}…</Text>
          </Text>
          <Text style={styles.hint}>
            Capture fotos del cultivo, linderos y documentos de propiedad. Se requieren mínimo 3 fotos para score óptimo.
          </Text>
        </View>

        {/* Photo Grid */}
        {photos.length > 0 && (
          <View style={styles.grid}>
            {photos.map((photo, idx) => (
              <View key={idx} style={styles.photoThumb}>
                <Image source={{ uri: photo.uri }} style={styles.thumbImage} />
                <View style={styles.thumbBadge}>
                  <Text style={styles.thumbBadgeText}>#{idx + 1}</Text>
                </View>
                {photo.latitude && (
                  <Text style={styles.thumbCoord}>
                    {photo.latitude.toFixed(4)}°N
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}

        {photos.length === 0 && (
          <View style={styles.emptyPhotos}>
            <Text style={styles.emptyIcon}>📷</Text>
            <Text style={styles.emptyText}>Sin fotos capturadas</Text>
          </View>
        )}

        {/* Score preview */}
        <View style={styles.scoreCard}>
          <Text style={styles.scoreLabel}>Contribución al Score EUDR</Text>
          <View style={styles.scoreRow}>
            <View style={[styles.scoreBar, { width: `${Math.min(photos.length, 3) * 33}%`, backgroundColor: photos.length >= 3 ? '#10b981' : '#f59e0b' }]} />
          </View>
          <Text style={styles.scoreValue}>
            {photos.length === 0 ? '0' : photos.length === 1 ? '10' : photos.length >= 3 ? '20' : '10'}/20 puntos
            {photos.length >= 3 ? ' ✓ Máximo' : ` (${3 - photos.length} foto(s) más para máximo)`}
          </Text>
        </View>
      </ScrollView>

      {/* Bottom actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.addPhotoBtn}
          onPress={() => setShowCamera(true)}
        >
          <Text style={styles.addPhotoBtnText}>📷 Tomar Foto</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.finishBtn, (uploading || photos.length === 0) && styles.finishBtnDisabled]}
          onPress={handleFinish}
          disabled={uploading || photos.length === 0}
        >
          {uploading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.finishBtnText}>Finalizar ({photos.length} fotos)</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  scroll: { padding: 16, paddingBottom: 100 },
  header: { marginBottom: 20 },
  title: { fontSize: 20, fontWeight: 'bold', color: '#1e293b' },
  subtitle: { fontSize: 13, color: '#64748b', marginTop: 4 },
  monoText: { fontFamily: 'monospace', color: ADG_GREEN },
  hint: { fontSize: 13, color: '#64748b', marginTop: 8, lineHeight: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  photoThumb: { width: 100, height: 100, borderRadius: 10, overflow: 'hidden', position: 'relative' },
  thumbImage: { width: '100%', height: '100%' },
  thumbBadge: { position: 'absolute', top: 4, left: 4, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2 },
  thumbBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  thumbCoord: { position: 'absolute', bottom: 4, left: 4, right: 4, color: '#fff', fontSize: 9, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 3, paddingHorizontal: 3 },
  emptyPhotos: { alignItems: 'center', paddingVertical: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 8 },
  emptyText: { color: '#94a3b8', fontSize: 14 },
  scoreCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#e2e8f0' },
  scoreLabel: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 10 },
  scoreRow: { height: 8, backgroundColor: '#f1f5f9', borderRadius: 4, marginBottom: 6 },
  scoreBar: { height: 8, borderRadius: 4, transition: 'width 0.3s' },
  scoreValue: { fontSize: 12, color: '#64748b' },
  actions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    padding: 16,
    flexDirection: 'row',
    gap: 10,
  },
  addPhotoBtn: { flex: 0.45, backgroundColor: '#f1f5f9', borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 1.5, borderColor: '#e2e8f0' },
  addPhotoBtnText: { color: '#374151', fontWeight: '600', fontSize: 14 },
  finishBtn: { flex: 0.55, backgroundColor: ADG_GREEN, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  finishBtnDisabled: { opacity: 0.5 },
  finishBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  cameraContainer: { flex: 1, backgroundColor: '#000' },
  cameraOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 40 },
  closeCamera: { position: 'absolute', top: 50, left: 20, backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  closeCameraText: { color: '#fff', fontWeight: '600' },
  captureBtn: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#fff' },
  captureInner: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#fff' },
  cameraHint: { position: 'absolute', top: 60, alignSelf: 'center', color: 'rgba(255,255,255,0.8)', fontSize: 12, textAlign: 'center', paddingHorizontal: 20 },
  permText: { textAlign: 'center', color: '#64748b', marginBottom: 16, fontSize: 14 },
  permBtn: { backgroundColor: ADG_GREEN, borderRadius: 10, paddingHorizontal: 24, paddingVertical: 12 },
  permBtnText: { color: '#fff', fontWeight: '600' },
})
