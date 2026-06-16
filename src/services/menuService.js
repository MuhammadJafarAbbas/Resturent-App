import { realtimeDb } from '../../firebaseConfig'; // Correct import path
import { ref, get } from 'firebase/database';

export const fetchMenuItems = async () => {
  try {
    // Reference to the 'menu_items' node in your Realtime Database
    const menuRef = ref(realtimeDb, 'menu_items');
    const snapshot = await get(menuRef);
    if (snapshot.exists()) {
      const data = snapshot.val();
      // Convert the object into an array for easier rendering
      const items = Object.keys(data).map(key => ({
        id: key,
        ...data[key]
      }));
      // Filter items that are marked as available
      return items.filter(item => item.isAvailable !== false);
    }
    return [];
  } catch (error) {
    console.error('Error fetching menu:', error);
    return [];
  }
};