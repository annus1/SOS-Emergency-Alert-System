import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
  Animated,
  Vibration,
  ScrollView,
  Platform,
} from 'react-native';
import * as Location from 'expo-location';
import * as SMS from 'expo-sms';
import * as Haptics from 'expo-haptics';
import { getContacts, addLogEntry, getMedical } from '../utils/storage';

const HOLD_DURATION = 3000;

export default function HomeScreen() {
  const [location, setLocation] = useState(null);
  const [locationText, setLocationText] = useState('Fetching location...');
  const [contacts, setContacts] = useState([]);
  const [sosActive, setSosActive] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [sirenOn, setSirenOn] = useState(false);
  const [vibrateOn, setVibrateOn] = useState(false);

  const holdTimer = useRef(null);
  const progressInterval = useRef(null);
  const sirenInterval = useRef(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const sosGlowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchLocation();
    loadContacts();
    startPulse();
    return () => {
      clearInterval(sirenInterval.current);
      Vibration.cancel();
    };
  }, []);

  const startPulse = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  };

  const startSosGlow = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(sosGlowAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(sosGlowAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
      ])
    ).start();
  };

  const fetchLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setLocationText('Location permission denied');
      return;
    }
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setLocation(loc.coords);
      const addr = await Location.reverseGeocodeAsync({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });
      if (addr.length > 0) {
        const a = addr[0];
        setLocationText(`${a.street || ''} ${a.name || ''}, ${a.city || ''}, ${a.region || ''}`);
      } else {
        setLocationText(`${loc.coords.latitude.toFixed(5)}, ${loc.coords.longitude.toFixed(5)}`);
      }
    } catch {
      setLocationText('Could not get location');
    }
  };

  const loadContacts = async () => {
    const c = await getContacts();
    setContacts(c);
  };

  const onHoldStart = () => {
    progressAnim.setValue(0);
    let elapsed = 0;
    progressInterval.current = setInterval(() => {
      elapsed += 50;
      const progress = Math.min(elapsed / HOLD_DURATION, 1);
      setHoldProgress(progress);
      if (elapsed >= HOLD_DURATION) {
        clearInterval(progressInterval.current);
        triggerSOS();
      }
    }, 50);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  };

  const onHoldEnd = () => {
    clearTimeout(holdTimer.current);
    clearInterval(progressInterval.current);
    if (holdProgress < 1) setHoldProgress(0);
  };

  const triggerSOS = async () => {
    setSosActive(true);
    startSosGlow();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    Vibration.vibrate([0, 500, 200, 500, 200, 500]);

    await fetchLocation();
    const freshContacts = await getContacts();
    setContacts(freshContacts);

    const coords = location;
    const mapLink = coords
      ? `https://maps.google.com/?q=${coords.latitude},${coords.longitude}`
      : 'Location unavailable';

    const message = `🆘 EMERGENCY SOS\nI need help!\nLocation: ${locationText}\nMap: ${mapLink}\nSent via SOS App`;

    // SMS to all contacts
    const smsAvailable = await SMS.isAvailableAsync();
    if (smsAvailable && freshContacts.length > 0) {
      const numbers = freshContacts.map((c) => c.phone).filter(Boolean);
      await SMS.sendSMSAsync(numbers, message);
    } else if (freshContacts.length === 0) {
      Alert.alert('No Contacts', 'Go to the Contacts tab to add emergency contacts.', [{ text: 'OK' }]);
    }

    await addLogEntry({
      type: 'SOS_TRIGGERED',
      location: locationText,
      coords: coords ? { lat: coords.latitude, lng: coords.longitude } : null,
      contactsNotified: freshContacts.length,
    });
  };

  const cancelSOS = () => {
    setSosActive(false);
    sosGlowAnim.stopAnimation();
    sosGlowAnim.setValue(0);
    setSirenOn(false);
    setVibrateOn(false);
    clearInterval(sirenInterval.current);
    Vibration.cancel();
    setHoldProgress(0);
  };

  const toggleSiren = () => {
    if (!sirenOn) {
      setSirenOn(true);
      Vibration.vibrate([100, 100, 100, 100, 100, 100, 300, 300], true);
    } else {
      setSirenOn(false);
      Vibration.cancel();
    }
  };

  const openMaps = (query) => {
    const url = Platform.select({
      ios: `maps:0,0?q=${query}`,
      android: `geo:0,0?q=${query}`,
    });
    Linking.openURL(url).catch(() =>
      Linking.openURL(`https://www.google.com/maps/search/${encodeURIComponent(query)}`)
    );
  };

  const callEmergency = (number) => {
    Linking.openURL(`tel:${number}`);
  };

  const openLocationInMaps = () => {
    if (location) {
      Linking.openURL(
        `https://maps.google.com/?q=${location.latitude},${location.longitude}`
      );
    }
  };

  const sosGlowColor = sosGlowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(230,57,70,0.3)', 'rgba(230,57,70,0.8)'],
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} bounces={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🆘 SOS Emergency</Text>
        <Text style={styles.headerSubtitle}>Your personal safety companion</Text>
      </View>

      {/* SOS Button */}
      <View style={styles.sosSection}>
        {!sosActive ? (
          <>
            <Animated.View style={[styles.sosPulse, { transform: [{ scale: pulseAnim }] }]}>
              <TouchableOpacity
                style={styles.sosButton}
                onPressIn={onHoldStart}
                onPressOut={onHoldEnd}
                activeOpacity={0.85}
              >
                <Text style={styles.sosText}>SOS</Text>
                <Text style={styles.sosHint}>Hold 3 seconds</Text>
              </TouchableOpacity>
            </Animated.View>
            {holdProgress > 0 && (
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${holdProgress * 100}%` }]} />
              </View>
            )}
          </>
        ) : (
          <Animated.View style={[styles.sosActiveContainer, { borderColor: sosGlowColor }]}>
            <Text style={styles.sosActiveText}>🚨 SOS ACTIVE 🚨</Text>
            <Text style={styles.sosActiveSubtitle}>Help has been notified</Text>
            <TouchableOpacity style={styles.cancelButton} onPress={cancelSOS}>
              <Text style={styles.cancelText}>Cancel SOS</Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </View>

      {/* Location Card */}
      <TouchableOpacity style={styles.card} onPress={openLocationInMaps}>
        <View style={styles.cardRow}>
          <Text style={styles.cardIcon}>📍</Text>
          <View style={styles.cardInfo}>
            <Text style={styles.cardLabel}>Current Location</Text>
            <Text style={styles.cardValue} numberOfLines={2}>{locationText}</Text>
          </View>
          <Text style={styles.cardAction}>Maps ›</Text>
        </View>
        <TouchableOpacity onPress={fetchLocation} style={styles.refreshBtn}>
          <Text style={styles.refreshText}>🔄 Refresh</Text>
        </TouchableOpacity>
      </TouchableOpacity>

      {/* Emergency Numbers */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Quick Dial</Text>
        <View style={styles.dialRow}>
          {[
            { label: 'Police', number: '100', emoji: '👮' },
            { label: 'Ambulance', number: '102', emoji: '🚑' },
            { label: 'Fire', number: '101', emoji: '🚒' },
            { label: 'Women', number: '1091', emoji: '👩' },
          ].map((item) => (
            <TouchableOpacity
              key={item.number}
              style={styles.dialBtn}
              onPress={() => callEmergency(item.number)}
            >
              <Text style={styles.dialEmoji}>{item.emoji}</Text>
              <Text style={styles.dialNumber}>{item.number}</Text>
              <Text style={styles.dialLabel}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Distress Tools */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Distress Tools</Text>
        <View style={styles.toolRow}>
          <TouchableOpacity
            style={[styles.toolBtn, sirenOn && styles.toolBtnActive]}
            onPress={toggleSiren}
          >
            <Text style={styles.toolEmoji}>📳</Text>
            <Text style={styles.toolLabel}>{sirenOn ? 'Stop' : 'Vibrate'}</Text>
            <Text style={styles.toolSub}>SOS Pattern</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.toolBtn}
            onPress={() => openMaps('hospital near me')}
          >
            <Text style={styles.toolEmoji}>🏥</Text>
            <Text style={styles.toolLabel}>Hospitals</Text>
            <Text style={styles.toolSub}>Find nearby</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.toolBtn}
            onPress={() => openMaps('police station near me')}
          >
            <Text style={styles.toolEmoji}>🚔</Text>
            <Text style={styles.toolLabel}>Police</Text>
            <Text style={styles.toolSub}>Find nearby</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* My Contacts Quick View */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          Emergency Contacts ({contacts.length})
        </Text>
        {contacts.length === 0 ? (
          <Text style={styles.emptyText}>No contacts added. Go to Contacts tab to add.</Text>
        ) : (
          contacts.slice(0, 3).map((c, i) => (
            <TouchableOpacity
              key={i}
              style={styles.contactRow}
              onPress={() => callEmergency(c.phone)}
            >
              <View style={styles.contactAvatar}>
                <Text style={styles.avatarText}>{c.name?.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactName}>{c.name}</Text>
                <Text style={styles.contactPhone}>{c.phone}</Text>
              </View>
              <Text style={styles.callIcon}>📞</Text>
            </TouchableOpacity>
          ))
        )}
      </View>

      <View style={{ height: 20 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f1a' },
  content: { padding: 16 },
  header: {
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 20,
  },
  headerTitle: { fontSize: 26, fontWeight: 'bold', color: '#fff' },
  headerSubtitle: { fontSize: 13, color: '#888', marginTop: 4 },
  sosSection: { alignItems: 'center', marginVertical: 24 },
  sosPulse: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(230,57,70,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosButton: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: '#e63946',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#e63946',
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 12,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  sosText: { fontSize: 42, fontWeight: 'bold', color: '#fff', letterSpacing: 4 },
  sosHint: { fontSize: 11, color: 'rgba(255,255,255,0.75)', marginTop: 4 },
  progressBar: {
    marginTop: 16,
    width: 180,
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#e63946', borderRadius: 3 },
  sosActiveContainer: {
    width: 220,
    padding: 24,
    borderRadius: 20,
    borderWidth: 3,
    alignItems: 'center',
    backgroundColor: 'rgba(230,57,70,0.15)',
  },
  sosActiveText: { fontSize: 22, fontWeight: 'bold', color: '#e63946' },
  sosActiveSubtitle: { fontSize: 13, color: '#aaa', marginTop: 6, marginBottom: 16 },
  cancelButton: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  cancelText: { color: '#fff', fontWeight: '600' },
  card: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2d2d4e',
  },
  cardRow: { flexDirection: 'row', alignItems: 'center' },
  cardIcon: { fontSize: 24, marginRight: 12 },
  cardInfo: { flex: 1 },
  cardLabel: { fontSize: 11, color: '#888', marginBottom: 2 },
  cardValue: { fontSize: 13, color: '#ddd', lineHeight: 18 },
  cardAction: { fontSize: 13, color: '#e63946' },
  refreshBtn: { marginTop: 10, alignSelf: 'flex-start' },
  refreshText: { fontSize: 12, color: '#666' },
  sectionTitle: { fontSize: 13, fontWeight: '600', color: '#aaa', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 },
  dialRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dialBtn: {
    flex: 1,
    backgroundColor: '#0f0f1a',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    marginHorizontal: 3,
    borderWidth: 1,
    borderColor: '#2d2d4e',
  },
  dialEmoji: { fontSize: 20 },
  dialNumber: { fontSize: 15, fontWeight: 'bold', color: '#e63946', marginTop: 4 },
  dialLabel: { fontSize: 10, color: '#888', marginTop: 2 },
  toolRow: { flexDirection: 'row', justifyContent: 'space-between' },
  toolBtn: {
    flex: 1,
    backgroundColor: '#0f0f1a',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    marginHorizontal: 3,
    borderWidth: 1,
    borderColor: '#2d2d4e',
  },
  toolBtnActive: { borderColor: '#e63946', backgroundColor: 'rgba(230,57,70,0.1)' },
  toolEmoji: { fontSize: 22 },
  toolLabel: { fontSize: 12, fontWeight: '600', color: '#ddd', marginTop: 6 },
  toolSub: { fontSize: 10, color: '#888', marginTop: 2 },
  emptyText: { fontSize: 13, color: '#555', fontStyle: 'italic' },
  contactRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#2d2d4e' },
  contactAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#e63946', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  avatarText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  contactInfo: { flex: 1 },
  contactName: { color: '#ddd', fontWeight: '600', fontSize: 14 },
  contactPhone: { color: '#888', fontSize: 12, marginTop: 2 },
  callIcon: { fontSize: 18 },
});