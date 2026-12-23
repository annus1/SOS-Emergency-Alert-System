import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { View, Text } from 'react-native';

import HomeScreen from './screens/HomeScreen';
import ContactsScreen from './screens/ContactsScreen';
import MedicalScreen from './screens/MedicalScreen';
import LogScreen from './screens/LogScreen';

const Tab = createBottomTabNavigator();

const TabIcon = ({ name, focused }) => {
  const icons = {
    SOS: '🆘',
    Contacts: '📞',
    Medical: '🩺',
    Log: '📋',
  };
  return (
    <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>
      {icons[name]}
    </Text>
  );
};

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="light" backgroundColor="#1a1a2e" />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused }) => (
            <TabIcon name={route.name} focused={focused} />
          ),
          tabBarActiveTintColor: '#e63946',
          tabBarInactiveTintColor: '#999',
          tabBarStyle: {
            backgroundColor: '#1a1a2e',
            borderTopColor: '#2d2d4e',
            borderTopWidth: 1,
            height: 65,
            paddingBottom: 8,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
          },
          headerStyle: {
            backgroundColor: '#1a1a2e',
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        })}
      >
        <Tab.Screen
          name="SOS"
          component={HomeScreen}
          options={{ title: 'SOS Emergency', headerShown: false }}
        />
        <Tab.Screen
          name="Contacts"
          component={ContactsScreen}
          options={{ title: 'Emergency Contacts' }}
        />
        <Tab.Screen
          name="Medical"
          component={MedicalScreen}
          options={{ title: 'Medical Profile' }}
        />
        <Tab.Screen
          name="Log"
          component={LogScreen}
          options={{ title: 'Incident Log' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}