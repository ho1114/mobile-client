import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from "expo-router";
import { get, getDatabase, push, ref, set } from "firebase/database";
import React, { useEffect, useState } from "react";
import {
    Alert,
    Animated,
    FlatList,
    Modal,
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

interface Resident {
  id: string;
  name: string;
  building?: string;
  roomNumber?: string;
}

type TargetType = "all" | "individual" | "floor";

const CustomPicker: React.FC<{
  value: string;
  onValueChange: (value: string) => void;
  items: { label: string; value: string }[];
  placeholder: string;
}> = ({ value, onValueChange, items, placeholder }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const selectedLabel = value ? items.find(i => i.value === value)?.label || placeholder : placeholder;

  return (
    <>
      <TouchableOpacity style={styles.pickerWrapper} onPress={() => setModalVisible(true)}>
        <Text
          style={[
            styles.pickerText,
            !value ? styles.placeholder : styles.selectedText,
          ]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {selectedLabel}
        </Text>
        <MaterialIcons name="keyboard-arrow-down" size={20} color="#8B5CF6" />
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
          <View style={styles.modalContent}>
            <FlatList
              data={items}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => {
                    onValueChange(item.value);
                    setModalVisible(false);
                  }}
                >
                  <Text style={styles.modalItemText}>{item.label}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
};

export default function SendNotificationScreen() {
  const db = getDatabase(app);
  const router = useRouter();
  const { adminId } = useLocalSearchParams();

  const [residents, setResidents] = useState<Resident[]>([]);
  const [selectedTarget, setSelectedTarget] = useState<TargetType>("all");
  const [selectedUser, setSelectedUser] = useState<string>("");
  const [selectedFloor, setSelectedFloor] = useState<string>("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const scaleAnim = new Animated.Value(1);

  useEffect(() => {
    const fetchResidents = async () => {
      const snap = await get(ref(db, "users/resident"));
      if (snap.exists()) {
        const data = snap.val();
        const list = Object.entries(data).map(([key, value]: [string, any]) => ({
          id: value.id,
          name: value.name,
          building: value.building,
          roomNumber: value.roomNumber,
        }));
        setResidents(list);
      }
    };
    fetchResidents();
  }, []);

  // 異常検知確認画面へ遷移
  const handleAnomalyDetection = () => {
    router.push('/management/anomaly_send_confirm');
  };

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) {
      Alert.alert("エラー", "タイトルと本文を入力してください。");
      return;
    }

    try {
      const notifRef = ref(db, "notifications");

      if (selectedTarget === "all") {
        const newNotif = push(notifRef);
        await set(newNotif, {
          userId: "all",
          title,
          message,
          timestamp: Date.now(),
          read: false,
        });
      } else if (selectedTarget === "individual" && selectedUser) {
        const newNotif = push(notifRef);
        await set(newNotif, {
          userId: selectedUser,
          title,
          message,
          timestamp: Date.now(),
          read: false,
        });
      } else if (selectedTarget === "floor" && selectedFloor) {
        const targetResidents = residents.filter((r) => {
          if (!r.roomNumber) return false;
          const floor = r.roomNumber.toString().charAt(0);
          return floor === selectedFloor;
        });

        if (targetResidents.length === 0) {
          Alert.alert("該当なし", `${selectedFloor}階の住民が見つかりません。`);
          return;
        }

        for (const r of targetResidents) {
          const newNotif = push(notifRef);
          await set(newNotif, {
            userId: r.id,
            title,
            message,
            timestamp: Date.now(),
            read: false,
          });
        }
      }

      

      Alert.alert("送信完了", "お知らせを送信しました。");
      setTitle("");
      setMessage("");
      setSelectedTarget("all");
      setSelectedUser("");
      setSelectedFloor("");
    } catch (error) {
      console.error("お知らせ送信エラー:", error);
      Alert.alert("エラー", "お知らせの送信に失敗しました。");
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

  const targetOptions = [
    { label: "全員に送信", value: "all" },
    { label: "個人を選択", value: "individual" },
    { label: "階層を選択", value: "floor" },
  ];

  const residentOptions = [
    { label: "選択してください", value: "" },
    ...residents.map(r => ({ 
      label: `${r.name}(${r.roomNumber ?? "-"}号室)`, 
      value: r.id 
    }))
  ];

  const floorOptions = [
    { label: "選択してください", value: "" },
    { label: "1階", value: "1" },
    { label: "2階", value: "2" },
    { label: "3階", value: "3" },
    { label: "4階", value: "4" },
    { label: "5階", value: "5" },
  ];

  return (
    <>
      <Header currentPageLink="send.tsx" />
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
              <View style={styles.headerSection}>
                <Ionicons name="notifications" size={40} color="#8B5CF6" />
                <Text style={styles.pageTitle}>お知らせ送信</Text>
              </View>

              <View style={styles.formCard}>
                {/* 送信対象 */}
                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="people" size={16} color="#8B5CF6" /> 送信対象
                  </Text>
                  <CustomPicker
                    value={selectedTarget}
                    onValueChange={(v) => setSelectedTarget(v as TargetType)}
                    items={targetOptions}
                    placeholder="選択してください"
                  />
                </View>

                {/* 個人選択 */}
                {selectedTarget === "individual" && (
                  <View style={styles.formGroup}>
                    <Text style={styles.sectionLabel}>
                      <Ionicons name="person" size={16} color="#8B5CF6" /> 対象住人
                    </Text>
                    <CustomPicker
                      value={selectedUser}
                      onValueChange={setSelectedUser}
                      items={residentOptions}
                      placeholder="選択してください"
                    />
                  </View>
                )}

                {/* 階層選択 */}
                {selectedTarget === "floor" && (
                  <View style={styles.formGroup}>
                    <Text style={styles.sectionLabel}>
                      <Ionicons name="business" size={16} color="#8B5CF6" /> 階層
                    </Text>
                    <CustomPicker
                      value={selectedFloor}
                      onValueChange={setSelectedFloor}
                      items={floorOptions}
                      placeholder="選択してください"
                    />
                  </View>
                )}

                {/* タイトル */}
                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="text" size={16} color="#8B5CF6" /> タイトル
                  </Text>
                  <TextInput
                    style={styles.input}
                    placeholder="タイトルを入力"
                    placeholderTextColor="#9CA3AF"
                    value={title}
                    onChangeText={setTitle}
                  />
                </View>

                {/* 本文 */}
                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="document-text" size={16} color="#8B5CF6" /> 本文
                  </Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="本文を入力"
                    placeholderTextColor="#9CA3AF"
                    multiline
                    value={message}
                    onChangeText={setMessage}
                  />
                </View>

                {/* 異常検知ボタン (新規追加) */}
<View style={styles.anomalySection}>
  <Text style={styles.anomalySectionTitle}>
    <Ionicons name="warning" size={16} color="#EF4444" /> カメラ異常検知
  </Text>
  <TouchableOpacity
    activeOpacity={0.9}
    onPress={handleAnomalyDetection}
  >
    <LinearGradient
      colors={['#EF4444', '#DC2626'] as const}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={styles.anomalyButton}
    >
      <Ionicons name="alert-circle" size={24} color="#fff" />
      <Text style={styles.buttonText}>異常を検知する</Text>
    </LinearGradient>
  </TouchableOpacity>
</View>

                <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={handleSend}
                    onPressIn={handlePressIn}
                    onPressOut={handlePressOut}
                  >
                    <LinearGradient
                      colors={['#8B5CF6', '#A78BFA'] as const}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.button}
                    >
                      <Ionicons name="send" size={24} color="#fff" />
                      <Text style={styles.buttonText}>送信</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </Animated.View>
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
  formGroup: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#8B5CF6',
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  pickerWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 16,
    height: 50,
    paddingRight: 12,
  },
  pickerText: {
    fontSize: 14,
    flex: 1,
    flexShrink: 1,
    marginRight: 8,
  },
  placeholder: {
    color: '#9CA3AF',
  },
  selectedText: {
    color: '#374151',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '80%',
    maxHeight: '60%',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  modalItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalItemText: {
    fontSize: 15,
    color: '#374151',
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    backgroundColor: '#F9FAFB',
    color: '#374151',
    height: 50,
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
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
  anomalySection: {
  marginTop: 20,
  marginBottom: 24,
  paddingTop: 24,
  borderTopWidth: 1,
  borderTopColor: 'rgba(239, 68, 68, 0.2)',
},
anomalySectionTitle: {
  fontSize: 16,
  fontWeight: '700',
  color: '#EF4444',
  marginBottom: 12,
  flexDirection: 'row',
  alignItems: 'center',
},
anomalyButton: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 16,
  borderRadius: 12,
  gap: 10,
  shadowColor: '#EF4444',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.3,
  shadowRadius: 8,
  elevation: 5,
},
});