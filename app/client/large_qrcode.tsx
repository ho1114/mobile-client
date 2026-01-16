import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Platform, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Header from './resident_item/header';

export default function LargeQRCodeScreen() {
  const { qrValue } = useLocalSearchParams();
  const router = useRouter();

  if (!qrValue) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.container}>
          <Header />
          <View style={styles.content}>
            <View style={styles.errorCard}>
              <Ionicons name="alert-circle-outline" size={60} color="#1E40AF" />
              <Text style={styles.errorText}>QRコードの値が見つかりません。</Text>
              <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                <Text style={styles.backText}>戻る</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.container}>
        <Header />
        <View style={styles.content}>
          <View style={styles.gradientBackground}>
            <View style={styles.gradientBlue1} />
            <View style={styles.gradientBlue2} />
            <View style={styles.gradientIndigo} />
          </View>
          
          <View style={styles.contentContainer}>
            <View style={styles.qrCard}>
              <Text style={styles.title}>QRコード</Text>
              <View style={styles.qrCodeContainer}>
                <QRCode value={qrValue as string} size={300} />
              </View>
              <Text style={styles.qrCodeLabel}>このQRコードをスキャンしてください</Text>
            </View>
          </View>
        </View>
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
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  qrCard: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    padding: 24,
    shadowColor: "#1E40AF",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1E40AF",
    textAlign: 'center',
    marginBottom: 20,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  qrCodeContainer: {
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  qrCodeLabel: {
    marginTop: 20,
    fontSize: 16,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  errorCard: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    padding: 40,
    shadowColor: "#1E40AF",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 18,
    color: '#1E40AF',
    marginTop: 20,
    marginBottom: 20,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  backButton: {
    backgroundColor: '#1E40AF',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  backText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
});