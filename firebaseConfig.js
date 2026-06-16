import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyB-ETxXkL46ShKGqD3BxgKjPlAI9_ypVOo",
  authDomain: "visakh-restaurant-59207.firebaseapp.com",
  projectId: "visakh-restaurant-59207",
  storageBucket: "visakh-restaurant-59207.firebasestorage.app",
  messagingSenderId: "415088969837",
  appId: "1:415088969837:web:ba1c41e800bbabba885764",
  measurementId: "G-PW3H2QQKW9",
  databaseURL: "https://visakh-restaurant-59207-default-rtdb.firebaseio.com"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const realtimeDb = getDatabase(app);

export { auth, realtimeDb };