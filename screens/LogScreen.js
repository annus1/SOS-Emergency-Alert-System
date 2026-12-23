import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Linking,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getLogs, clearLogs } from '../utils/storage';

const formatDate = (isoString) => {
  const d = new Date(isoString);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const typeConfig = {
  SOS_TRIGGERED: { label: 'SOS Triggered', color: '#e63946', icon: '🆘' },
  LOCATION_SHARED: { label: 'Location Shared', color: '#457b9d', icon: '📍' },
  CONTACT_CALLED: { label: 'Contact Called', color: '#2a9d8f', icon: '📞' },
};

export default function LogScreen() {
  const [logs, setLogs] = useState([]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const load = async () => {
    const data = await getLogs();
    setLogs(data);
  };

  const confirmClear = () => {
    Alert.alert(
      'Clear All Logs',
      'This will permanently delete all incident history. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            await clearLogs();
            setLogs([]);
          },
        },
      ]
    );
  };

  const openMap = (coords) => {
    if (coords) {
      Linking.openURL(`https://maps.google.com/?q=${coords.lat},${coords.lng}`);
    }
  };

  const renderLog = ({ item }) => {
    const config = typeConfig[item.type] || { label: item.type, color: '#888', icon: '📋' };
    return (
      <View style={styles.logCard}>
        <View style={styles.logHeader}>
          <View style={[styles.badge, { backgroundColor: config.color + '22', borderColor: config.color + '44' }]}>
            <Text style={{ fontSize: 14 }}>{config.icon}</Text>
            <Text style={[styles.badgeText, { color: config.color }]}>{config.label}</Text>
          </View>
          <Text style={styles.logTime}>{formatDate(item.timestamp)}</Text>
        </View>

        {item.location && (
          <TouchableOpacity
            style={styles.locationRow}
            onPress={() => openMap(item.coords)}
            disabled={!item.coords}
          >
            <Text style={styles.locationIcon}>📍</Text>
            <Text style={styles.locationText} numberOfLines={2}>{item.location}</Text>
            {item.coords && <Text style={styles.mapLink}>Map ›</Text>}
          </TouchableOpacity>
        )}

        {item.contactsNotified !== undefined && (
          <View style={styles.detailRow}>
            <Text style={styles.detailIcon}>👥</Text>
            <Text style={styles.detailText}>
              {item.contactsNotified} contact{item.contactsNotified !== 1 ? 's' : ''} notified
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.count}>{logs.length} event{logs.length !== 1 ? 's' : ''}</Text>
        {logs.length > 0 && (
          <TouchableOpacity style={styles.clearBtn} onPress={confirmClear}>
            <Text style={styles.clearBtnText}>🗑️ Clear All</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={logs}
        keyExtractor={(item) => item.id}
        renderItem={renderLog}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyTitle}>No Incidents Recorded</Text>
            <Text style={styles.emptySubtitle}>
              SOS events, location shares, and calls will appear here
            </Text>
          </View>
        }
      />
    </View>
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
  clearBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e63946',
  },
  clearBtnText: { color: '#e63946', fontSize: 12, fontWeight: '600' },
  list: { padding: 12 },
  logCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#2d2d4e',
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  badgeText: { fontSize: 12, fontWeight: '700' },
  logTime: { fontSize: 11, color: '#555' },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f0f1a',
    borderRadius: 10,
    padding: 10,
    marginBottom: 6,
  },
  locationIcon: { fontSize: 14, marginRight: 8 },
  locationText: { flex: 1, color: '#aaa', fontSize: 12, lineHeight: 17 },
  mapLink: { color: '#457b9d', fontSize: 12, fontWeight: '600', marginLeft: 6 },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  detailIcon: { fontSize: 13, marginRight: 8 },
  detailText: { color: '#888', fontSize: 12 },
  empty: { alignItems: 'center', marginTop: 80, padding: 24 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { color: '#fff', fontSize: 18, fontWeight: '600', marginBottom: 8 },
  emptySubtitle: { color: '#666', fontSize: 13, textAlign: 'center', lineHeight: 20 },
});