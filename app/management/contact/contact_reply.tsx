import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from "expo-router";
import { getDatabase, push, ref, set, update } from "firebase/database";
import React, { useState } from "react";
import {
  Alert,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { app } from "../../../firebaseConfig";
import Header from '../management_item/header';
import Sidebar from '../management_item/sidebar';

export default function ContactReplyScreen() {
  const router = useRouter();
  const db = getDatabase(app);
  const { contactId, userId, title, senderLabel, message, adminId } = useLocalSearchParams<{
    contactId: string;
    userId: string;
    title: string;
    senderLabel: string;
    message: string;
    adminId: string;
  }>();

  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  const scaleAnim = new Animated.Value(1);

  const handleReply = async () => {
    if (!reply.trim()) {
      Alert.alert("入力エラー", "返信内容を入力してください。");
      return;
    }

    setSending(true);
    try {
      await update(ref(db, `contacts/${contactId}`), {
        reply,
        status: "answered",
        answeredAt: Date.now(),
      });

      const notifRef = push(ref(db, "notifications"));
      await set(notifRef, {
        userId,
        title: `お問い合わせの返信: ${title}`,
        message: `管理人からの返信があります。\n\n${reply}`,
        timestamp: Date.now(),
        read: false,
      });

      Alert.alert("送信完了", `${senderLabel} さんに返信しました。`);
      router.push({
        pathname: "/management/contact/contact_list",
        params: { adminId },
      });
    } catch (e) {
      console.error("返信エラー:", e);
      Alert.alert("エラー", "返信の送信に失敗しました。");
    } finally {
      setSending(false);
    }
  };

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 50,
      bounciness: 10,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 50,
      bounciness: 10,
    }).start();
  };

  return (
    <>
      <Header currentPageLink="contact_reply.tsx" />
      <Sidebar adminId={adminId as string} />

      <View style={styles.mainContainer}>
        <LinearGradient
          colors={['#F9FAFB', '#F3F4F6', '#E5E7EB'] as const}
          style={styles.gradientBackground}
        >
          <View style={styles.decorativeCircle1} />
          <View style={styles.decorativeCircle2} />

          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.content}>
              {/* ヘッダーセクション */}
              <View style={styles.headerSection}>
                <Ionicons name="mail" size={40} color="#8B5CF6" />
                <Text style={styles.pageTitle}>返信入力</Text>
              </View>

              {/* 元のお問い合わせカード */}
              <View style={styles.originalCard}>
                <View style={styles.originalHeader}>
                  <Ionicons name="chatbubble-ellipses" size={20} color="#8B5CF6" />
                  <Text style={styles.originalTitle}>元のお問い合わせ</Text>
                </View>

                <View style={styles.infoRow}>
                  <View style={styles.iconLabel}>
                    <Ionicons name="person" size={16} color="#8B5CF6" />
                    <Text style={styles.infoLabel}>宛先</Text>
                  </View>
                  <Text style={styles.infoValue}>{senderLabel}</Text>
                </View>

                <View style={styles.infoRow}>
                  <View style={styles.iconLabel}>
                    <Ionicons name="text" size={16} color="#8B5CF6" />
                    <Text style={styles.infoLabel}>件名</Text>
                  </View>
                  <Text style={styles.infoValue}>{title}</Text>
                </View>

                <View style={styles.messageBox}>
                  <Text style={styles.messageLabel}>お問い合わせ内容</Text>
                  <Text style={styles.messageText}>{message}</Text>
                </View>
              </View>

              {/* 返信入力フォーム */}
              <View style={styles.formCard}>
                <View style={styles.formHeader}>
                  <Ionicons name="create" size={20} color="#8B5CF6" />
                  <Text style={styles.formTitle}>返信内容を入力</Text>
                </View>

                <TextInput
                  style={styles.textArea}
                  placeholder="返信内容を入力してください"
                  placeholderTextColor="#9CA3AF"
                  multiline
                  value={reply}
                  onChangeText={setReply}
                  editable={!sending}
                />

                <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={handleReply}
                    onPressIn={handlePressIn}
                    onPressOut={handlePressOut}
                    disabled={sending}
                  >
                    <LinearGradient
                      colors={sending ? ['#9CA3AF', '#D1D5DB'] as const : ['#8B5CF6', '#A78BFA'] as const}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.button}
                    >
                      <Ionicons name="send" size={24} color="#fff" />
                      <Text style={styles.buttonText}>
                        {sending ? "送信中..." : "返信を送信"}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </Animated.View>

                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => router.back()}
                  disabled={sending}
                >
                  <Text style={styles.cancelButtonText}>キャンセル</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </LinearGradient>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    marginTop: 60,
    marginLeft: 240,
  },
  gradientBackground: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  decorativeCircle1: {
    position: 'absolute',
    top: -100,
    right: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
  },
  decorativeCircle2: {
    position: 'absolute',
    bottom: -150,
    left: -100,
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: 'rgba(167, 139, 250, 0.08)',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  content: {
    flex: 1,
    padding: 30,
    zIndex: 1,
  },
  headerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
    justifyContent: 'center',
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#4B5563',
    marginLeft: 12,
    letterSpacing: 0.5,
  },
  originalCard: {
    backgroundColor: 'rgba(139, 92, 246, 0.05)',
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  originalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(139, 92, 246, 0.15)',
  },
  originalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#8B5CF6',
    marginLeft: 8,
  },
  infoRow: {
    marginBottom: 16,
  },
  iconLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 6,
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  infoValue: {
    fontSize: 15,
    color: '#374151',
    fontWeight: '600',
    marginLeft: 22,
  },
  messageBox: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.15)',
  },
  messageLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#8B5CF6',
    marginBottom: 8,
  },
  messageText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  formCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    padding: 28,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#8B5CF6',
    marginLeft: 8,
  },
  textArea: {
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    backgroundColor: '#F9FAFB',
    color: '#374151',
    height: 180,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 10,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonText: {
    color: 'white',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  cancelButton: {
    marginTop: 16,
    padding: 16,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#6B7280',
    fontSize: 15,
    fontWeight: '600',
  },
});