import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RootStackParamList } from '../../App'

interface Producer {
  id: string
  fullName: string
  municipality: string
  department: string
  ihcafeId?: string
  landTenureStatus: string
  active: boolean
}

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Main'>
}

const ADG_GREEN = '#064e3b'

export function ProducerListScreen({ navigation }: Props) {
  const [producers, setProducers] = useState<Producer[]>([])
  const [search, setSearch] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  async function loadProducers(refresh = false) {
    if (refresh) setRefreshing(true)
    else setIsLoading(true)

    try {
      // In production, replace with actual API call using stored token
      const mockData: Producer[] = [
        {
          id: '1',
          fullName: 'José María López Reyes',
          municipality: 'Santa Rosa de Copán',
          department: 'Copán',
          ihcafeId: 'IHCAFE-COP-001234',
          landTenureStatus: 'FORMAL_TITLE',
          active: true,
        },
        {
          id: '2',
          fullName: 'María Elena Castellanos Vega',
          municipality: 'Cucuyagua',
          department: 'Copán',
          ihcafeId: 'IHCAFE-COP-005678',
          landTenureStatus: 'COOPERATIVE',
          active: true,
        },
        {
          id: '3',
          fullName: 'Roberto Antonio Mejía Cruz',
          municipality: 'San Agustín',
          department: 'Copán',
          ihcafeId: 'IHCAFE-COP-009901',
          landTenureStatus: 'INFORMAL_POSSESSION',
          active: true,
        },
      ]

      await new Promise((r) => setTimeout(r, 500))
      setProducers(mockData)
    } finally {
      setIsLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    loadProducers()
  }, [])

  const filtered = producers.filter(
    (p) =>
      p.fullName.toLowerCase().includes(search.toLowerCase()) ||
      (p.ihcafeId ?? '').toLowerCase().includes(search.toLowerCase())
  )

  function renderItem({ item }: { item: Producer }) {
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('ParcelMap', { producerId: item.id })}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.producerName}>{item.fullName}</Text>
          <View style={[styles.badge, item.active ? styles.badgeActive : styles.badgeInactive]}>
            <Text style={styles.badgeText}>{item.active ? 'Activo' : 'Inactivo'}</Text>
          </View>
        </View>
        <Text style={styles.subtext}>{item.municipality}, {item.department}</Text>
        {item.ihcafeId && <Text style={styles.mono}>{item.ihcafeId}</Text>}
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.searchBar}>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar productor o ID IHCAFE..."
          value={search}
          onChangeText={setSearch}
          placeholderTextColor="#94a3b8"
        />
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={ADG_GREEN} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadProducers(true)}
              tintColor={ADG_GREEN}
            />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>No se encontraron productores.</Text>
          }
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('NewProducer')}
        activeOpacity={0.8}
      >
        <Text style={styles.fabText}>+ Nuevo</Text>
      </TouchableOpacity>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  searchBar: { padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  searchInput: {
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1e293b',
  },
  list: { padding: 16, paddingBottom: 80 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 },
  producerName: { fontSize: 15, fontWeight: '600', color: '#1e293b', flex: 1, marginRight: 8 },
  subtext: { fontSize: 13, color: '#64748b', marginTop: 2 },
  mono: { fontSize: 11, color: '#94a3b8', marginTop: 4, fontFamily: 'monospace' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  badgeActive: { backgroundColor: '#d1fae5' },
  badgeInactive: { backgroundColor: '#f1f5f9' },
  badgeText: { fontSize: 11, fontWeight: '600', color: '#065f46' },
  emptyText: { textAlign: 'center', color: '#94a3b8', marginTop: 40, fontSize: 14 },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    backgroundColor: ADG_GREEN,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 28,
    shadowColor: ADG_GREEN,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
})
