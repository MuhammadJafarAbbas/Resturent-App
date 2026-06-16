import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, SafeAreaView, Alert, ActivityIndicator
} from 'react-native';
import { realtimeDb } from '../../../firebaseConfig';
import { ref, onValue, set } from 'firebase/database';

export default function SettingsScreen() {
  const [restaurantName, setRestaurantName] = useState('');
  const [deliveryCharge, setDeliveryCharge] = useState('50');
  const [taxRate, setTaxRate] = useState('5');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isEditing, setIsEditing] = useState(false); // true = show form, false = show summary

  useEffect(() => {
    const settingsRef = ref(realtimeDb, 'settings');
    const unsubscribe = onValue(settingsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setRestaurantName(data.restaurantName || 'VISAKH');
        setDeliveryCharge(data.deliveryCharge?.toString() || '50');
        setTaxRate(data.taxRate?.toString() || '5');
        setPhone(data.phone || '');
        setAddress(data.address || '');
        setIsSaved(true);
        setIsEditing(false); // show summary
      } else {
        // No settings yet, show empty form
        setRestaurantName('');
        setDeliveryCharge('50');
        setTaxRate('5');
        setPhone('');
        setAddress('');
        setIsSaved(false);
        setIsEditing(true); // show form to create
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const saveSettings = async () => {
    if (!restaurantName.trim()) {
      Alert.alert('Error', 'Restaurant name is required');
      return;
    }
    if (!deliveryCharge || isNaN(Number(deliveryCharge))) {
      Alert.alert('Error', 'Valid delivery charge is required');
      return;
    }
    if (!taxRate || isNaN(Number(taxRate))) {
      Alert.alert('Error', 'Valid tax rate is required');
      return;
    }

    setSaving(true);
    try {
      const settingsRef = ref(realtimeDb, 'settings');
      await set(settingsRef, {
        restaurantName: restaurantName.trim(),
        deliveryCharge: Number(deliveryCharge),
        taxRate: Number(taxRate),
        phone: phone.trim(),
        address: address.trim(),
        updatedAt: new Date().toISOString()
      });
      Alert.alert('Success', 'Settings saved!');
      setIsSaved(true);
      setIsEditing(false); // switch to summary view
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setSaving(false);
    }
  };

  const startEditing = () => {
    setIsEditing(true);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#FF6B35" />
          <Text style={styles.loaderText}>Loading settings...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Visakh</Text>
          <Text style={styles.headerSubtitle}>Restaurant Manager</Text>
        </View>

        {/* Welcome Card */}
        <View style={styles.welcomeCard}>
          <Text style={styles.welcomeText}>Restaurant Settings</Text>
          <Text style={styles.welcomeSubtext}>Welcome back, Admin User</Text>
        </View>

        {isEditing ? (
          // EDIT MODE: show form
          <View style={styles.formCard}>
            <Text style={styles.label}>Restaurant Name</Text>
            <TextInput
              style={styles.input}
              value={restaurantName}
              onChangeText={setRestaurantName}
              placeholder="e.g., Visakh Restaurant"
            />

            <Text style={styles.label}>Delivery Charge (PKR)</Text>
            <TextInput
              style={styles.input}
              value={deliveryCharge}
              onChangeText={setDeliveryCharge}
              keyboardType="numeric"
              placeholder="e.g., 50"
            />

            <Text style={styles.label}>Tax Rate (%)</Text>
            <TextInput
              style={styles.input}
              value={taxRate}
              onChangeText={setTaxRate}
              keyboardType="numeric"
              placeholder="e.g., 5"
            />

            <Text style={styles.label}>Contact Phone</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="e.g., 03331234567"
              keyboardType="phone-pad"
            />

            <Text style={styles.label}>Restaurant Address</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={address}
              onChangeText={setAddress}
              multiline
              numberOfLines={3}
              placeholder="Full address..."
            />

            <TouchableOpacity style={styles.saveBtn} onPress={saveSettings} disabled={saving}>
              {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save Settings</Text>}
            </TouchableOpacity>
          </View>
        ) : (
          // SUMMARY VIEW: show saved data with Update button
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Current Settings</Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Restaurant:</Text>
              <Text style={styles.summaryValue}>{restaurantName}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Delivery Charge:</Text>
              <Text style={styles.summaryValue}>Rs. {deliveryCharge}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Tax Rate:</Text>
              <Text style={styles.summaryValue}>{taxRate}%</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Phone:</Text>
              <Text style={styles.summaryValue}>{phone || '—'}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Address:</Text>
              <Text style={styles.summaryValue}>{address || '—'}</Text>
            </View>
            <TouchableOpacity style={styles.updateBtn} onPress={startEditing}>
              <Text style={styles.updateBtnText}>Update Settings</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F6F9' },
  container: { flex: 1, backgroundColor: '#F4F6F9' },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loaderText: { fontSize: 16, color: '#64748B', marginTop: 10 },
  header: {
    backgroundColor: '#1E2A3A',
    paddingTop: 20,
    paddingBottom: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  headerTitle: { fontSize: 28, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.5 },
  headerSubtitle: { fontSize: 14, color: '#CCD6E0', marginTop: 6, fontWeight: '500' },
  welcomeCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: -16,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
  },
  welcomeText: { fontSize: 18, fontWeight: '700', color: '#1E2A3A' },
  welcomeSubtext: { fontSize: 14, color: '#64748B', marginTop: 4 },
  formCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 30,
    padding: 20,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 30,
    padding: 20,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E2A3A',
    marginBottom: 16,
    textAlign: 'center',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1E2A3A',
    flex: 1,
    textAlign: 'right',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E2A3A',
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 12,
    fontSize: 16,
    color: '#1E2A3A',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  saveBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 24,
  },
  updateBtn: {
    backgroundColor: '#FF6B35',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 20,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  updateBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
});