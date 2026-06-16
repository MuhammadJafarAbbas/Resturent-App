import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity,
  Modal, SafeAreaView, ScrollView
} from 'react-native';
import { realtimeDb } from '../../../firebaseConfig';
import { ref, onValue, push, set, update, remove } from 'firebase/database';

export default function ExpenseManagementScreen() {
  const [expenses, setExpenses] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    const refDb = ref(realtimeDb, 'expenses');
    const unsubscribe = onValue(refDb, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const list = Object.keys(data).map(key => ({ id: key, ...data[key] }));
        list.sort((a, b) => new Date(b.date) - new Date(a.date));
        setExpenses(list);
      } else setExpenses([]);
    });
    return unsubscribe;
  }, []);

  // Calculate total expenses
  const totalExpenses = expenses.reduce((sum, item) => sum + (item.amount || 0), 0);

  // Group by category for breakdown
  const categoryTotals = expenses.reduce((acc, item) => {
    const cat = item.category || 'Other';
    acc[cat] = (acc[cat] || 0) + (item.amount || 0);
    return acc;
  }, {});

  const saveExpense = async () => {
    if (!amount || !category) {
      window.alert('Amount and category required');
      return;
    }
    const expenseData = {
      amount: Number(amount),
      category,
      description,
      date,
      updatedAt: new Date().toISOString()
    };
    try {
      if (editingId) {
        await update(ref(realtimeDb, `expenses/${editingId}`), expenseData);
        window.alert('Expense updated');
      } else {
        const newRef = push(ref(realtimeDb, 'expenses'));
        await set(newRef, { ...expenseData, createdAt: new Date().toISOString() });
        window.alert('Expense added');
      }
      setModalVisible(false);
      resetForm();
    } catch (error) {
      window.alert('Error: ' + error.message);
    }
  };

  const deleteExpense = (id) => {
    const confirmDelete = window.alert ? window.confirm('Are you sure?') : true;
    if (confirmDelete) {
      remove(ref(realtimeDb, `expenses/${id}`))
        .then(() => window.alert('Expense deleted'))
        .catch((error) => window.alert('Error: ' + error.message));
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setAmount('');
    setCategory('');
    setDescription('');
    setDate(new Date().toISOString().split('T')[0]);
  };

  const renderExpenseItem = ({ item }) => (
    <View style={styles.tableRow}>
      <Text style={[styles.col, styles.colDate]}>{item.date}</Text>
      <Text style={[styles.col, styles.colCat]}>{item.category}</Text>
      <Text style={[styles.col, styles.colDesc]}>{item.description || '—'}</Text>
      <Text style={[styles.col, styles.colAmount]}>Rs. {item.amount}</Text>
      <View style={[styles.col, styles.colActions]}>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => {
            setEditingId(item.id);
            setAmount(item.amount.toString());
            setCategory(item.category);
            setDescription(item.description || '');
            setDate(item.date);
            setModalVisible(true);
          }}
        >
          <Text style={styles.actionText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteBtn} onPress={() => deleteExpense(item.id)}>
          <Text style={styles.actionText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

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
          <Text style={styles.welcomeText}>Expense Management</Text>
          <Text style={styles.welcomeSubtext}>Welcome back, Admin User</Text>
        </View>

        {/* Total Expenses Card */}
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>TOTAL EXPENSES (ALL TIME)</Text>
          <Text style={styles.totalAmount}>Rs. {totalExpenses.toLocaleString()}</Text>
        </View>

        {/* Add Expense Button */}
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => {
            resetForm();
            setModalVisible(true);
          }}
        >
          <Text style={styles.addBtnText}>+ Add Expense</Text>
        </TouchableOpacity>

        {/* Expense Records Table */}
        <View style={styles.tableContainer}>
          <View style={styles.tableHeader}>
            <Text style={[styles.col, styles.colDate]}>Date</Text>
            <Text style={[styles.col, styles.colCat]}>Category</Text>
            <Text style={[styles.col, styles.colDesc]}>Description</Text>
            <Text style={[styles.col, styles.colAmount]}>Amount (PKR)</Text>
            <Text style={[styles.col, styles.colActions]}>Action</Text>
          </View>
          <FlatList
            data={expenses}
            keyExtractor={(item) => item.id}
            renderItem={renderExpenseItem}
            scrollEnabled={false}
            ListEmptyComponent={<Text style={styles.emptyText}>No expenses recorded</Text>}
          />
        </View>

        {/* Category-wise Breakdown */}
        <View style={styles.breakdownContainer}>
          <Text style={styles.breakdownTitle}>Category-wise Breakdown</Text>
          {Object.entries(categoryTotals).map(([cat, total]) => (
            <View key={cat} style={styles.breakdownRow}>
              <Text style={styles.breakdownCat}>{cat}</Text>
              <Text style={styles.breakdownAmount}>Rs. {total.toLocaleString()}</Text>
            </View>
          ))}
          {Object.keys(categoryTotals).length === 0 && (
            <Text style={styles.emptyText}>No categories yet</Text>
          )}
        </View>
      </ScrollView>

      {/* Add/Edit Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editingId ? 'Edit Expense' : 'Add Expense'}</Text>
            <TextInput
              placeholder="Amount (PKR)"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              style={styles.input}
            />
            <TextInput
              placeholder="Category (e.g. Utilities, Salary)"
              value={category}
              onChangeText={setCategory}
              style={styles.input}
            />
            <TextInput
              placeholder="Description"
              value={description}
              onChangeText={setDescription}
              style={styles.input}
            />
            <TextInput
              placeholder="Date YYYY-MM-DD"
              value={date}
              onChangeText={setDate}
              style={styles.input}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={saveExpense}>
                <Text style={styles.saveText}>Save</Text>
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
  totalCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 16,
    paddingVertical: 20,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  totalLabel: { fontSize: 14, fontWeight: '600', color: '#64748B', marginBottom: 8 },
  totalAmount: { fontSize: 32, fontWeight: '800', color: '#FF6B35' },
  addBtn: {
    backgroundColor: '#FF6B35',
    marginHorizontal: 16,
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  tableContainer: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 16,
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
  colDate: { width: '18%', fontWeight: '600', color: '#1E2A3A' },
  colCat: { width: '22%', color: '#475569' },
  colDesc: { width: '25%', color: '#475569' },
  colAmount: { width: '18%', fontWeight: '600', color: '#FF6B35' },
  colActions: { width: '17%', flexDirection: 'row', gap: 8 },
  editBtn: { backgroundColor: '#3B82F6', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  deleteBtn: { backgroundColor: '#EF4444', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  actionText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  emptyText: { textAlign: 'center', padding: 24, color: '#94A3B8' },
  breakdownContainer: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 30,
    padding: 16,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  breakdownTitle: { fontSize: 18, fontWeight: '700', color: '#1E2A3A', marginBottom: 12 },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  breakdownCat: { fontSize: 14, fontWeight: '500', color: '#334155' },
  breakdownAmount: { fontSize: 14, fontWeight: '700', color: '#FF6B35' },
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
});