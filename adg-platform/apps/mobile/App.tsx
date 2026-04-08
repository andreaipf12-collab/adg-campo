import React from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { Text } from 'react-native'

import { ProducerListScreen } from './src/screens/ProducerListScreen'
import { NewProducerScreen } from './src/screens/NewProducerScreen'
import { ParcelMapScreen } from './src/screens/ParcelMapScreen'
import { PhotoCaptureScreen } from './src/screens/PhotoCaptureScreen'
import { ComplianceChecklistScreen } from './src/screens/ComplianceChecklistScreen'

export type RootStackParamList = {
  Main: undefined
  NewProducer: undefined
  ParcelMap: { producerId: string }
  PhotoCapture: { parcelId: string }
}

export type TabParamList = {
  Productores: undefined
  Cumplimiento: undefined
}

const Tab = createBottomTabNavigator<TabParamList>()
const Stack = createNativeStackNavigator<RootStackParamList>()

const ADG_GREEN = '#064e3b'

function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  const icons: Record<string, string> = {
    Productores:  focused ? '👨‍🌾' : '👤',
    Cumplimiento: focused ? '✅' : '☑️',
  }
  return <Text style={{ fontSize: 20 }}>{icons[name] ?? '📋'}</Text>
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused }) => <TabIcon name={route.name} focused={focused} />,
        tabBarActiveTintColor: ADG_GREEN,
        tabBarInactiveTintColor: '#94a3b8',
        headerStyle: { backgroundColor: ADG_GREEN },
        headerTintColor: '#ffffff',
        headerTitleStyle: { fontWeight: 'bold' },
      })}
    >
      <Tab.Screen
        name="Productores"
        component={ProducerListScreen}
        options={{ title: 'Productores' }}
      />
      <Tab.Screen
        name="Cumplimiento"
        component={ComplianceChecklistScreen}
        options={{ title: 'Cumplimiento' }}
      />
    </Tab.Navigator>
  )
}

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="light" backgroundColor={ADG_GREEN} />
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: ADG_GREEN },
            headerTintColor: '#ffffff',
            headerTitleStyle: { fontWeight: 'bold' },
          }}
        >
          <Stack.Screen
            name="Main"
            component={MainTabs}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="NewProducer"
            component={NewProducerScreen}
            options={{ title: 'Nuevo Productor' }}
          />
          <Stack.Screen
            name="ParcelMap"
            component={ParcelMapScreen}
            options={{ title: 'Registrar Parcela' }}
          />
          <Stack.Screen
            name="PhotoCapture"
            component={PhotoCaptureScreen}
            options={{ title: 'Capturar Evidencia' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  )
}
