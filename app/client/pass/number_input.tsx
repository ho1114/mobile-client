// app/client/pass/number_input.tsx
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useRouter } from 'expo-router';
import { getDatabase, ref, set } from 'firebase/database';
import React, { useState } from 'react';
import {
    ActivityIndicator,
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
import { app } from '../../../firebaseConfig';
import { getUserSession } from '../../userSession';
import Header from '../resident_item/header';

export default function NumberInputScreen() {
  const [numberOfPeople, setNumberOfPeople] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const router = useRouter();
  const db = getDatabase(app);

  const registerDeliveryPass = async () => {
    if (!numberOfPeople || parseInt(numberOfPeople) <= 0) {
      Alert.alert('エラー', '有効な人数を入力してください。');
      return;
    }

    setIsLoading(true);
    setIsSuccess(false);

    try {
      const session = await getUserSession();
      if (!session || !session.userId) {
        Alert.alert('エラー', 'ユーザーセッションが見つかりません。');
        setIsLoading(false);
        return;
      }

      const { userId } = session;
      const timestamp = Date.now();
      const passId = `pass_${userId}_${timestamp}`;

      const passData = {
        userId: userId,
        numberOfPeople: parseInt(numberOfPeople),
        createdAt: timestamp,
        expiresAt: timestamp + 10 * 60 * 1000,
        status: 'active',
      };

      await set(ref(db, `deliveryPass/${passId}`), passData);

      setIsSuccess(true);
      Alert.alert(
        '登録完了',
        `${numberOfPeople}人の入場を許可しました。\n有効期限: 10分間`,
        [{ text: 'OK', onPress: () => { setNumberOfPeople(''); setIsSuccess(false); } }]
      );
    } catch (error) {
      console.error('入場許可登録エラー:', error);
      Alert.alert('エラー', '入場許可の登録に失敗しました。');
    } finally {
      setIsLoading(false);
    }
  };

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
            <View style={styles.headerCard}>
              <Text style={styles.pageTitle}>宅配など入場用</Text>
              <Text style={styles.description}>
                宅配業者や友人など、来訪者の人数を入力して送信すると、{'\n'}
                エントランスでの入場が許可されます。
              </Text>
            </View>

            <View style={styles.inputCard}>
              <Text style={styles.label}>入場予定人数:</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={numberOfPeople}
                onChangeText={setNumberOfPeople}
                placeholder="例: 1"
                placeholderTextColor="#64748B"
                editable={!isLoading}
              />

              <TouchableOpacity
                style={styles.submitButtonContainer}
                onPress={registerDeliveryPass}
                disabled={isLoading}
              >
                <LinearGradient
                  colors={isLoading ? ['#94A3B8', '#CBD5E1'] : ['#1E40AF', '#3B82F6']}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 0}}
                  style={styles.submitButton}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Text style={styles.submitButtonText}>入場を許可する</Text>
                      <Ionicons name="checkmark-circle-outline" size={20} color="#FFF" style={{ marginLeft: 10 }} />
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {isSuccess && (
              <View style={styles.successCard}>
                <Ionicons name="checkmark-circle" size={60} color="#40b910ff" />
                <Text style={styles.successText}>入場許可を登録しました</Text>
                <Text style={styles.successSubText}>来訪者はエントランスで入場できます</Text>
              </View>
            )}

            <View style={styles.infoCard}>
              <Ionicons name="information-circle-outline" size={24} color="#3B82F6" />
              <View style={styles.infoTextContainer}>
                <Text style={styles.infoText}>
                  有効期限は登録から10分間です。{'\n'}
                  時間内にエントランスで入場してください。
                </Text>
              </View>
            </View>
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
  headerCard: {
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
  pageTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1E40AF",
    textAlign: 'center',
    marginBottom: 12,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  description: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 22,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  inputCard: {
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
  label: {
    fontSize: 16,
    fontWeight: '700',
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
    fontSize: 20,
    backgroundColor: '#F1F5F9',
    textAlign: 'center',
    fontWeight: '600',
    color: '#1E40AF',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  submitButtonContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  submitButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderRadius: 16,
    minHeight: 56,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  successCard: {
    backgroundColor: "rgba(106, 185, 16, 0.1)",
    borderRadius: 24,
    padding: 24,
    marginBottom: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(36, 185, 16, 0.3)',
  },
  successText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E40AF',
    marginTop: 15,
    marginBottom: 5,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  successSubText: {
    fontSize: 14,
    color: '#475569',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: "rgba(59, 130, 246, 0.1)",
    borderRadius: 16,
    padding: 20,
    alignItems: 'flex-start',
    borderWidth: 2,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  infoTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#1E40AF',
    lineHeight: 20,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
});