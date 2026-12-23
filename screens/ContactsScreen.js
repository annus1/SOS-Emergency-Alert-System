import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
  Linking,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as SMS from 'expo-sms';
import { getContacts, saveContacts } from '../utils/storage';

export default function ContactsScreen() {
  const [contacts, setContacts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState('');
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    const data = await getContacts();
    setContacts(data);
  };

  const save = async () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert('Error', 'Name and phone number are required.');
      return;
    }
    let updated;
    if (editingId) {
      updated = contacts.map((c) =>
        c.id === editingId ? { ...c, name: name.trim(), phone: phone.trim(), relation: relation.trim() } : c
      );
    } else {
      const newContact = {
        id: Date.now().toString(),
        name: name.trim(),
        phone: phone.trim(),
        relation: relation.trim(),
      };
      updated = [...contacts, newContact];
    }
    await saveContacts(updated);
    setContacts(updated);
    resetForm();
  };

  const resetForm = () => {
    setName('');
    setPhone('');
    setRelation('');
    setEditingId(null);
    setShowForm(false);
  };

  const deleteContact = (id) => {
    Alert.alert('Delete Contact', 'Are you sure you want to remove this contact?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const updated = contacts.filter((c) => c.id !== id);
          await saveContacts(updated);
          setContacts(updated);
        },
      },
    ]);
  };

  const editContact = (contact) => {
    setName(contact.name);
    setPhone(contact.phone);
    setRelation(contact.relation || '');
    setEditingId(contact.id);
    setShowForm(true);
  };

  const callContact = (phone) => {
    Linking.openURL(`tel:${phone}`);
  };

  const smsContact = async (contact) => {
    const available = await SMS.isAvailableAsync();
    if (available) {
      await SMS.sendSMSAsync([contact.phone], `Hi ${contact.name}, I need your help!`);
    }
  };

  const renderContact = ({ item }) => (
    <View style={styles.contactCard}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{item.name?.charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.phone}>{item.phone}</Text>
        {item.relation ? <Text style={styles.relation}>{item.relation}</Text> : null}
      </View>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => callContact(item.phone)}>
          <Text style={styles.actionIcon}>📞</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => smsContact(item)}>
          <Text style={styles.actionIcon}>💬</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => editContact(item)}>
          <Text style={styles.actionIcon}>✏️</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => deleteContact(item.id)}>
          <Text style={styles.actionIcon}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.topBar}>
        <Text style={styles.count}>{contacts.length} contacts</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          <Text style={styles.addBtnText}>+ Add Contact</Text>
        </TouchableOpacity>
      </View>

      {showForm && (
        <View style={styles.form}>
          <Text style={styles.formTitle}>{editingId ? 'Edit Contact' : 'New Contact'}</Text>
          <TextInput
            style={styles.input}
            placeholder="Full Name *"
            placeholderTextColor="#555"
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={styles.input}
            placeholder="Phone Number *"
            placeholderTextColor="#555"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <TextInput
            style={styles.input}
            placeholder="Relation (e.g. Mom, Brother)"
            placeholderTextColor="#555"
            value={relation}
            onChangeText={setRelation}
          />
          <View style={styles.formBtns}>
            <TouchableOpacity style={styles.cancelFormBtn} onPress={resetForm}>
              <Text style={styles.cancelFormText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={save}>
              <Text style={styles.saveBtnText}>{editingId ? 'Update' : 'Save'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <FlatList
        data={contacts}
        keyExtractor={(item) => item.id}
        renderItem={renderContact}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📞</Text>
            <Text style={styles.emptyTitle}>No Emergency Contacts</Text>
            <Text style={styles.emptySubtitle}>
              Add contacts who will be notified when you trigger SOS
            </Text>
          </View>
        }
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f1a' },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2d2d4e',
  },
  count: { color: '#888', fontSize: 13 },
  addBtn: { backgroundColor: '#e63946', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  addBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  form: {
    backgroundColor: '#1a1a2e',
    margin: 12,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2d2d4e',
  },
  formTitle: { color: '#fff', fontWeight: '700', fontSize: 16, marginBottom: 12 },
  input: {
    backgroundColor: '#0f0f1a',
    color: '#fff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#2d2d4e',
    fontSize: 14,
  },
  formBtns: { flexDirection: 'row', gap: 10 },
  cancelFormBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2d2d4e',
    alignItems: 'center',
  },
  cancelFormText: { color: '#888', fontWeight: '600' },
  saveBtn: { flex: 1, backgroundColor: '#e63946', padding: 12, borderRadius: 10, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '700' },
  list: { padding: 12 },
  contactCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2d2d4e',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#e63946',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: { color: '#fff', fontWeight: 'bold', fontSize: 18 },
  info: { flex: 1 },
  name: { color: '#fff', fontWeight: '600', fontSize: 15 },
  phone: { color: '#888', fontSize: 13, marginTop: 2 },
  relation: {
    color: '#e63946',
    fontSize: 11,
    marginTop: 3,
    backgroundColor: 'rgba(230,57,70,0.1)',
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  actions: { flexDirection: 'row', gap: 4 },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#0f0f1a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIcon: { fontSize: 14 },
  empty: { alignItems: 'center', marginTop: 80, padding: 24 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { color: '#fff', fontSize: 18, fontWeight: '600', marginBottom: 8 },
  emptySubtitle: { color: '#666', fontSize: 13, textAlign: 'center', lineHeight: 20 },
});