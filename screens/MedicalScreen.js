import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { getMedical, saveMedical } from '../utils/storage';

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];

export default function MedicalScreen() {
  const [editing, setEditing] = useState(false);
  const [profile, setProfile] = useState({
    name: '',
    age: '',
    bloodType: '',
    allergies: '',
    medications: '',
    conditions: '',
    emergencyNote: '',
    doctorName: '',
    doctorPhone: '',
  });

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    const data = await getMedical();
    setProfile(data);
  };

  const save = async () => {
    await saveMedical(profile);
    setEditing(false);
    Alert.alert('Saved', 'Your medical profile has been saved.');
  };

  const Field = ({ label, field, placeholder, multiline, keyboardType }) => (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {editing ? (
        <TextInput
          style={[styles.input, multiline && styles.inputMulti]}
          value={profile[field]}
          onChangeText={(v) => setProfile((p) => ({ ...p, [field]: v }))}
          placeholder={placeholder || label}
          placeholderTextColor="#444"
          multiline={multiline}
          numberOfLines={multiline ? 3 : 1}
          keyboardType={keyboardType || 'default'}
        />
      ) : (
        <Text style={[styles.fieldValue, !profile[field] && styles.fieldEmpty]}>
          {profile[field] || 'Not specified'}
        </Text>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Header Card */}
        <View style={styles.headerCard}>
          <View style={styles.medIcon}>
            <Text style={{ fontSize: 32 }}>🩺</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.medTitle}>Medical Profile</Text>
            <Text style={styles.medSubtitle}>
              Shown to first responders in an emergency
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.editBtn, editing && styles.editBtnActive]}
            onPress={editing ? save : () => setEditing(true)}
          >
            <Text style={styles.editBtnText}>{editing ? '💾 Save' : '✏️ Edit'}</Text>
          </TouchableOpacity>
        </View>

        {/* Personal Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>👤 Personal</Text>
          <Field label="Full Name" field="name" placeholder="Your name" />
          <Field label="Age" field="age" placeholder="Your age" keyboardType="numeric" />
        </View>

        {/* Blood Type */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🩸 Blood Type</Text>
          {editing ? (
            <View style={styles.bloodGrid}>
              {BLOOD_TYPES.map((bt) => (
                <TouchableOpacity
                  key={bt}
                  style={[styles.bloodBtn, profile.bloodType === bt && styles.bloodBtnActive]}
                  onPress={() => setProfile((p) => ({ ...p, bloodType: bt }))}
                >
                  <Text
                    style={[styles.bloodBtnText, profile.bloodType === bt && styles.bloodBtnTextActive]}
                  >
                    {bt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={styles.bloodDisplay}>
              <Text style={styles.bloodValue}>{profile.bloodType || '?'}</Text>
              <Text style={styles.bloodSub}>Blood Group</Text>
            </View>
          )}
        </View>

        {/* Medical Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚕️ Medical Details</Text>
          <Field
            label="Allergies"
            field="allergies"
            placeholder="e.g. Penicillin, Peanuts, Latex"
            multiline
          />
          <Field
            label="Current Medications"
            field="medications"
            placeholder="e.g. Metformin 500mg, Aspirin 75mg"
            multiline
          />
          <Field
            label="Medical Conditions"
            field="conditions"
            placeholder="e.g. Diabetes Type 2, Hypertension"
            multiline
          />
        </View>

        {/* Doctor Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>👨‍⚕️ Doctor</Text>
          <Field label="Doctor Name" field="doctorName" placeholder="Dr. Name" />
          <Field
            label="Doctor Phone"
            field="doctorPhone"
            placeholder="Doctor's number"
            keyboardType="phone-pad"
          />
        </View>

        {/* Emergency Note */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📝 Emergency Note</Text>
          <Field
            label="Important Notes"
            field="emergencyNote"
            placeholder="Any important info for first responders..."
            multiline
          />
        </View>

        {editing && (
          <TouchableOpacity style={styles.saveFullBtn} onPress={save}>
            <Text style={styles.saveFullBtnText}>💾 Save Medical Profile</Text>
          </TouchableOpacity>
        )}

        {/* Disclaimer */}
        <View style={styles.disclaimer}>
          <Text style={styles.disclaimerText}>
            ⚠️ This information is stored locally on your device and is only shared during an SOS event.
          </Text>
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f1a' },
  content: { padding: 16 },
  headerCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2d2d4e',
  },
  medIcon: { marginRight: 12 },
  medTitle: { color: '#fff', fontWeight: '700', fontSize: 16 },
  medSubtitle: { color: '#888', fontSize: 12, marginTop: 2 },
  editBtn: {
    backgroundColor: '#0f0f1a',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#2d2d4e',
  },
  editBtnActive: { backgroundColor: '#e63946', borderColor: '#e63946' },
  editBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  section: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2d2d4e',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  fieldGroup: { marginBottom: 12 },
  fieldLabel: { fontSize: 12, color: '#666', marginBottom: 4 },
  fieldValue: { fontSize: 14, color: '#ddd', lineHeight: 20 },
  fieldEmpty: { color: '#444', fontStyle: 'italic' },
  input: {
    backgroundColor: '#0f0f1a',
    color: '#fff',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#2d2d4e',
    fontSize: 14,
  },
  inputMulti: { height: 70, textAlignVertical: 'top' },
  bloodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  bloodBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#2d2d4e',
    backgroundColor: '#0f0f1a',
  },
  bloodBtnActive: { backgroundColor: '#e63946', borderColor: '#e63946' },
  bloodBtnText: { color: '#888', fontWeight: '600', fontSize: 13 },
  bloodBtnTextActive: { color: '#fff' },
  bloodDisplay: { alignItems: 'flex-start' },
  bloodValue: { fontSize: 42, fontWeight: 'bold', color: '#e63946' },
  bloodSub: { fontSize: 12, color: '#888', marginTop: -4 },
  saveFullBtn: {
    backgroundColor: '#e63946',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  saveFullBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  disclaimer: {
    backgroundColor: 'rgba(230,57,70,0.05)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(230,57,70,0.2)',
  },
  disclaimerText: { color: '#888', fontSize: 12, lineHeight: 18 },
});