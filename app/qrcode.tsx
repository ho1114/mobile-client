// app/qrcode.tsx
import { Ionicons } from '@expo/vector-icons';
import CryptoJS from 'crypto-js';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Header from './client/resident_item/header';

const QR_SECRET_KEY = "my-super-secret-key-that-should-be-very-long-and-random";

const generateSignature = (data: string) => {
  return CryptoJS.HmacSHA256(data, QR_SECRET_KEY).toString();
};

export default function QRCodeGeneratorScreen() {
  const [qrCodeValueSingle, setQrCodeValueSingle] = useState('');
  const [qrCodeValueMultiple, setQrCodeValueMultiple] = useState('');
  const [numberOfPeople, setNumberOfPeople] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const router = useRouter();

  const generateSinglePersonQRCode = () => {
    const data = { type: 'single', people: 1 };
    const dataString = JSON.stringify(data);
    const signature = generateSignature(dataString);
    const signedData = { payload: dataString, signature: signature };
    setQrCodeValueSingle(JSON.stringify(signedData));
  };

  const generateMultiplePeopleQRCode = () => {
    if (!numberOfPeople || parseInt(numberOfPeople) <= 0) {
      Alert.alert('エラー', '有効な人数を入力してください。');
      return;
    }
    if (/[^0-9]/.test(numberOfPeople)) {
      setErrorMessage('半角数字で入力してください');
      return;
    }
    const data = { type: 'multiple', people: parseInt(numberOfPeople) };
    const dataString = JSON.stringify(data);
    const signature = generateSignature(dataString);
    const signedData = { payload: dataString, signature: signature };
    setQrCodeValueMultiple(JSON.stringify(signedData));
    setErrorMessage('');
  };

  const handlePressQRCode = (qrValue: string) => {
    router.push({
      pathname: "/client/large_qrcode",
      params: { qrValue: qrValue },
    });
  };

  const singleSection = (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>1人用QRコード</Text>
      <TouchableOpacity style={styles.generateButtonContainer} onPress={generateSinglePersonQRCode}>
        <LinearGradient
          colors={['#1E40AF', '#3B82F6']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}
          style={styles.generateButton}
        >
          <Text style={styles.generateButtonText}>生成</Text>
          <View style={styles.iconWrapper}>
            <Ionicons name="qr-code-outline" size={20} color="#FFF" />
          </View>
        </LinearGradient>
      </TouchableOpacity>
      {qrCodeValueSingle ? (
        <TouchableOpacity style={styles.qrCodeContainer} onPress={() => handlePressQRCode(qrCodeValueSingle)}>
          <QRCode value={qrCodeValueSingle} size={200} />
        </TouchableOpacity>
      ) : null}
    </View>
  );

  const multipleSection = (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>複数人用QRコード</Text>
      <Text style={styles.label}>人数を入力してください:</Text>
      <TextInput
        style={styles.input}
        keyboardType="numeric"
        value={numberOfPeople}
        onChangeText={(text) => {
          setNumberOfPeople(text);
          if (errorMessage) setErrorMessage('');
        }}
        placeholder="例: 5"
        placeholderTextColor="#64748B"
      />
      {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
      <TouchableOpacity style={styles.generateButtonContainer} onPress={generateMultiplePeopleQRCode}>
        <LinearGradient
          colors={['#1E40AF', '#3B82F6']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}
          style={styles.generateButton}
        >
          <Text style={styles.generateButtonText}>生成</Text>
          <View style={styles.iconWrapper}>
            <Ionicons name="qr-code-outline" size={20} color="#FFF" />
          </View>
        </LinearGradient>
      </TouchableOpacity>
      {qrCodeValueMultiple ? (
        <TouchableOpacity style={styles.qrCodeContainer} onPress={() => handlePressQRCode(qrCodeValueMultiple)}>
          <QRCode value={qrCodeValueMultiple} size={200} />
        </TouchableOpacity>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.container}>
        <Header />
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          style={styles.content}
        >
          <View style={styles.gradientBackground}>
            <View style={styles.gradientBlue1} />
            <View style={styles.gradientBlue2} />
            <View style={styles.gradientIndigo} />
          </View>
          <View style={styles.contentContainer}>
            {qrCodeValueMultiple ? (
              <>
                {multipleSection}
                {singleSection}
              </>
            ) : (
              <>
                {singleSection}
                {multipleSection}
              </>
            )}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#EFF6FF'
  },
  container: {
    flex: 1,
    paddingTop: 60,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 30,
  },
  gradientBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 400,
    overflow: "hidden",
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  gradientBlue1: {
    position: "absolute",
    top: -50,
    left: -50,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "#1E40AF",
    opacity: 0.4,
  },
  gradientBlue2: {
    position: "absolute",
    top: 50,
    right: -80,
    width: 350,
    height: 350,
    borderRadius: 175,
    backgroundColor: "#3B82F6",
    opacity: 0.5,
  },
  gradientIndigo: {
    position: "absolute",
    bottom: -100,
    left: "30%",
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "#7C3AED",
    opacity: 0.45,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  section: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    padding: 24,
    marginBottom: 16,
    shadowColor: "#1E40AF",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1E40AF",
    textAlign: 'center',
    marginBottom: 20,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: "#1E40AF",
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  input: {
    height: 56,
    borderColor: 'rgba(59, 130, 246, 0.2)',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 20,
    fontSize: 16,
    backgroundColor: '#F1F5F9',
    textAlign: 'center',
    fontWeight: '600',
    color: '#1E40AF',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  errorText: {
    color: 'red',
    textAlign: 'center',
    marginBottom: 10,
    fontSize: 14,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  generateButtonContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  generateButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderRadius: 16,
  },
  generateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  iconWrapper: {
    marginLeft: 10,
  },
  qrCodeContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
});