import { realtimeDb } from '../../firebaseConfig';
import { ref, push, set } from 'firebase/database';

// Generate a unique order ID
export const placeOrder = async (userId, userEmail, cartItems, totalAmount, customerDetails, paymentMethod) => {
  console.log("placeOrder called with:", { userId, userEmail, cartItems, totalAmount, customerDetails, paymentMethod });
  try {
    const ordersRef = ref(realtimeDb, 'orders');
    console.log("Got orders reference");
    const newOrderRef = push(ordersRef);
    console.log("New order reference created:", newOrderRef.key);
    
    const orderData = {
      orderId: newOrderRef.key,
      userId: userId,
      userEmail: userEmail,
      items: cartItems.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity
      })),
      totalAmount: totalAmount,
      customerName: customerDetails.name,
      customerPhone: customerDetails.phone,
      customerAddress: customerDetails.address,
      paymentMethod: paymentMethod,
      paymentStatus: paymentMethod === 'Cash' ? 'Pending' : 'Paid',
      orderStatus: 'Pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    console.log("Order data:", orderData);
    
    await set(newOrderRef, orderData);
    console.log("Order saved successfully");
    return { success: true, orderId: newOrderRef.key };
  } catch (error) {
    console.error("Error in placeOrder:", error);
    return { success: false, error: error.message };
  }
};