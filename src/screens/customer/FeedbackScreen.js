import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { realtimeDb } from '../../../firebaseConfig';
import { ref, push, set } from 'firebase/database';
import { useAuth } from '../../context/AuthContext';

export default function FeedbackScreen() {
  const { user } = useAuth();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const submitFeedback = async () => {
    const newRef = push(ref(realtimeDb, 'feedback'));
    await set(newRef, { userId: user.uid, rating, comment, date: new Date().toISOString() });
    Alert.alert('Thank you!', 'Your feedback has been recorded.');
    setComment('');
  };

  return (
    <View style={{ padding: 20 }}>
      <Text style={{ fontSize: 24 }}>Rate us</Text>
      <TextInput placeholder="Your feedback" value={comment} onChangeText={setComment} multiline style={{ borderWidth: 1, padding: 10, marginVertical: 10, minHeight: 100 }} />
      <TouchableOpacity onPress={submitFeedback} style={{ backgroundColor: '#FF6B35', padding: 12, borderRadius: 8 }}><Text style={{ color: '#fff', textAlign: 'center' }}>Submit Feedback</Text></TouchableOpacity>
    </View>
  );
}