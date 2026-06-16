import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { realtimeDb } from '../../../firebaseConfig';
import { ref, onValue } from 'firebase/database';
import Icon from 'react-native-vector-icons/MaterialIcons';

export default function OrderHistoryScreen() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const ordersRef = ref(realtimeDb, 'orders');
    const unsubscribe = onValue(ordersRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const allOrders = Object.keys(data).map(key => ({ id: key, ...data[key] }));
        const userOrders = allOrders.filter(order => order.userId === user.uid);
        userOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setOrders(userOrders);
      } else {
        setOrders([]);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return '#FFA500';
      case 'Confirmed': return '#2196F3';
      case 'Preparing': return '#FF9800';
      case 'Ready': return '#4CAF50';
      case 'Completed': return '#8BC34A';
      default: return '#999';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Pending': return 'pending';
      case 'Confirmed': return 'check-circle';
      case 'Preparing': return 'kitchen';
      case 'Ready': return 'local-shipping';
      case 'Completed': return 'done-all';
      default: return 'help';
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) return <ActivityIndicator size="large" color="#FF6B35" style={{ marginTop: 50 }} />;

  if (orders.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Icon name="receipt-long" size={80} color="#ddd" />
        <Text style={styles.emptyText}>No orders yet 🍕</Text>
        <Text style={styles.emptySubText}>Place an order to see it here</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Order History</Text>
      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.orderCard}>
            {/* Order Header */}
            <View style={styles.orderHeader}>
              <View style={styles.orderIdContainer}>
                <Icon name="receipt" size={20} color="#FF6B35" />
                <Text style={styles.orderId}> Order #{item.orderId?.slice(-8)}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.orderStatus) }]}>
                <Icon name={getStatusIcon(item.orderStatus)} size={14} color="#fff" />
                <Text style={styles.statusText}>{item.orderStatus}</Text>
              </View>
            </View>

            {/* Customer Info */}
            <View style={styles.infoRow}>
              <Icon name="person" size={16} color="#888" />
              <Text style={styles.customerName}>{item.customerName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Icon name="calendar-today" size={16} color="#888" />
              <Text style={styles.orderDate}>{formatDate(item.createdAt)}</Text>
            </View>

            {/* Items List */}
            <View style={styles.itemsContainer}>
              {item.items.map((ci, idx) => (
                <View key={idx} style={styles.itemRow}>
                  <Text style={styles.itemName}>{ci.name}</Text>
                  <Text style={styles.itemQty}>x{ci.quantity}</Text>
                  <Text style={styles.itemPrice}>Rs. {ci.price * ci.quantity}</Text>
                </View>
              ))}
            </View>

            {/* Footer */}
            <View style={styles.orderFooter}>
              <View style={styles.paymentRow}>
                <Icon name="payment" size={16} color="#888" />
                <Text style={styles.paymentMethod}>{item.paymentMethod}</Text>
              </View>
              <Text style={styles.totalText}>Rs. {item.totalAmount}</Text>
            </View>
          </View>
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  listContent: {
    paddingBottom: 20,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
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
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  orderIdContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#fff',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  customerName: {
    fontSize: 14,
    color: '#555',
    fontWeight: '500',
  },
  orderDate: {
    fontSize: 14,
    color: '#777',
  },
  itemsContainer: {
    marginVertical: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemName: {
    fontSize: 14,
    color: '#333',
    flex: 2,
  },
  itemQty: {
    fontSize: 14,
    color: '#666',
    marginHorizontal: 8,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FF6B35',
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  paymentMethod: {
    fontSize: 12,
    color: '#888',
  },
  totalText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF6B35',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#aaa',
    marginTop: 16,
  },
  emptySubText: {
    fontSize: 14,
    color: '#bbb',
    marginTop: 8,
  },
});