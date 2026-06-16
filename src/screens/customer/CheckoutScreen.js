import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { realtimeDb } from '../../../firebaseConfig';
import { ref, push, set } from 'firebase/database';

export default function CheckoutScreen({ navigation }) {
  const { user } = useAuth();
  const { cartItems, totalAmount, clearCart } = useCart();
  const [loading, setLoading] = useState(false);
  const [customerDetails, setCustomerDetails] = useState({ name: '', phone: '', address: '' });
  const [paymentMethod, setPaymentMethod] = useState('Cash');

  const saveOrderToFirebase = async () => {
    try {
      console.log(">>> saveOrderToFirebase STARTED");
      if (!user) throw new Error("No user logged in");
      console.log("User UID:", user.uid);
      if (cartItems.length === 0) throw new Error("Cart is empty");

      const ordersRef = ref(realtimeDb, 'orders');
      const newOrderRef = push(ordersRef);
      const orderData = {
        orderId: newOrderRef.key,
        userId: user.uid,
        userEmail: user.email,
        items: cartItems.map(item => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity
        })),
        totalAmount,
        customerName: customerDetails.name,
        customerPhone: customerDetails.phone,
        customerAddress: customerDetails.address,
        paymentMethod,
        paymentStatus: paymentMethod === 'Cash' ? 'Pending' : 'Paid',
        orderStatus: 'Pending',
        createdAt: new Date().toISOString()
      };
      await set(newOrderRef, orderData);
      console.log(">>> ORDER SAVED SUCCESSFULLY", newOrderRef.key);
      return { success: true, orderId: newOrderRef.key };
    } catch (error) {
      console.error(">>> SAVE ERROR:", error);
      return { success: false, error: error.message };
    }
  };

  const handlePlaceOrder = async () => {
    console.log(">>> handlePlaceOrder CALLED");
    if (!customerDetails.name.trim() || !customerDetails.phone.trim() || !customerDetails.address.trim()) {
      window.alert('Please fill all delivery details');
      return;
    }
    if (cartItems.length === 0) {
      window.alert('Cart is empty');
      return;
    }
    setLoading(true);
    const result = await saveOrderToFirebase();
    if (result.success) {
      window.alert(`✅ Order Placed!\nOrder #${result.orderId}\nTotal: Rs. ${totalAmount}`);
      clearCart();
      navigation.navigate('Home');
    } else {
      window.alert(`❌ Error: ${result.error}\nCheck console for details.`);
    }
    setLoading(false);
  };

  // ---- UI (same as before but with a small tweak: button text) ----
  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Checkout</Text>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Delivery Details</Text>
        <TextInput style={styles.input} placeholder="Full Name" value={customerDetails.name} onChangeText={t => setCustomerDetails({...customerDetails, name: t})} />
        <TextInput style={styles.input} placeholder="Phone Number" value={customerDetails.phone} onChangeText={t => setCustomerDetails({...customerDetails, phone: t})} keyboardType="phone-pad" />
        <TextInput style={[styles.input, styles.textArea]} placeholder="Delivery Address" value={customerDetails.address} onChangeText={t => setCustomerDetails({...customerDetails, address: t})} multiline numberOfLines={3} />
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Payment Method</Text>
        <View style={styles.paymentOptions}>
          <TouchableOpacity style={[styles.paymentOption, paymentMethod === 'Cash' && styles.paymentOptionSelected]} onPress={() => setPaymentMethod('Cash')}><Text>💵 Cash on Delivery</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.paymentOption, paymentMethod === 'JazzCash' && styles.paymentOptionSelected]} onPress={() => setPaymentMethod('JazzCash')}><Text>📱 JazzCash</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.paymentOption, paymentMethod === 'EasyPaisa' && styles.paymentOptionSelected]} onPress={() => setPaymentMethod('EasyPaisa')}><Text>📱 EasyPaisa</Text></TouchableOpacity>
        </View>
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Order Summary</Text>
        {cartItems.map(item => (
          <View key={item.id} style={styles.summaryItem}>
            <Text>{item.name} x{item.quantity}</Text>
            <Text>Rs. {item.price * item.quantity}</Text>
          </View>
        ))}
        <View style={styles.totalRow}><Text style={styles.totalText}>Total:</Text><Text style={styles.totalAmount}>Rs. {totalAmount}</Text></View>
      </View>
      <TouchableOpacity style={styles.placeOrderBtn} onPress={handlePlaceOrder} disabled={loading}>
        <Text>{loading ? 'Placing Order...' : 'Place Order'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 15, backgroundColor: '#fff' },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
  section: { marginBottom: 20, backgroundColor: '#f9f9f9', padding: 15, borderRadius: 10 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 10, borderRadius: 8, marginBottom: 10, backgroundColor: '#fff' },
  textArea: { height: 80, textAlignVertical: 'top' },
  paymentOptions: { flexDirection: 'row', justifyContent: 'space-around' },
  paymentOption: { padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff', minWidth: 100, alignItems: 'center' },
  paymentOptionSelected: { borderColor: '#FF6B35', backgroundColor: '#FFE0D6' },
  summaryItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eee' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 15, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#ddd' },
  totalText: { fontSize: 18, fontWeight: 'bold' },
  totalAmount: { fontSize: 20, fontWeight: 'bold', color: '#FF6B35' },
  placeOrderBtn: { backgroundColor: '#FF6B35', padding: 15, borderRadius: 10, alignItems: 'center', marginBottom: 30 },
});