import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator,
  TouchableOpacity, SafeAreaView, Dimensions, TextInput
} from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { realtimeDb } from '../../../firebaseConfig';
import { ref, onValue, update } from 'firebase/database';

export default function ReportsScreen() {
  const [orders, setOrders] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('2026-06-01');
  const [endDate, setEndDate] = useState('2026-06-30');
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [filteredExpenses, setFilteredExpenses] = useState([]);
  const [dailyData, setDailyData] = useState({ labels: [], revenue: [] });

  useEffect(() => {
    const ordersRef = ref(realtimeDb, 'orders');
    const unsubOrders = onValue(ordersRef, (snap) => {
      if (snap.exists()) setOrders(Object.values(snap.val()));
      else setOrders([]);
    });
    const expRef = ref(realtimeDb, 'expenses');
    const unsubExp = onValue(expRef, (snap) => {
      if (snap.exists()) setExpenses(Object.values(snap.val()));
      else setExpenses([]);
    });
    const timer = setTimeout(() => setLoading(false), 500);
    return () => { unsubOrders(); unsubExp(); clearTimeout(timer); };
  }, []);

  // Apply date filter whenever data or dates change
  useEffect(() => {
    filterData();
  }, [orders, expenses, startDate, endDate]);

  const filterData = () => {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    const filteredOrdersList = orders.filter(order => {
      if (!order.createdAt) return true; // include if no date (fallback)
      const orderDate = new Date(order.createdAt);
      return orderDate >= start && orderDate <= end;
    });
    const filteredExpensesList = expenses.filter(exp => {
      if (!exp.createdAt) return true;
      const expDate = new Date(exp.createdAt);
      return expDate >= start && expDate <= end;
    });

    setFilteredOrders(filteredOrdersList);
    setFilteredExpenses(filteredExpensesList);

    // Prepare daily revenue trend (last 7 days within range)
    const dailyMap = new Map();
    filteredOrdersList.forEach(order => {
      if (order.createdAt) {
        const date = new Date(order.createdAt).toLocaleDateString();
        const amount = order.totalAmount || 0;
        dailyMap.set(date, (dailyMap.get(date) || 0) + amount);
      }
    });
    const sortedDates = Array.from(dailyMap.keys()).sort((a,b) => new Date(a) - new Date(b));
    const last7 = sortedDates.slice(-7);
    const labels = last7.map(d => d.slice(0,5));
    const revenueData = last7.map(d => dailyMap.get(d));
    setDailyData({ labels, revenue: revenueData });
  };

  // One-time fix: add createdAt to existing records
  const addCreatedAtToOrders = async () => {
    for (let order of orders) {
      if (!order.createdAt) {
        const fallbackDate = order.lastUpdated || new Date().toISOString();
        await update(ref(realtimeDb, `orders/${order.id}`), { createdAt: fallbackDate });
      }
    }
    for (let exp of expenses) {
      if (!exp.createdAt) {
        const fallbackDate = exp.lastUpdated || new Date().toISOString();
        await update(ref(realtimeDb, `expenses/${exp.id}`), { createdAt: fallbackDate });
      }
    }
    window.alert('✅ CreatedAt added to all existing orders & expenses!');
  };

  const totalRevenue = filteredOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
  const totalExpenses = filteredExpenses.reduce((s, e) => s + (e.amount || 0), 0);
  const profit = totalRevenue - totalExpenses;

  const resetFilters = () => {
    setStartDate('2026-06-01');
    setEndDate('2026-06-30');
  };

  if (loading) return (
    <View style={styles.loaderContainer}>
      <ActivityIndicator size="large" color="#FF6B35" />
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
          <Text style={styles.welcomeText}>Profit & Loss Analysis</Text>
          <Text style={styles.welcomeSubtext}>Welcome back, Admin User</Text>
        </View>

        {/* Date Range Inputs (web/mobile compatible) */}
        <View style={styles.dateContainer}>
          <View style={styles.dateBox}>
            <Text style={styles.dateLabel}>Start Date</Text>
            <TextInput
              style={styles.dateInput}
              value={startDate}
              onChangeText={setStartDate}
              placeholder="YYYY-MM-DD"
            />
          </View>
          <View style={styles.dateBox}>
            <Text style={styles.dateLabel}>End Date</Text>
            <TextInput
              style={styles.dateInput}
              value={endDate}
              onChangeText={setEndDate}
              placeholder="YYYY-MM-DD"
            />
          </View>
        </View>

        {/* Filter/Reset Buttons */}
        <View style={styles.filterButtons}>
          <TouchableOpacity style={styles.filterBtn} onPress={filterData}>
            <Text style={styles.filterBtnText}>Filter</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.filterBtn, styles.resetBtn]} onPress={resetFilters}>
            <Text style={styles.filterBtnText}>Reset</Text>
          </TouchableOpacity>
        </View>

        {/* One-time fix button (remove after use) */}
        <TouchableOpacity
          style={{ backgroundColor: '#EF4444', marginHorizontal: 16, marginBottom: 10, padding: 8, borderRadius: 8 }}
          onPress={addCreatedAtToOrders}
        >
          <Text style={{ color: '#fff', textAlign: 'center', fontWeight: 'bold' }}>⚙️ Fix: Add CreatedAt to Existing Data</Text>
        </TouchableOpacity>

        {/* Summary Cards */}
        <View style={styles.summaryGrid}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>TOTAL INCOME</Text>
            <Text style={styles.incomeText}>Rs. {totalRevenue.toLocaleString()}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>TOTAL EXPENSES</Text>
            <Text style={styles.expenseText}>Rs. {totalExpenses.toLocaleString()}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>NET PROFIT</Text>
            <Text style={profit >= 0 ? styles.profitText : styles.lossText}>
              Rs. {profit.toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Daily Trend Chart */}
        <View style={styles.chartSection}>
          <Text style={styles.chartTitle}>Daily Expenses Trend</Text>
          {dailyData.labels.length > 0 ? (
            <LineChart
              data={{
                labels: dailyData.labels,
                datasets: [{ data: dailyData.revenue, color: () => '#FF6B35', strokeWidth: 2 }],
              }}
              width={Dimensions.get('window').width - 48}
              height={220}
              chartConfig={{
                backgroundColor: '#fff',
                backgroundGradientFrom: '#fff',
                backgroundGradientTo: '#fff',
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(255, 107, 53, ${opacity})`,
                labelColor: (opacity = 1) => `rgba(30, 42, 58, ${opacity})`,
                style: { borderRadius: 16 },
              }}
              bezier
              style={styles.chart}
            />
          ) : (
            <Text style={styles.noDataText}>No revenue data for selected period</Text>
          )}
          <Text style={styles.chartSubtext}>Daily Revenue (PKR)</Text>
        </View>
      </ScrollView>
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
  dateContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 20,
  },
  dateBox: { flex: 1, marginHorizontal: 6 },
  dateLabel: { fontSize: 14, fontWeight: '600', color: '#1E2A3A', marginBottom: 6 },
  dateInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#334155',
  },
  filterButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginHorizontal: 16,
    marginTop: 12,
    gap: 12,
  },
  filterBtn: {
    backgroundColor: '#FF6B35',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  resetBtn: { backgroundColor: '#64748B' },
  filterBtnText: { color: '#FFFFFF', fontWeight: '600' },
  summaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 20,
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryLabel: { fontSize: 12, fontWeight: '600', color: '#64748B', marginBottom: 8 },
  incomeText: { fontSize: 18, fontWeight: '800', color: '#10B981' },
  expenseText: { fontSize: 18, fontWeight: '800', color: '#EF4444' },
  profitText: { fontSize: 18, fontWeight: '800', color: '#10B981' },
  lossText: { fontSize: 18, fontWeight: '800', color: '#EF4444' },
  chartSection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 30,
    padding: 16,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  chartTitle: { fontSize: 18, fontWeight: '700', color: '#1E2A3A', marginBottom: 16 },
  chart: { borderRadius: 16, marginVertical: 8 },
  chartSubtext: { textAlign: 'center', fontSize: 12, color: '#94A3B8', marginTop: 8 },
  noDataText: { textAlign: 'center', padding: 40, color: '#94A3B8' },
});