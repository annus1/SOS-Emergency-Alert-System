import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  CONTACTS: 'sos_contacts',
  MEDICAL: 'sos_medical',
  LOG: 'sos_log',
};

export const saveContacts = async (contacts) => {
  await AsyncStorage.setItem(KEYS.CONTACTS, JSON.stringify(contacts));
};

export const getContacts = async () => {
  const data = await AsyncStorage.getItem(KEYS.CONTACTS);
  return data ? JSON.parse(data) : [];
};

export const saveMedical = async (profile) => {
  await AsyncStorage.setItem(KEYS.MEDICAL, JSON.stringify(profile));
};

export const getMedical = async () => {
  const data = await AsyncStorage.getItem(KEYS.MEDICAL);
  return data
    ? JSON.parse(data)
    : {
        name: '',
        bloodType: '',
        allergies: '',
        medications: '',
        conditions: '',
        emergencyNote: '',
      };
};

export const addLogEntry = async (entry) => {
  const existing = await getLogs();
  const updated = [
    { ...entry, id: Date.now().toString(), timestamp: new Date().toISOString() },
    ...existing,
  ].slice(0, 50); // keep last 50
  await AsyncStorage.setItem(KEYS.LOG, JSON.stringify(updated));
};

export const getLogs = async () => {
  const data = await AsyncStorage.getItem(KEYS.LOG);
  return data ? JSON.parse(data) : [];
};

export const clearLogs = async () => {
  await AsyncStorage.removeItem(KEYS.LOG);
};