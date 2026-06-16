import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity,
  SafeAreaView, ScrollView
} from 'react-native';
import { realtimeDb } from '../../../firebaseConfig';
import { ref, onValue, push, set, update } from 'firebase/database';

export default function InventoryManagementScreen() {
  const [inventory, setInventory] = useState([]);
  const [filteredInventory, setFilteredInventory] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemQuantity, setNewItemQuantity] = useState('');
  const [newItemUnit, setNewItemUnit] = useState('pcs');
  const [newItemCategory, setNewItemCategory] = useState('');

  // Fetch inventory from Firebase
  useEffect(() => {
    const invRef = ref(realtimeDb, 'inventory');
    const unsubscribe = onValue(invRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const items = Object.keys(data).map(key => ({ id: key, ...data[key] }));
        setInventory(items);
      } else {
        setInventory([]);
      }
    });
    return () => unsubscribe();
  }, []);

  // Filter logic - FIXED: explicit numeric conversion with fallbacks
  useEffect(() => {
    let filtered = [...inventory];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(item =>
        item.name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Low stock filter
    if (showLowStockOnly) {
      filtered = filtered.filter(item => {
        const quantity = Number(item.quantity) || 0;
        const lowStockAlert = Number(item.lowStockAlert) || 5;
        const isLow = quantity <= lowStockAlert;
        // Console log for debugging (remove after testing)
        console.log(`[Filter] ${item.name}: qty=${quantity}, alert=${lowStockAlert}, low=${isLow}`);
        return isLow;
      });
    }

    setFilteredInventory(filtered);
  }, [inventory, searchQuery, showLowStockOnly]);

  // Add new inventory item
  const addInventoryItem = async () => {
    if (!newItemName || !newItemQuantity) {
      window.alert('Please enter name and quantity');
      return;
    }
    try {
      const newRef = push(ref(realtimeDb, 'inventory'));
      await set(newRef, {
        name: newItemName,
        quantity: Number(newItemQuantity),
        unit: newItemUnit || 'pcs',
        category: newItemCategory || 'Uncategorized',
        lowStockAlert: 5,
        lastUpdated: new Date().toISOString()
      });
      setNewItemName('');
      setNewItemQuantity('');
      setNewItemUnit('pcs');
      setNewItemCategory('');
      window.alert('Item added successfully');
    } catch (error) {
      window.alert('Error: ' + error.message);
    }
  };

  // Update quantity (+change)
  const updateQuantity = async (id, currentQty, change) => {
    const newQty = currentQty + change;
    if (newQty < 0) return;
    try {
      await update(ref(realtimeDb, `inventory/${id}`), { 
        quantity: newQty, 
        lastUpdated: new Date().toISOString() 
      });
    } catch (error) {
      window.alert('Error: ' + error.message);
    }
  };

  // Get stock status text & color
  const getStockStatus = (quantity, threshold) => {
    const qty = Number(quantity) || 0;
    const thr = Number(threshold) || 5;
    if (qty <= thr) return { text: 'Low Stock', color: '#EF4444', bg: '#FEF2F2' };
    if (qty <= thr * 2) return { text: 'Running Low', color: '#F59E0B', bg: '#FFFBEB' };
    return { text: 'In Stock', color: '#10B981', bg: '#ECFDF5' };
  };

  // Render each inventory row
  const renderInventoryItem = ({ item }) => {
    const quantity = Number(item.quantity) || 0;
    const threshold = Number(item.lowStockAlert) || 5;
    const status = getStockStatus(quantity, threshold);
    return (
      <View style={styles.tableRow}>
        <Text style={[styles.col, styles.colName]}>{item.name}</Text>
        <Text style={[styles.col, styles.colCat]}>{item.category || 'Uncategorized'}</Text>
        <Text style={[styles.col, styles.colStock]}>{quantity} {item.unit}</Text>
        <Text style={[styles.col, styles.colAlert]}>{threshold}</Text>
        <View style={[styles.col, styles.colStatus]}>
          <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
            <Text style={[styles.statusText, { color: status.color }]}>{status.text}</Text>
          </View>
        </View>
        <View style={[styles.col, styles.colActions]}>
          <TouchableOpacity onPress={() => updateQuantity(item.id, quantity, -1)} style={styles.qtyBtn}>
            <Text style={styles.qtyBtnText}>-1</Text>
          </TouchableOpacity>
          <Text style={styles.qtyValue}>{quantity}</Text>
          <TouchableOpacity onPress={() => updateQuantity(item.id, quantity, 1)} style={styles.qtyBtn}>
            <Text style={styles.qtyBtnText}>+1</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => updateQuantity(item.id, quantity, 10)} style={[styles.qtyBtn, styles.qtyBtnLarge]}>
            <Text style={styles.qtyBtnText}>+10</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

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
          <Text style={styles.welcomeText}>Welcome back, Admin User</Text>
          <TouchableOpacity style={styles.logoutBtn}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        {/* Title */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Inventory Management</Text>
        </View>

        {/* Add Item Form */}
        <View style={styles.addForm}>
          <TextInput
            placeholder="Item Name *"
            value={newItemName}
            onChangeText={setNewItemName}
            style={styles.input}
          />
          <TextInput
            placeholder="Quantity *"
            value={newItemQuantity}
            onChangeText={setNewItemQuantity}
            keyboardType="numeric"
            style={styles.input}
          />
          <TextInput
            placeholder="Unit (kg, pcs, L, box)"
            value={newItemUnit}
            onChangeText={setNewItemUnit}
            style={styles.input}
          />
          <TextInput
            placeholder="Category (optional)"
            value={newItemCategory}
            onChangeText={setNewItemCategory}
            style={styles.input}
          />
          <TouchableOpacity style={styles.addBtn} onPress={addInventoryItem}>
            <Text style={styles.addBtnText}>+ Add Item</Text>
          </TouchableOpacity>
        </View>

        {/* Filter & Search */}
        <View style={styles.filterContainer}>
          <TextInput
            placeholder="🔍 Search by item name..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
          <View style={styles.filterButtons}>
            <TouchableOpacity
              style={[styles.filterBtn, showLowStockOnly && styles.filterBtnActive]}
              onPress={() => setShowLowStockOnly(true)}
            >
              <Text style={[styles.filterBtnText, showLowStockOnly && styles.filterBtnTextActive]}>
                Low Stock Only
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterBtn, !showLowStockOnly && styles.filterBtnActive]}
              onPress={() => setShowLowStockOnly(false)}
            >
              <Text style={[styles.filterBtnText, !showLowStockOnly && styles.filterBtnTextActive]}>
                Show All
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Inventory Table */}
        <View style={styles.tableContainer}>
          <View style={styles.tableHeader}>
            <Text style={[styles.col, styles.colName]}>Item Name</Text>
            <Text style={[styles.col, styles.colCat]}>Category</Text>
            <Text style={[styles.col, styles.colStock]}>Current Stock</Text>
            <Text style={[styles.col, styles.colAlert]}>Low Stock Alert</Text>
            <Text style={[styles.col, styles.colStatus]}>Status</Text>
            <Text style={[styles.col, styles.colActions]}>Update Stock</Text>
          </View>

          <FlatList
            data={filteredInventory}
            keyExtractor={(item) => item.id}
            renderItem={renderInventoryItem}
            scrollEnabled={false}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No inventory items found</Text>
            }
          />
        </View>
      </ScrollView>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  welcomeText: { fontSize: 16, fontWeight: '600', color: '#1E2A3A' },
  logoutBtn: { backgroundColor: '#EF4444', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20 },
  logoutText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
  sectionHeader: { marginHorizontal: 16, marginTop: 20, marginBottom: 12 },
  sectionTitle: { fontSize: 22, fontWeight: '800', color: '#1E2A3A' },
  addForm: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    fontSize: 14,
  },
  addBtn: {
    backgroundColor: '#FF6B35',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  filterContainer: {
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 12,
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    borderRadius: 14,
    fontSize: 14,
    marginBottom: 12,
  },
  filterButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
  filterBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#E2E8F0',
  },
  filterBtnActive: { backgroundColor: '#FF6B35' },
  filterBtnText: { color: '#475569', fontWeight: '500' },
  filterBtnTextActive: { color: '#FFFFFF', fontWeight: '600' },
  tableContainer: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 20,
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
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    alignItems: 'center',
  },
  col: { fontSize: 12 },
  colName: { width: '22%', fontWeight: '700', color: '#1E2A3A' },
  colCat: { width: '18%', color: '#475569' },
  colStock: { width: '15%', color: '#475569' },
  colAlert: { width: '15%', color: '#475569' },
  colStatus: { width: '15%' },
  colActions: { width: '15%', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 4 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, alignSelf: 'flex-start' },
  statusText: { fontSize: 11, fontWeight: '600' },
  qtyBtn: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginHorizontal: 2,
  },
  qtyBtnLarge: { backgroundColor: '#10B981' },
  qtyBtnText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  qtyValue: { fontSize: 12, fontWeight: '600', marginHorizontal: 4, color: '#1E2A3A' },
  emptyText: { textAlign: 'center', padding: 40, color: '#94A3B8' },
});