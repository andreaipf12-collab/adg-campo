import React, { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RootStackParamList } from '../../App'

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'NewProducer'>
}

const ADG_GREEN = '#064e3b'

const LAND_TENURE_OPTIONS = [
  { value: 'FORMAL_TITLE', label: 'Título Formal' },
  { value: 'INFORMAL_POSSESSION', label: 'Posesión Informal' },
  { value: 'COOPERATIVE', label: 'Cooperativa' },
  { value: 'RENTED', label: 'Arrendado' },
  { value: 'UNKNOWN', label: 'Desconocido' },
]

export function NewProducerScreen({ navigation }: Props) {
  const [form, setForm] = useState({
    fullName: '',
    ihcafeId: '',
    nationalId: '',
    phone: '',
    department: 'Copán',
    municipality: '',
    community: '',
    landTenureStatus: 'UNKNOWN',
    fpicRequired: false,
    childLaborFree: false,
    formalContract: false,
    wageCompliant: false,
  })
  const [saving, setSaving] = useState(false)

  function update(field: string, value: string | boolean) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSave() {
    if (!form.fullName.trim()) {
      Alert.alert('Error', 'El nombre completo es requerido.')
      return
    }
    if (!form.municipality.trim()) {
      Alert.alert('Error', 'El municipio es requerido.')
      return
    }

    setSaving(true)
    try {
      // In production: call API or save to WatermelonDB for offline sync
      await new Promise((r) => setTimeout(r, 800))
      Alert.alert('Éxito', `Productor "${form.fullName}" guardado localmente. Se sincronizará al recuperar conexión.`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ])
    } catch {
      Alert.alert('Error', 'No se pudo guardar el productor.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Información Personal</Text>

          <Text style={styles.label}>Nombre Completo *</Text>
          <TextInput
            style={styles.input}
            value={form.fullName}
            onChangeText={(v) => update('fullName', v)}
            placeholder="Ej. José María López Reyes"
            placeholderTextColor="#94a3b8"
          />

          <Text style={styles.label}>ID IHCAFE</Text>
          <TextInput
            style={styles.input}
            value={form.ihcafeId}
            onChangeText={(v) => update('ihcafeId', v)}
            placeholder="IHCAFE-COP-XXXXXX"
            placeholderTextColor="#94a3b8"
            autoCapitalize="characters"
          />

          <Text style={styles.label}>DPI / Número de Identidad</Text>
          <TextInput
            style={styles.input}
            value={form.nationalId}
            onChangeText={(v) => update('nationalId', v)}
            placeholder="XXXX-XXXX-XXXXX"
            placeholderTextColor="#94a3b8"
            keyboardType="numeric"
          />

          <Text style={styles.label}>Teléfono</Text>
          <TextInput
            style={styles.input}
            value={form.phone}
            onChangeText={(v) => update('phone', v)}
            placeholder="+504 XXXX-XXXX"
            placeholderTextColor="#94a3b8"
            keyboardType="phone-pad"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ubicación</Text>

          <Text style={styles.label}>Departamento</Text>
          <TextInput
            style={styles.input}
            value={form.department}
            onChangeText={(v) => update('department', v)}
            placeholder="Copán"
            placeholderTextColor="#94a3b8"
          />

          <Text style={styles.label}>Municipio *</Text>
          <TextInput
            style={styles.input}
            value={form.municipality}
            onChangeText={(v) => update('municipality', v)}
            placeholder="Santa Rosa de Copán"
            placeholderTextColor="#94a3b8"
          />

          <Text style={styles.label}>Comunidad</Text>
          <TextInput
            style={styles.input}
            value={form.community}
            onChangeText={(v) => update('community', v)}
            placeholder="Nombre de la comunidad"
            placeholderTextColor="#94a3b8"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tenencia de Tierra</Text>
          {LAND_TENURE_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[styles.radioRow, form.landTenureStatus === opt.value && styles.radioRowSelected]}
              onPress={() => update('landTenureStatus', opt.value)}
            >
              <View style={[styles.radio, form.landTenureStatus === opt.value && styles.radioSelected]} />
              <Text style={styles.radioLabel}>{opt.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cumplimiento Social</Text>

          {[
            { key: 'childLaborFree', label: 'Libre de Trabajo Infantil' },
            { key: 'formalContract', label: 'Contrato de Trabajo Formal' },
            { key: 'wageCompliant', label: 'Salario Conforme a Ley' },
            { key: 'fpicRequired', label: 'Requiere Consentimiento FPIC' },
          ].map((item) => (
            <TouchableOpacity
              key={item.key}
              style={styles.checkRow}
              onPress={() => update(item.key, !form[item.key as keyof typeof form])}
            >
              <View style={[styles.checkbox, form[item.key as keyof typeof form] && styles.checkboxChecked]}>
                {form[item.key as keyof typeof form] && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={styles.checkLabel}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveBtnText}>Guardar Productor</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  scroll: { padding: 16, paddingBottom: 40 },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: ADG_GREEN, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  label: { fontSize: 13, fontWeight: '500', color: '#475569', marginBottom: 4, marginTop: 8 },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1e293b',
  },
  radioRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 4, borderRadius: 8 },
  radioRowSelected: { backgroundColor: '#f0fdf4' },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#cbd5e1', marginRight: 10 },
  radioSelected: { borderColor: ADG_GREEN, backgroundColor: ADG_GREEN },
  radioLabel: { fontSize: 14, color: '#374151' },
  checkRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  checkbox: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: '#cbd5e1', marginRight: 10, alignItems: 'center', justifyContent: 'center' },
  checkboxChecked: { backgroundColor: ADG_GREEN, borderColor: ADG_GREEN },
  checkmark: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  checkLabel: { fontSize: 14, color: '#374151' },
  saveBtn: {
    backgroundColor: ADG_GREEN,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: ADG_GREEN,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnDisabled: { opacity: 0.7 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
})
