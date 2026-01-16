// app/management/resident_management/resident_registration.tsx
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from "expo-router";
import { push, ref, set } from "firebase/database";
import React, { useState } from 'react';
import {
  Animated,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { db } from '../../../firebaseConfig';
import Header from '../management_item/header';
import Sidebar from '../management_item/sidebar';

type FormField = keyof FormData;

interface FormData {
  lastName: string;
  firstName: string;
  lastNameKana: string;
  firstNameKana: string;
  birthYear: number | null;
  birthMonth: number | null;
  birthDay: number | null;
  moveinYear: number | null;
  moveinMonth: number | null;
  moveinDay: number | null;
  roomNumber: string;
  personalPhoneNumber: string;
  emergencyPhoneNumber: string;
  residentCount: number | null;
}

const CustomPicker: React.FC<{
  value: number | null;
  onValueChange: (value: number | null) => void;
  items: { label: string; value: number }[];
  placeholder: string;
}> = ({ value, onValueChange, items, placeholder }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const selectedLabel = value !== null ? items.find(i => i.value === value)?.label || '' : '';

  return (
    <>
      <TouchableOpacity style={styles.pickerWrapper} onPress={() => setModalVisible(true)}>
        <Text
          style={[
            styles.pickerText,
            value === null ? styles.placeholder : styles.selectedText,
          ]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {value === null ? placeholder : selectedLabel}
        </Text>
        <MaterialIcons name="keyboard-arrow-down" size={20} color="#8B5CF6" />
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
          <View style={styles.modalContent}>
            <FlatList
              data={[{ label: placeholder, value: null }, ...items]}
              keyExtractor={(item) => item.value?.toString() || 'placeholder'}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItem,
                    item.value === null && styles.modalPlaceholderItem,
                  ]}
                  onPress={() => {
                    onValueChange(item.value);
                    setModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      item.value === null && styles.modalPlaceholderText,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
};

const ResidentRegistration: React.FC = () => {
  const router = useRouter();
  const { adminId } = useLocalSearchParams();
  const scaleAnim = new Animated.Value(1);

  const [formData, setFormData] = useState<FormData>({
    lastName: '',
    firstName: '',
    lastNameKana: '',
    firstNameKana: '',
    birthYear: null,
    birthMonth: null,
    birthDay: null,
    moveinYear: null,
    moveinMonth: null,
    moveinDay: null,
    roomNumber: '',
    personalPhoneNumber: '',
    emergencyPhoneNumber: '',
    residentCount: null,
  });

  const [error, setError] = useState<string | null>(null);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: currentYear - 1899 }, (_, i) => ({
    label: (1900 + i).toString(),
    value: 1900 + i,
  }));
  const months = Array.from({ length: 12 }, (_, i) => ({
    label: (i + 1).toString(),
    value: i + 1,
  }));
  const days = Array.from({ length: 31 }, (_, i) => ({
    label: (i + 1).toString(),
    value: i + 1,
  }));
  const residentCounts = Array.from({ length: 10 }, (_, i) => ({
    label: `${i + 1}人`,
    value: i + 1,
  }));

  const handleChange = (name: FormField, value: string | number | null) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  const validatePhoneNumber = (phone: string) => /^\d{3}-\d{4}-\d{4}$/.test(phone);

  const handleSubmit = async () => {
    const requiredFields: (keyof FormData)[] = [
      'lastName', 'firstName', 'lastNameKana', 'firstNameKana',
      'birthYear', 'birthMonth', 'birthDay',
      'moveinYear', 'moveinMonth', 'moveinDay',
      'roomNumber', 'personalPhoneNumber', 'emergencyPhoneNumber', 'residentCount'
    ];

    const missingField = requiredFields.find(field => {
      const value = formData[field];
      return value === '' || value === null;
    });

    if (missingField) {
      setError("必須項目が未記入・未選択です。");
      return;
    }

    if (!validatePhoneNumber(formData.personalPhoneNumber)) {
      setError("本人の電話番号は「090-1234-5678」の形式で入力してください。");
      return;
    }
    if (!validatePhoneNumber(formData.emergencyPhoneNumber)) {
      setError("緊急連絡先の電話番号は「090-1234-5678」の形式で入力してください。");
      return;
    }

    if (!adminId || typeof adminId !== "string") {
      setError("管理者としてログインしていません。");
      return;
    }

    try {
      const baseRef = ref(db, "users/resident");
      const newUserRef = await push(baseRef);
      const firebaseKey = newUserRef.key;
      if (!firebaseKey) throw new Error("Firebase key generation failed");

      const userId = `${firebaseKey}-${formData.roomNumber.trim()}`;
      const fixedPassword = "admin123";

      const residentData = {
        id: userId,
        name: `${formData.lastName.trim()} ${formData.firstName.trim()}`,
        roomNumber: formData.roomNumber.trim(),
        personalPhoneNumber: formData.personalPhoneNumber.trim(),
        emergencyPhoneNumber: formData.emergencyPhoneNumber.trim(),
        password: fixedPassword,
        role: "resident",
        createdAt: new Date().toISOString(),
        created_by_admin_id: adminId,
        residentCount: formData.residentCount,
        last_name_kana: formData.lastNameKana.trim(),
        first_name_kana: formData.firstNameKana.trim(),
        birth_year: formData.birthYear,
        birth_month: formData.birthMonth,
        birth_day: formData.birthDay,
        movein_year: formData.moveinYear,
        movein_month: formData.moveinMonth,
        movein_day: formData.moveinDay,
        resident_id: firebaseKey,
      };

      await set(ref(db, `users/resident/${userId}`), residentData);

      router.push({
        pathname: "/management/resident_management/resident_registration_result",
        params: { userId, password: fixedPassword, adminId },
      });
    } catch (error: any) {
      setError(`登録失敗: ${error.message}`);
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
      <Header currentPageLink="resident_registration.tsx" />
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
                <Ionicons name="person-add-outline" size={40} color="#8B5CF6" />
                <Text style={styles.pageTitle}>住人新規登録</Text>
              </View>

              <View style={styles.formCard}>
                {error ? (
                  <View style={styles.errorContainer}>
                    <Ionicons name="alert-circle" size={24} color="#EF4444" />
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                ) : null}

                {/* 姓・名 */}
                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="person" size={16} color="#8B5CF6" /> 基本情報
                  </Text>
                  <View style={styles.nameRow}>
                    <View style={styles.nameField}>
                      <Text style={styles.label}>姓</Text>
                      <TextInput
                        style={styles.input}
                        value={formData.lastName}
                        onChangeText={(t) => handleChange('lastName', t)}
                        placeholder="山田"
                        placeholderTextColor="#9CA3AF"
                      />
                    </View>
                    <View style={styles.nameField}>
                      <Text style={styles.label}>名</Text>
                      <TextInput
                        style={styles.input}
                        value={formData.firstName}
                        onChangeText={(t) => handleChange('firstName', t)}
                        placeholder="太郎"
                        placeholderTextColor="#9CA3AF"
                      />
                    </View>
                  </View>
                </View>

                {/* カナ */}
                <View style={styles.formGroup}>
                  <View style={styles.nameRow}>
                    <View style={styles.nameField}>
                      <Text style={styles.label}>姓(カナ)</Text>
                      <TextInput
                        style={styles.input}
                        value={formData.lastNameKana}
                        onChangeText={(t) => handleChange('lastNameKana', t)}
                        placeholder="ヤマダ"
                        placeholderTextColor="#9CA3AF"
                      />
                    </View>
                    <View style={styles.nameField}>
                      <Text style={styles.label}>名(カナ)</Text>
                      <TextInput
                        style={styles.input}
                        value={formData.firstNameKana}
                        onChangeText={(t) => handleChange('firstNameKana', t)}
                        placeholder="タロウ"
                        placeholderTextColor="#9CA3AF"
                      />
                    </View>
                  </View>
                </View>

                {/* 生年月日 */}
                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="calendar" size={16} color="#8B5CF6" /> 生年月日
                  </Text>
                  <View style={styles.pickerRow}>
                    <CustomPicker
                      value={formData.birthYear}
                      onValueChange={(v) => handleChange('birthYear', v)}
                      items={years}
                      placeholder="選択"
                    />
                    <Text style={styles.unit}>年</Text>

                    <CustomPicker
                      value={formData.birthMonth}
                      onValueChange={(v) => handleChange('birthMonth', v)}
                      items={months}
                      placeholder="選択"
                    />
                    <Text style={styles.unit}>月</Text>

                    <CustomPicker
                      value={formData.birthDay}
                      onValueChange={(v) => handleChange('birthDay', v)}
                      items={days}
                      placeholder="選択"
                    />
                    <Text style={styles.unit}>日</Text>
                  </View>
                </View>

                {/* 入居日 */}
                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="home" size={16} color="#8B5CF6" /> 入居日
                  </Text>
                  <View style={styles.pickerRow}>
                    <CustomPicker
                      value={formData.moveinYear}
                      onValueChange={(v) => handleChange('moveinYear', v)}
                      items={years}
                      placeholder="選択"
                    />
                    <Text style={styles.unit}>年</Text>

                    <CustomPicker
                      value={formData.moveinMonth}
                      onValueChange={(v) => handleChange('moveinMonth', v)}
                      items={months}
                      placeholder="選択"
                    />
                    <Text style={styles.unit}>月</Text>

                    <CustomPicker
                      value={formData.moveinDay}
                      onValueChange={(v) => handleChange('moveinDay', v)}
                      items={days}
                      placeholder="選択"
                    />
                    <Text style={styles.unit}>日</Text>
                  </View>
                </View>

                {/* 部屋番号・住人数 */}
                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="business" size={16} color="#8B5CF6" /> 部屋情報
                  </Text>
                  <View style={styles.nameRow}>
                    <View style={styles.nameField}>
                      <Text style={styles.label}>部屋番号</Text>
                      <TextInput
                        style={styles.input}
                        value={formData.roomNumber}
                        onChangeText={(t) => handleChange('roomNumber', t)}
                        placeholder="101"
                        keyboardType="numeric"
                        placeholderTextColor="#9CA3AF"
                      />
                      <Text style={styles.note}>半角数字</Text>
                    </View>
                    <View style={styles.nameField}>
                      <Text style={styles.label}>この部屋の住人数</Text>
                      <CustomPicker
                        value={formData.residentCount}
                        onValueChange={(v) => handleChange('residentCount', v)}
                        items={residentCounts}
                        placeholder="クリックして選択してください"
                      />
                    </View>
                  </View>
                </View>

                {/* 電話番号 */}
                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="call" size={16} color="#8B5CF6" /> 連絡先
                  </Text>
                  <View style={styles.nameRow}>
                    <View style={styles.nameField}>
                      <Text style={styles.label}>本人の電話番号</Text>
                      <TextInput
                        style={styles.input}
                        value={formData.personalPhoneNumber}
                        onChangeText={(t) => handleChange('personalPhoneNumber', t)}
                        placeholder="090-1234-5678"
                        keyboardType="phone-pad"
                        placeholderTextColor="#9CA3AF"
                      />
                      <Text style={styles.note}>090-1234-5678 形式</Text>
                    </View>
                    <View style={styles.nameField}>
                      <Text style={styles.label}>緊急連絡先</Text>
                      <TextInput
                        style={styles.input}
                        value={formData.emergencyPhoneNumber}
                        onChangeText={(t) => handleChange('emergencyPhoneNumber', t)}
                        placeholder="090-9876-5432"
                        keyboardType="phone-pad"
                        placeholderTextColor="#9CA3AF"
                      />
                      <Text style={styles.note}>090-1234-5678 形式</Text>
                    </View>
                  </View>
                </View>

                <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={handleSubmit}
                    onPressIn={handlePressIn}
                    onPressOut={handlePressOut}
                  >
                    <LinearGradient
                      colors={['#8B5CF6', '#A78BFA'] as const}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.button}
                    >
                      <Ionicons name="checkmark-circle" size={24} color="#fff" />
                      <Text style={styles.buttonText}>登録</Text>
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
};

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
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 12,
    flex: 1,
  },
  formGroup: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#8B5CF6',
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    gap: 16,
  },
  nameField: {
    flex: 1,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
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
  modalPlaceholderItem: {
    backgroundColor: '#F9FAFB',
  },
  modalItemText: {
    fontSize: 15,
    color: '#374151',
  },
  modalPlaceholderText: {
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  unit: {
    marginHorizontal: 8,
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
  },
  label: {
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    fontSize: 14,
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
  note: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 6,
    fontStyle: 'italic',
  },
});

export default ResidentRegistration;