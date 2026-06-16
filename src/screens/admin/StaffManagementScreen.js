import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity,
  Modal, SafeAreaView, ScrollView, Alert
} from 'react-native';
import { realtimeDb } from '../../../firebaseConfig';
import { ref, onValue, push, set, update, remove } from 'firebase/database';

export default function StaffManagementScreen() {
  const [staff, setStaff] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [permModalVisible, setPermModalVisible] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    cnic: '',
    email: '',
    phone: '',
    permissions: {
      orders: true,
      menu: true,
      inventory: true,
      expenses: true,
      reports: false,   // sensitive, default false
    }
  });

  // Fetch staff from Firebase
  useEffect(() => {
    const staffRef = ref(realtimeDb, 'staff');
    const unsubscribe = onValue(staffRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const list = Object.keys(data).map(key => ({ id: key, ...data[key] }));
        // sort by createdAt or id
        list.sort((a, b) => (a.createdAt || a.id) - (b.createdAt || b.id));
        setStaff(list);
      } else {
        setStaff([]);
      }
    });
    return unsubscribe;
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setFormData({
      name: '',
      cnic: '',
      email: '',
      phone: '',
      permissions: {
        orders: true,
        menu: true,
        inventory: true,
        expenses: true,
        reports: false,
      }
    });
  };

  const saveStaff = async () => {
    if (!formData.name || !formData.email || !formData.phone) {
      Alert.alert('Error', 'Please fill Name, Email and Phone');
      return;
    }
    const staffData = {
      name: formData.name,
      cnic: formData.cnic || '',
      email: formData.email,
      phone: formData.phone,
      permissions: formData.permissions,
      updatedAt: new Date().toISOString()
    };
    try {
      if (editingId) {
        await update(ref(realtimeDb, `staff/${editingId}`), staffData);
        Alert.alert('Success', 'Staff updated');
      } else {
        const newRef = push(ref(realtimeDb, 'staff'));
        await set(newRef, { ...staffData, createdAt: new Date().toISOString() });
        Alert.alert('Success', 'Staff added');
      }
      setModalVisible(false);
      resetForm();
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const deleteStaff = (id, name) => {
    Alert.alert(
      'Confirm Delete',
      `Delete ${name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await remove(ref(realtimeDb, `staff/${id}`));
              Alert.alert('Deleted', `${name} removed`);
            } catch (err) {
              Alert.alert('Error', err.message);
            }
          }
        }
      ]
    );
  };

  const openPermissionsModal = (staffMember) => {
    setSelectedStaff(staffMember);
    setFormData(prev => ({ ...prev, permissions: staffMember.permissions || {
      orders: true, menu: true, inventory: true, expenses: true, reports: false
    } }));
    setPermModalVisible(true);
  };

  const savePermissions = async () => {
    if (!selectedStaff) return;
    try {
      await update(ref(realtimeDb, `staff/${selectedStaff.id}`), {
        permissions: formData.permissions,
        updatedAt: new Date().toISOString()
      });
      Alert.alert('Success', 'Permissions updated');
      setPermModalVisible(false);
      setSelectedStaff(null);
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const togglePermission = (key) => {
    setFormData(prev => ({
      ...prev,
      permissions: { ...prev.permissions, [key]: !prev.permissions[key] }
    }));
  };

  const renderStaffItem = ({ item, index }) => (
    <View style={styles.tableRow}>
      <Text style={[styles.col, styles.colId]}>{index + 1}</Text>
      <Text style={[styles.col, styles.colName]}>{item.name}</Text>
      <Text style={[styles.col, styles.colCnic]}>{item.cnic || '—'}</Text>
      <Text style={[styles.col, styles.colEmail]}>{item.email}</Text>
      <Text style={[styles.col, styles.colPhone]}>{item.phone}</Text>
      <View style={[styles.col, styles.colPerm]}>
        <TouchableOpacity style={styles.permBtn} onPress={() => openPermissionsModal(item)}>
          <Text style={styles.permBtnText}>Set Permissions</Text>
        </TouchableOpacity>
      </View>
      <View style={[styles.col, styles.colActions]}>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => {
            setEditingId(item.id);
            setFormData({
              name: item.name,
              cnic: item.cnic || '',
              email: item.email,
              phone: item.phone,
              permissions: item.permissions || {
                orders: true, menu: true, inventory: true, expenses: true, reports: false
              }
            });
            setModalVisible(true);
          }}
        >
          <Text style={styles.actionText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteBtn} onPress={() => deleteStaff(item.id, item.name)}>
          <Text style={styles.actionText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Visakh</Text>
          <Text style={styles.headerSubtitle}>Restaurant Manager</Text>
        </View>

        {/* Welcome Card */}
        <View style={styles.welcomeCard}>
          <Text style={styles.welcomeText}>Staff Management</Text>
          <Text style={styles.welcomeSubtext}>Welcome back, Admin User</Text>
        </View>

        {/* Add Staff Button */}
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => {
            resetForm();
            setModalVisible(true);
          }}
        >
          <Text style={styles.addBtnText}>+ Add New Staff</Text>
        </TouchableOpacity>

        {/* Staff Table */}
        <View style={styles.tableContainer}>
          <View style={styles.tableHeader}>
            <Text style={[styles.col, styles.colId]}>ID</Text>
            <Text style={[styles.col, styles.colName]}>Full Name</Text>
            <Text style={[styles.col, styles.colCnic]}>CNIC</Text>
            <Text style={[styles.col, styles.colEmail]}>Email</Text>
            <Text style={[styles.col, styles.colPhone]}>Phone</Text>
            <Text style={[styles.col, styles.colPerm]}>Permissions</Text>
            <Text style={[styles.col, styles.colActions]}>Actions</Text>
          </View>
          <FlatList
            data={staff}
            keyExtractor={(item) => item.id}
            renderItem={renderStaffItem}
            scrollEnabled={false}
            ListEmptyComponent={<Text style={styles.emptyText}>No staff members added</Text>}
          />
        </View>
      </ScrollView>

      {/* Add/Edit Staff Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editingId ? 'Edit Staff' : 'Add New Staff'}</Text>
            <TextInput
              placeholder="Full Name *"
              value={formData.name}
              onChangeText={(t) => setFormData({ ...formData, name: t })}
              style={styles.input}
            />
            <TextInput
              placeholder="CNIC (e.g., 32103-3112672-1)"
              value={formData.cnic}
              onChangeText={(t) => setFormData({ ...formData, cnic: t })}
              style={styles.input}
            />
            <TextInput
              placeholder="Email *"
              value={formData.email}
              onChangeText={(t) => setFormData({ ...formData, email: t })}
              style={styles.input}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <TextInput
              placeholder="Phone *"
              value={formData.phone}
              onChangeText={(t) => setFormData({ ...formData, phone: t })}
              style={styles.input}
              keyboardType="phone-pad"
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={saveStaff}>
                <Text style={styles.saveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Set Permissions Modal */}
      <Modal visible={permModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Set Permissions</Text>
            <Text style={styles.permSubtitle}>Staff: {selectedStaff?.name}</Text>
            {['orders', 'menu', 'inventory', 'expenses', 'reports'].map((module) => (
              <TouchableOpacity
                key={module}
                style={styles.permRow}
                onPress={() => togglePermission(module)}
              >
                <Text style={styles.permLabel}>
                  {module.charAt(0).toUpperCase() + module.slice(1)}
                </Text>
                <View style={[styles.permCheckbox, formData.permissions[module] && styles.permChecked]}>
                  {formData.permissions[module] && <Text style={styles.permCheckText}>✓</Text>}
                </View>
              </TouchableOpacity>
            ))}
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setPermModalVisible(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={savePermissions}>
                <Text style={styles.saveText}>Save Permissions</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F6F9' },
  container: { flex: 1, backgroundColor: '#F4F6F9' },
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
  addBtn: {
    backgroundColor: '#FF6B35',
    marginHorizontal: 16,
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  tableContainer: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 30,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    alignItems: 'center',
  },
  col: { fontSize: 12 },
  colId: { width: '7%', fontWeight: '600', color: '#1E2A3A' },
  colName: { width: '18%', fontWeight: '500', color: '#334155' },
  colCnic: { width: '18%', color: '#475569' },
  colEmail: { width: '20%', color: '#475569' },
  colPhone: { width: '12%', color: '#475569' },
  colPerm: { width: '15%' },
  colActions: { width: '10%', flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  permBtn: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  permBtnText: { color: '#fff', fontSize: 10, fontWeight: '600' },
  editBtn: { backgroundColor: '#10B981', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginRight: 6 },
  deleteBtn: { backgroundColor: '#EF4444', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  actionText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  emptyText: { textAlign: 'center', padding: 24, color: '#94A3B8' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    width: '90%',
    borderRadius: 24,
    padding: 20,
    maxHeight: '80%',
  },
  modalTitle: { fontSize: 24, fontWeight: '800', color: '#1E2A3A', marginBottom: 16, textAlign: 'center' },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  modalBtns: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, gap: 12 },
  cancelBtn: { flex: 1, backgroundColor: '#E2E8F0', paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  saveBtn: { flex: 1, backgroundColor: '#FF6B35', paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  cancelText: { color: '#475569', fontWeight: '600' },
  saveText: { color: '#fff', fontWeight: '600' },
  permSubtitle: { fontSize: 14, color: '#64748B', marginBottom: 16, textAlign: 'center' },
  permRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  permLabel: { fontSize: 16, color: '#1E2A3A' },
  permCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#FF6B35',
    justifyContent: 'center',
    alignItems: 'center',
  },
  permChecked: { backgroundColor: '#FF6B35' },
  permCheckText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
});