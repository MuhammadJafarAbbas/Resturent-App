import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, SafeAreaView } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { realtimeDb } from '../../../firebaseConfig';
import { ref, onValue } from 'firebase/database';
import { TabActions } from '@react-navigation/native';

export default function AdminDashboardScreen({ navigation }) {
  const { user, logout, userRole } = useAuth();
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    revenue: 0,
    totalCustomers: 0,
    staffMembers: 0,
    avgOrderValue: 0,
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log("AdminDashboardScreen - userRole:", userRole);
  }, [userRole]);

  useEffect(() => {
    const ordersRef = ref(realtimeDb, 'orders');
    const usersRef = ref(realtimeDb, 'users');

    const unsubscribeOrders = onValue(ordersRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const ordersList = Object.keys(data).map(key => ({ id: key, ...data[key] }));
        
        let totalRevenue = 0;
        let pendingCount = 0;
        const uniqueCustomers = new Set();
        
        ordersList.forEach(order => {
          totalRevenue += order.totalAmount || 0;
          if (order.orderStatus === 'Pending') pendingCount++;
          if (order.customerName) uniqueCustomers.add(order.customerName);
        });
        
        const sorted = [...ordersList].sort((a, b) => {
          return (b.orderNumber || b.createdAt || b.id) - (a.orderNumber || a.createdAt || a.id);
        });
        const recent = sorted.slice(0, 5);
        setRecentOrders(recent);
        
        setStats(prev => ({
          ...prev,
          totalOrders: ordersList.length,
          pendingOrders: pendingCount,
          revenue: totalRevenue,
          totalCustomers: uniqueCustomers.size,
          avgOrderValue: ordersList.length ? (totalRevenue / ordersList.length).toFixed(0) : 0,
        }));
      } else {
        setRecentOrders([]);
        setStats({
          totalOrders: 0,
          pendingOrders: 0,
          revenue: 0,
          totalCustomers: 0,
          staffMembers: 0,
          avgOrderValue: 0,
        });
      }
      setLoading(false);
    });

    const unsubscribeUsers = onValue(usersRef, (snapshot) => {
      if (snapshot.exists()) {
        const usersData = snapshot.val();
        const staffCount = Object.values(usersData).filter(u => u.role === 'staff').length;
        setStats(prev => ({ ...prev, staffMembers: staffCount }));
      }
    });

    return () => {
      unsubscribeOrders();
      unsubscribeUsers();
    };
  }, []);

  const goToOrders = () => {
    const jumpToOrders = TabActions.jumpTo('Orders');
    navigation.dispatch(jumpToOrders);
  };

  const goToMenu = () => {
    const jumpToMenu = TabActions.jumpTo('Menu');
    navigation.dispatch(jumpToMenu);
  };

  if (loading) return <ActivityIndicator size="large" color="#FF6B35" />;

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
          <Text style={styles.welcomeText}>Welcome back, Admin User</Text>
          <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        {/* 6 Stat Cards Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>TOTAL ORDERS</Text>
            <Text style={styles.statNumber}>{stats.totalOrders}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>PENDING ORDERS</Text>
            <Text style={styles.statNumber}>{stats.pendingOrders}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>REVENUE (PKR)</Text>
            <Text style={styles.statNumber}>Rs {stats.revenue}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>TOTAL CUSTOMERS</Text>
            <Text style={styles.statNumber}>{stats.totalCustomers}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>STAFF MEMBERS</Text>
            <Text style={styles.statNumber}>{stats.staffMembers}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>AVERAGE ORDER VALUE</Text>
            <Text style={styles.statNumber}>Rs {stats.avgOrderValue}</Text>
          </View>
        </View>

        {/* Recent Orders Table */}
        <View style={styles.recentSection}>
          <Text style={styles.sectionTitle}>Recent Orders</Text>
          
          <View style={styles.tableHeader}>
            <Text style={[styles.col, styles.colOrder]}>Order #</Text>
            <Text style={[styles.col, styles.colCustomer]}>Customer</Text>
            <Text style={[styles.col, styles.colTotal]}>Total</Text>
            <Text style={[styles.col, styles.colStatus]}>Status</Text>
            <Text style={[styles.col, styles.colDate]}>Date</Text>
            <Text style={[styles.col, styles.colAction]}>Action</Text>
          </View>

          {recentOrders.length === 0 ? (
            <Text style={styles.noOrders}>No orders yet</Text>
          ) : (
            recentOrders.map((order) => (
              <View key={order.id} style={styles.tableRow}>
                <Text style={[styles.col, styles.colOrder]}>#{order.orderNumber || order.id.slice(-3)}</Text>
                <Text style={[styles.col, styles.colCustomer]}>{order.customerName || 'Guest'}</Text>
                <Text style={[styles.col, styles.colTotal]}>Rs {order.totalAmount || 0}</Text>
                <Text style={[
                  styles.col, 
                  styles.colStatus, 
                  order.orderStatus === 'Pending' ? styles.statusPending : styles.statusReady
                ]}>
                  {order.orderStatus || 'Pending'}
                </Text>
                <Text style={[styles.col, styles.colDate]}>{order.createdAt || order.date || 'Just now'}</Text>
                <TouchableOpacity onPress={() => goToOrders()}>
                  <Text style={[styles.col, styles.colAction, styles.actionLink]}>View</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        {/* Optional Manage Buttons – remove if not needed */}
        <View style={styles.manageButtons}>
          <TouchableOpacity style={[styles.manageBtn, styles.manageBtnPrimary]} onPress={goToOrders}>
            <Text style={styles.manageBtnText}>Manage Orders →</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.manageBtn, styles.manageBtnSecondary]} onPress={goToMenu}>
            <Text style={styles.manageBtnText}>Manage Menu →</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F4F6F9',
  },
  container: {
    flex: 1,
    backgroundColor: '#F4F6F9',
  },
  header: {
    backgroundColor: '#1E2A3A',
    paddingTop: 20,
    paddingBottom: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#CCD6E0',
    marginTop: 6,
    fontWeight: '500',
  },
  welcomeCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: -20,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
  },
  welcomeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E2A3A',
  },
  logoutBtn: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  logoutText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 24,
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    width: '31.5%',
    marginBottom: 16,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FF6B35',
    marginTop: 8,
  },
  recentSection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 8,
    padding: 16,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E2A3A',
    marginBottom: 16,
    letterSpacing: -0.3,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginBottom: 8,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    alignItems: 'center',
  },
  col: {
    fontSize: 12,
    color: '#334155',
  },
  colOrder: { width: '12%', fontWeight: '700', color: '#0F172A' },
  colCustomer: { width: '20%', fontWeight: '500' },
  colTotal: { width: '15%', fontWeight: '600', color: '#0F172A' },
  colStatus: { width: '18%' },
  colDate: { width: '20%', fontSize: 11, color: '#64748B' },
  colAction: { width: '15%', textAlign: 'center' },
  statusPending: {
    color: '#F97316',
    fontWeight: '700',
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 20,
    textAlign: 'center',
    overflow: 'hidden',
  },
  statusReady: {
    color: '#10B981',
    fontWeight: '700',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 20,
    textAlign: 'center',
    overflow: 'hidden',
  },
  actionLink: {
    color: '#3B82F6',
    fontWeight: '600',
  },
  noOrders: {
    textAlign: 'center',
    padding: 32,
    color: '#94A3B8',
    fontSize: 14,
  },
  manageButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginVertical: 24,
    gap: 12,
  },
  manageBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    elevation: 2,
  },
  manageBtnPrimary: {
    backgroundColor: '#FF6B35',
  },
  manageBtnSecondary: {
    backgroundColor: '#3B82F6',
  },
  manageBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});