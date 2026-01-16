import { Stack } from 'expo-router';
import { ref, set } from 'firebase/database';
import React, { useState } from 'react';
import { Alert, Button, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { database } from '../../firebaseConfig';

// --- Firebaseに送信 ---
const sendCountToFirebase = async (newCount: number) => {
  if (isNaN(newCount) || newCount < 1) {
    Alert.alert("無効な入力", "1以上の整数を入力してください。");
    return;
  }

  try {
    const countRef = ref(database, 'config/allowed_count');
    await set(countRef, newCount);

    Alert.alert("送信完了", `許容人数 ${newCount} をFirebase経由で送信しました。`);
  } catch (error) {
    console.error("Firebase Write Error:", error);
    Alert.alert("Firebaseエラー", "データの書き込みに失敗しました。ネットワークと認証情報を確認してください。");
  }
};

export default function SettingsScreen() {
  const [personLimit, setPersonLimit] = useState('1');

  const handleSave = () => {
    const count = parseInt(personLimit, 10);
    sendCountToFirebase(count);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen 
        options={{ 
          title: '許容人数設定',
          headerStyle: { backgroundColor: '#0064B4' },
          headerTintColor: 'white',
        }} 
      />
      <View style={styles.container}>
        <Text style={styles.title}>エントランス許容人数設定</Text>
        <Text style={styles.label}>同時に通過を許可する人数を入力してください。</Text>

        <TextInput
          style={styles.input}
          value={personLimit}
          onChangeText={setPersonLimit}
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
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
    padding: 25,
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 10,
    color: '#004A8F',
    textAlign: 'center',
  },
  label: {
    fontSize: 14,
    marginBottom: 30,
    color: '#555',
    textAlign: 'center',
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
    marginTop: 10,
    alignSelf: 'center',
    width: '70%',
  },
  note: {
    marginTop: 40,
    fontSize: 13,
    textAlign: 'center',
    color: '#0064B4',
  },
});
