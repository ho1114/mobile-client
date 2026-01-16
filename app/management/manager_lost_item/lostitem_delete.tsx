import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from "expo-router";
import { ref, remove } from "firebase/database";
import React from "react";
import { Alert, Animated, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { db } from "../../../firebaseConfig";
import Header from "../management_item/header";
import Sidebar from "../management_item/sidebar";

// アニメーション付きボタン
const AnimatedButton: React.FC<{
  onPress: () => void;
  label: string;
  colors: readonly [string, string];
  icon: string;
}> = ({ onPress, label, colors, icon }) => {
  const scaleAnim = new Animated.Value(1);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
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
    <Animated.View style={[styles.buttonWrapper, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <LinearGradient
          colors={colors as any}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.button}
        >
          <Ionicons name={icon as any} size={24} color="#fff" />
          <Text style={styles.buttonText}>{label}</Text>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

export default function LostItemDelete() {
  const router = useRouter();
  const { id, name, adminId } = useLocalSearchParams<{ id: string; name: string; adminId: string }>();

  const handleDelete = async () => {
    try {
      const itemRef = ref(db, `lost_items/${id}`);
      await remove(itemRef);
      router.push({
        pathname: "/management/manager_lost_item/lostitem_delete_result",
        params: { name, adminId },
      });
    } catch (error) {
      console.error("削除エラー:", error);
      Alert.alert("エラー", "削除中に問題が発生しました。");
    }
  };

  return (
    <>
      <Header currentPageLink="lostitem_delete.tsx" />
      <Sidebar adminId={adminId as string} />

      <View style={styles.mainContainer}>
        <LinearGradient
          colors={['#F9FAFB', '#F3F4F6', '#E5E7EB'] as const}
          style={styles.gradientBackground}
        >
          <View style={styles.decorativeCircle1} />
          <View style={styles.decorativeCircle2} />

          <View style={styles.content}>
            <View style={styles.iconContainer}>
              <View style={styles.warningCircle}>
                <Ionicons name="warning-outline" size={60} color="#EF4444" />
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.title}>落とし物削除確認</Text>
              <Text style={styles.message}>
                以下の落とし物を本当に削除しますか？{'\n'}
                この操作は元に戻せません。
              </Text>

              <View style={styles.itemBox}>
                <Ionicons name="briefcase-outline" size={32} color="#8B5CF6" />
                <Text style={styles.itemName}>{name}</Text>
              </View>

              <View style={styles.buttonContainer}>
                <AnimatedButton
                  onPress={() => router.back()}
                  label="キャンセル"
                  colors={['#9CA3AF', '#6B7280']}
                  icon="arrow-back-circle"
                />
                <AnimatedButton
                  onPress={handleDelete}
                  label="削除"
                  colors={['#EF4444', '#DC2626']}
                  icon="trash"
                />
              </View>
            </View>
          </View>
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
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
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
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
    zIndex: 1,
  },
  iconContainer: {
    marginBottom: 30,
  },
  warningCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 24,
    padding: 40,
    maxWidth: 600,
    width: '100%',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 20,
    textAlign: 'center',
    color: '#374151',
    letterSpacing: 0.5,
  },
  message: {
    fontSize: 16,
    marginBottom: 30,
    textAlign: 'center',
    color: '#6B7280',
    lineHeight: 24,
  },
  itemBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    padding: 20,
    borderRadius: 16,
    marginBottom: 30,
    borderWidth: 2,
    borderColor: 'rgba(139, 92, 246, 0.3)',
    gap: 12,
  },
  itemName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#374151',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  buttonWrapper: {
    flex: 1,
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
});