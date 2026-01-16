import { Stack } from 'expo-router';
import { ref, set } from 'firebase/database';
import React, { useState } from 'react';
import { Alert, Button, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { database } from '../firebaseConfig';

// --- 設定パス ---
const DB_PATH_COUNT = 'config/allowed_count'; 

// --- コア送信ロジック (Firebaseへの書き込み) ---
const sendCountToFirebase = async (newCount: number) => {
  if (isNaN(newCount) || newCount < 1) {
    Alert.alert("無効な入力", "1以上の整数を入力してください。");
    return;
  }
  
  const payload = newCount;
  
  try {
    const countRef = ref(database, DB_PATH_COUNT);
    await set(countRef, payload); 

    Alert.alert("送信完了", `許容人数 ${newCount} をFirebase経由でシステムに送信しました。`);
    
  } catch (error) {
    console.error("Firebase Write Error:", error);
    Alert.alert("Firebaseエラー", "データの書き込みに失敗しました。認証情報とネットワークを確認してください。");
  }
};

// --- 設定画面コンポーネント ---
export default function SettingsScreen() {
  const [personLimit, setPersonLimit] = useState('1'); 

  const handleSave = () => {
    const count = parseInt(personLimit, 10);
    sendCountToFirebase(count);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ title: '人数設定' }} /> 
      <View style={styles.container}>
        <Text style={styles.title}>エントランス許容人数設定</Text>
        <Text style={styles.label}>同時に通過を許可する人数を入力してください。</Text>
        
        <TextInput
          style={styles.input}
          onChangeText={setPersonLimit}
          value={personLimit}
          keyboardType="numeric"
          placeholder="1人"
          placeholderTextColor="#B0B0B0"
        />
        
        <View style={styles.buttonContainer}>
          <Button 
            title="設定をシステムに送信" 
            onPress={handleSave} 
            color="#0064B4"
          />
        </View>
        <Text style={styles.note}>
            この操作はインターネット経由で即時反映されます。
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0064B4',
  },
  container: {
    flex: 1,
    padding: 25,
    backgroundColor: 'white',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: 0,
    justifyContent: 'center',
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 10,
    textAlign: 'left',
    color: '#004A8F',
  },
  label: {
    fontSize: 14,
    marginBottom: 30,
    color: '#555',
  },
  input: {
    height: 60,
    borderColor: '#0064B4',
    borderWidth: 2,
    paddingHorizontal: 15,
    marginBottom: 30,
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    textAlign: 'center',
    fontSize: 32,
    fontWeight: 'bold',
    color: '#000',
  },
  buttonContainer: {
    marginTop: 20,
  },
  note: {
    marginTop: 40,
    fontSize: 13,
    textAlign: 'center',
    color: '#0064B4',
  },
});
