import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, SafeAreaView } from 'react-native';
import { realtimeDb } from '../../../firebaseConfig';
import { ref, onValue, update } from 'firebase/database';

export default function OrderManagementScreen() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ordersRef = ref(realtimeDb, 'orders');
    const unsubscribe = onValue(ordersRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const ordersList = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        ordersList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setOrders(ordersList);
      } else {
        setOrders([]);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const updateOrderStatus = async (orderId, currentStatus) => {
    const statusFlow = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Completed'];
    const currentIndex = statusFlow.indexOf(currentStatus);
    if (currentIndex === statusFlow.length - 1) {
      window.alert('Order already completed');
      return;
    }
    const nextStatus = statusFlow[currentIndex + 1];
    const userConfirmed = window.confirm(`Change order status from "${currentStatus}" to "${nextStatus}"?`);
    if (!userConfirmed) return;

    try {
      const orderRef = ref(realtimeDb, `orders/${orderId}`);
      await update(orderRef, { orderStatus: nextStatus, updatedAt: new Date().toISOString() });
      window.alert(`✅ Order status updated to ${nextStatus}`);
    } catch (error) {
      console.error("Update error:", error);
      window.alert(`❌ Error: ${error.message}`);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return '#F97316';
      case 'Confirmed': return '#3B82F6';
      case 'Preparing': return '#F59E0B';
      case 'Ready': return '#10B981';
      case 'Completed': return '#6B7280';
      default: return '#9CA3AF';
    }
  };

  const getStatusBg = (status) => {
    switch (status) {
      case 'Pending': return '#FFF7ED';
      case 'Confirmed': return '#EFF6FF';
      case 'Preparing': return '#FFFBEB';
      case 'Ready': return '#ECFDF5';
      case 'Completed': return '#F3F4F6';
      default: return '#F9FAFB';
    }
  };

  const renderOrderItem = ({ item }) => (
    <TouchableOpacity style={styles.orderCard} onPress={() => updateOrderStatus(item.id, item.orderStatus)} activeOpacity={0.7}>
      <View style={styles.orderHeader}>
        <Text style={styles.orderId}>Order #{item.orderId}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusBg(item.orderStatus) }]}>
          <Text style={[styles.orderStatus, { color: getStatusColor(item.orderStatus) }]}>
            {item.orderStatus}
          </Text>
        </View>
      </View>
      <Text style={styles.customerName}>👤 {item.customerName}</Text>
      <Text style={styles.customerContact}>📞 {item.customerPhone}</Text>
      <Text style={styles.customerAddress}>📍 {item.customerAddress}</Text>
      <Text style={styles.orderDate}>{new Date(item.createdAt).toLocaleString()}</Text>
      <View style={styles.itemsContainer}>
        {item.items.map((cartItem, idx) => (
          <Text key={idx} style={styles.itemText}>• {cartItem.name} x{cartItem.quantity} = Rs. {cartItem.price * cartItem.quantity}</Text>
        ))}
      </View>
      <View style={styles.footer}>
        <Text style={styles.total}>Total: Rs. {item.totalAmount}</Text>
        <Text style={styles.payment}>💳 {item.paymentMethod}</Text>
      </View>
      <Text style={styles.tapHint}>Tap to update status →</Text>
    </TouchableOpacity>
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
          <Text style={styles.headerTitle}>Order Management</Text>
          <Text style={styles.headerSubtitle}>{orders.length} Total Orders</Text>
        </View>
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          renderItem={renderOrderItem}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />
      </View>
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
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    fontSize: 28,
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
  listContent: {
    padding: 16,
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 3,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 8,
  },
  orderId: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E2A3A',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  orderStatus: {
    fontSize: 12,
    fontWeight: '700',
  },
  customerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 4,
  },
  customerContact: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 2,
  },
  customerAddress: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 2,
  },
  orderDate: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 12,
  },
  itemsContainer: {
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 12,
    marginVertical: 8,
  },
  itemText: {
    fontSize: 13,
    color: '#475569',
    marginBottom: 4,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  total: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FF6B35',
  },
  payment: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  tapHint: {
    fontSize: 11,
    color: '#9CA3AF',
    textAlign: 'right',
    marginTop: 10,
  },
});