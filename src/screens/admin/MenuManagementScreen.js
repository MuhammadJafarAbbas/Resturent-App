import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, ActivityIndicator,
  TouchableOpacity, Modal, TextInput, Image, SafeAreaView
} from 'react-native';
import { realtimeDb } from '../../../firebaseConfig';
import { ref, onValue, push, set, update, remove } from 'firebase/database';
import * as ImagePicker from 'expo-image-picker';

export default function MenuManagementScreen() {
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    name: '', description: '', price: '', category: '', isAvailable: true
  });

  useEffect(() => {
    const menuRef = ref(realtimeDb, 'menu_items');
    const unsubscribe = onValue(menuRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const items = Object.keys(data).map(key => ({ id: key, ...data[key] }));
        setMenuItems(items);
      } else {
        setMenuItems([]);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const openAddModal = () => {
    setEditingItem(null);
    setFormData({ name: '', description: '', price: '', category: '', isAvailable: true });
    setImageUrl('');
    setModalVisible(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description || '',
      price: item.price.toString(),
      category: item.category || '',
      isAvailable: item.isAvailable
    });
    setImageUrl(item.imageUrl || '');
    setModalVisible(true);
  };

  // ✅ SINGLE pickImage function – Base64 approach (no CORS needed)
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      window.alert('Permission needed to access media library');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,   // ✅ This works
      allowsEditing: true,
      quality: 0.3,
      base64: true,
    });
    if (!result.canceled) {
      const base64 = result.assets[0].base64;
      setImageUrl(`data:image/jpeg;base64,${base64}`);
      window.alert('Image selected (Base64)');
    }
  };

  const saveItem = async () => {
    if (!formData.name || !formData.price) {
      window.alert('Name and price are required');
      return;
    }
    const itemData = {
      name: formData.name,
      description: formData.description,
      price: Number(formData.price),
      category: formData.category,
      isAvailable: formData.isAvailable,
      updatedAt: new Date().toISOString(),
    };
    if (imageUrl) itemData.imageUrl = imageUrl;

    try {
      if (editingItem) {
        await update(ref(realtimeDb, `menu_items/${editingItem.id}`), itemData);
        window.alert('Item updated');
      } else {
        const newRef = push(ref(realtimeDb, 'menu_items'));
        await set(newRef, { ...itemData, createdAt: new Date().toISOString() });
        window.alert('Item added');
      }
      setModalVisible(false);
    } catch (error) {
      window.alert('Error: ' + error.message);
    }
  };

  const deleteItem = (id, name) => {
    const confirmDelete = window.confirm(`Are you sure you want to delete "${name}"?`);
    if (confirmDelete) {
      remove(ref(realtimeDb, `menu_items/${id}`))
        .then(() => window.alert('Item deleted successfully'))
        .catch((error) => window.alert('Error deleting: ' + error.message));
    }
  };

  const toggleAvailability = async (id, currentStatus) => {
    try {
      await update(ref(realtimeDb, `menu_items/${id}`), { isAvailable: !currentStatus });
    } catch (error) {
      window.alert('Error: ' + error.message);
    }
  };

  const renderMenuItem = ({ item }) => (
    <View style={styles.menuCard}>
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.menuImage} />
      ) : (
        <View style={styles.placeholderImage}>
          <Text style={styles.placeholderText}>🍔</Text>
        </View>
      )}
      <View style={styles.cardContent}>
        <View style={styles.cardHeader}>
          <Text style={styles.itemName}>{item.name}</Text>
          <Text style={styles.itemPrice}>Rs. {item.price}</Text>
        </View>
        <Text style={styles.itemDesc}>{item.description || 'No description'}</Text>
        <Text style={styles.itemCategory}>{item.category || 'Uncategorized'}</Text>
        <View style={styles.cardActions}>
          <TouchableOpacity
            style={[styles.statusBtn, item.isAvailable ? styles.availableBtn : styles.unavailableBtn]}
            onPress={() => toggleAvailability(item.id, item.isAvailable)}
          >
            <Text style={styles.statusBtnText}>{item.isAvailable ? 'Available' : 'Unavailable'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.editBtn} onPress={() => openEditModal(item)}>
            <Text style={styles.btnText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtn} onPress={() => deleteItem(item.id, item.name)}>
            <Text style={styles.btnText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  if (loading) return (
    <View style={styles.loaderContainer}>
      <ActivityIndicator size="large" color="#FF6B35" />
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Menu Management</Text>
          <Text style={styles.headerSubtitle}>{menuItems.length} Items</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
          <Text style={styles.addBtnText}>+ Add New Item</Text>
        </TouchableOpacity>
        <FlatList
          data={menuItems}
          keyExtractor={(item) => item.id}
          renderItem={renderMenuItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      </View>

      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editingItem ? 'Edit Item' : 'Add New Item'}</Text>
            <TouchableOpacity style={styles.imagePickerBtn} onPress={pickImage} disabled={uploading}>
              <Text style={styles.imagePickerText}>{uploading ? 'Uploading...' : (imageUrl ? 'Change Image' : 'Pick Image')}</Text>
            </TouchableOpacity>
            {imageUrl ? <Image source={{ uri: imageUrl }} style={styles.previewImage} /> : null}
            <TextInput style={styles.input} placeholder="Item Name *" value={formData.name} onChangeText={(t) => setFormData({...formData, name: t})} />
            <TextInput style={styles.input} placeholder="Description" value={formData.description} onChangeText={(t) => setFormData({...formData, description: t})} multiline />
            <TextInput style={styles.input} placeholder="Price (PKR) *" value={formData.price} onChangeText={(t) => setFormData({...formData, price: t})} keyboardType="numeric" />
            <TextInput style={styles.input} placeholder="Category" value={formData.category} onChangeText={(t) => setFormData({...formData, category: t})} />
            <View style={styles.switchContainer}>
              <Text style={styles.switchLabel}>Available:</Text>
              <TouchableOpacity style={[styles.switchBtn, formData.isAvailable && styles.switchActive]} onPress={() => setFormData({...formData, isAvailable: !formData.isAvailable})}>
                <Text style={formData.isAvailable ? styles.switchTextActive : styles.switchText}>{formData.isAvailable ? 'Yes' : 'No'}</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelModalBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelModalText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveModalBtn} onPress={saveItem}>
                <Text style={styles.saveModalText}>Save</Text>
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
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F4F6F9' },
  header: {
    backgroundColor: '#1E2A3A',
    paddingTop: 20,
    paddingBottom: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  headerTitle: { fontSize: 28, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.5 },
  headerSubtitle: { fontSize: 14, color: '#CCD6E0', marginTop: 6, fontWeight: '500' },
  addBtn: {
    backgroundColor: '#FF6B35',
    marginHorizontal: 16,
    marginVertical: 16,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    elevation: 2,
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  list: { paddingHorizontal: 16, paddingBottom: 20 },
  menuCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    marginBottom: 16,
    flexDirection: 'row',
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 3,
  },
  menuImage: { width: 80, height: 80, borderRadius: 16, marginRight: 12 },
  placeholderImage: {
    width: 80,
    height: 80,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  placeholderText: { fontSize: 32 },
  cardContent: { flex: 1, justifyContent: 'space-between' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  itemName: { fontSize: 18, fontWeight: '700', color: '#1E2A3A' },
  itemPrice: { fontSize: 16, fontWeight: '700', color: '#FF6B35' },
  itemDesc: { fontSize: 13, color: '#64748B', marginBottom: 4 },
  itemCategory: { fontSize: 12, color: '#94A3B8', marginBottom: 10 },
  cardActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 6 },
  statusBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginLeft: 10 },
  availableBtn: { backgroundColor: '#10B981' },
  unavailableBtn: { backgroundColor: '#EF4444' },
  statusBtnText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  editBtn: { backgroundColor: '#3B82F6', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, marginLeft: 10 },
  deleteBtn: { backgroundColor: '#EF4444', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, marginLeft: 10 },
  btnText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#fff', width: '90%', borderRadius: 24, padding: 20, maxHeight: '80%' },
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
  switchContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 12 },
  switchLabel: { fontSize: 16, color: '#334155', fontWeight: '500' },
  switchBtn: { paddingHorizontal: 24, paddingVertical: 8, borderRadius: 30, backgroundColor: '#E2E8F0' },
  switchActive: { backgroundColor: '#10B981' },
  switchText: { color: '#334155', fontWeight: '600' },
  switchTextActive: { color: '#fff', fontWeight: '600' },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
  cancelModalBtn: { flex: 1, backgroundColor: '#E2E8F0', paddingVertical: 12, borderRadius: 12, alignItems: 'center', marginRight: 6 },
  saveModalBtn: { flex: 1, backgroundColor: '#FF6B35', paddingVertical: 12, borderRadius: 12, alignItems: 'center', marginLeft: 6 },
  cancelModalText: { color: '#475569', fontWeight: '600', fontSize: 16 },
  saveModalText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  imagePickerBtn: { backgroundColor: '#3B82F6', paddingVertical: 10, borderRadius: 12, alignItems: 'center', marginBottom: 12 },
  imagePickerText: { color: '#fff', fontWeight: '600' },
  previewImage: { width: 80, height: 80, borderRadius: 12, alignSelf: 'center', marginBottom: 12 },
});