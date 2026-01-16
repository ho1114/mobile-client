// app/management/resident_management/resident_update.tsx
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { get, ref, set } from 'firebase/database';
import React, { useEffect, useState } from 'react';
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
} from 'react-native';
import { db } from '../../../firebaseConfig';
import Header from '../management_item/header';
import Sidebar from '../management_item/sidebar';

interface ResidentForm {
  last_name: string;
  first_name: string;
  last_name_kana: string;
  first_name_kana: string;
  birth_year: number | null;
  birth_month: number | null;
  birth_day: number | null;
  movein_year: number | null;
  movein_month: number | null;
  movein_day: number | null;
  roomNumber: string;
  personalPhoneNumber: string;
  emergencyPhoneNumber: string;
  createdAt: string;
  created_by_admin_id: string;
  id: string;
  resident_id: string;
  role: string;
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

const ResidentUpdate: React.FC = () => {
  const router = useRouter();
  const { userId, adminId } = useLocalSearchParams();

  const [formData, setFormData] = useState<ResidentForm | null>(null);
  const [loading, setLoading] = useState(true);

  const safeUserId = Array.isArray(userId) ? userId[0] : userId;
  const safeAdminId = Array.isArray(adminId) ? adminId[0] : adminId;

  const scaleAnim = new Animated.Value(1);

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

  useEffect(() => {
    if (!safeUserId) {
      Alert.alert('エラー', '住人IDが不明です。');
      setLoading(false);
      return;
    }

    const residentRef = ref(db, `users/resident/${safeUserId}`);
    get(residentRef)
      .then((snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();

          let last_name = '';
          let first_name = '';
          if (data.name) {
            const parts = data.name.trim().split(/\s+/);
            if (parts.length >= 2) {
              last_name = parts[0];
              first_name = parts.slice(1).join(' ');
            } else {
              first_name = data.name;
            }
          }

          setFormData({
            last_name,
            first_name,
            last_name_kana: data.last_name_kana || '',
            first_name_kana: data.first_name_kana || '',
            birth_year: data.birth_year || null,
            birth_month: data.birth_month || null,
            birth_day: data.birth_day || null,
            movein_year: data.movein_year || null,
            movein_month: data.movein_month || null,
            movein_day: data.movein_day || null,
            roomNumber: data.roomNumber || '',
            personalPhoneNumber: data.personalPhoneNumber || '',
            emergencyPhoneNumber: data.emergencyPhoneNumber || '',
            createdAt: data.createdAt || '',
            created_by_admin_id: data.created_by_admin_id || '',
            id: data.id || '',
            resident_id: data.resident_id || '',
            role: data.role || '',
            residentCount: data.residentCount || null,
          });
        } else {
          Alert.alert('エラー', '住人データが見つかりません。');
        }
      })
      .catch((error) => {
        console.error('データ取得エラー:', error);
        Alert.alert('エラー', 'データの取得に失敗しました。');
      })
      .finally(() => setLoading(false));
  }, [safeUserId]);

  const handleInputChange = (field: keyof ResidentForm, value: string | number | null) => {
    if (!formData) return;
    setFormData((prev) => ({
      ...prev!,
      [field]: value,
    }));
  };

  const handleUpdate = async () => {
    if (!safeUserId || !formData) return;

    try {
      const residentRef = ref(db, `users/resident/${safeUserId}`);
      const updatedData: any = {
        name: `${formData.last_name} ${formData.first_name}`.trim(),
        roomNumber: formData.roomNumber,
        personalPhoneNumber: formData.personalPhoneNumber,
        emergencyPhoneNumber: formData.emergencyPhoneNumber,
        updated_at: new Date().toISOString(),
        createdAt: formData.createdAt,
        created_by_admin_id: formData.created_by_admin_id,
        id: formData.id,
        resident_id: formData.resident_id,
        role: formData.role,
      };

      if (formData.last_name_kana) updatedData.last_name_kana = formData.last_name_kana;
      if (formData.first_name_kana) updatedData.first_name_kana = formData.first_name_kana;
      if (formData.birth_year !== null) updatedData.birth_year = formData.birth_year;
      if (formData.birth_month !== null) updatedData.birth_month = formData.birth_month;
      if (formData.birth_day !== null) updatedData.birth_day = formData.birth_day;
      if (formData.movein_year !== null) updatedData.movein_year = formData.movein_year;
      if (formData.movein_month !== null) updatedData.movein_month = formData.movein_month;
      if (formData.movein_day !== null) updatedData.movein_day = formData.movein_day;
      if (formData.residentCount !== null) updatedData.residentCount = formData.residentCount;

      await set(residentRef, updatedData);

      Alert.alert('成功', '住人情報を更新しました。');
      router.push({
        pathname: '/management/resident_management/resident_detail',
        params: { userId: safeUserId, adminId: safeAdminId },
      });
    } catch (error: any) {
      Alert.alert('エラー', `更新に失敗しました: ${error.message}`);
    }
  };

  const handleCancel = () => {
    router.push({
      pathname: '/management/resident_management/resident_detail',
      params: { userId: safeUserId, adminId: safeAdminId },
    });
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

  if (loading || !formData) {
    return (
      <>
        <Header currentPageLink="resident_update.tsx" />
        <Sidebar adminId={safeAdminId} />
        <View style={styles.mainContainer}>
          <LinearGradient
            colors={['#F9FAFB', '#F3F4F6', '#E5E7EB'] as const}
            style={styles.gradientBackground}
          >
            <View style={styles.loadingContainer}>
              <Ionicons name="hourglass-outline" size={48} color="#8B5CF6" />
              <Text style={styles.loadingText}>読み込み中...</Text>
            </View>
          </LinearGradient>
        </View>
      </>
    );
  }

  return (
    <>
      <Header currentPageLink="resident_update.tsx" />
      <Sidebar adminId={safeAdminId} />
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
                <Ionicons name="create-outline" size={40} color="#8B5CF6" />
                <Text style={styles.pageTitle}>住人情報編集</Text>
              </View>

              <View style={styles.formCard}>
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
                        value={formData.last_name}
                        onChangeText={(t) => handleInputChange('last_name', t)}
                        placeholder="山田"
                        placeholderTextColor="#9CA3AF"
                      />
                    </View>
                    <View style={styles.nameField}>
                      <Text style={styles.label}>名</Text>
                      <TextInput
                        style={styles.input}
                        value={formData.first_name}
                        onChangeText={(t) => handleInputChange('first_name', t)}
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
                        value={formData.last_name_kana}
                        onChangeText={(t) => handleInputChange('last_name_kana', t)}
                        placeholder="ヤマダ"
                        placeholderTextColor="#9CA3AF"
                      />
                    </View>
                    <View style={styles.nameField}>
                      <Text style={styles.label}>名(カナ)</Text>
                      <TextInput
                        style={styles.input}
                        value={formData.first_name_kana}
                        onChangeText={(t) => handleInputChange('first_name_kana', t)}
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
                      value={formData.birth_year}
                      onValueChange={(v) => handleInputChange('birth_year', v)}
                      items={years}
                      placeholder="選択"
                    />
                    <Text style={styles.unit}>年</Text>

                    <CustomPicker
                      value={formData.birth_month}
                      onValueChange={(v) => handleInputChange('birth_month', v)}
                      items={months}
                      placeholder="選択"
                    />
                    <Text style={styles.unit}>月</Text>

                    <CustomPicker
                      value={formData.birth_day}
                      onValueChange={(v) => handleInputChange('birth_day', v)}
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
                      value={formData.movein_year}
                      onValueChange={(v) => handleInputChange('movein_year', v)}
                      items={years}
                      placeholder="選択"
                    />
                    <Text style={styles.unit}>年</Text>

                    <CustomPicker
                      value={formData.movein_month}
                      onValueChange={(v) => handleInputChange('movein_month', v)}
                      items={months}
                      placeholder="選択"
                    />
                    <Text style={styles.unit}>月</Text>

                    <CustomPicker
                      value={formData.movein_day}
                      onValueChange={(v) => handleInputChange('movein_day', v)}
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
                        onChangeText={(t) => handleInputChange('roomNumber', t)}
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
                        onValueChange={(v) => handleInputChange('residentCount', v)}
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
                        onChangeText={(t) => handleInputChange('personalPhoneNumber', t)}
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
                        onChangeText={(t) => handleInputChange('emergencyPhoneNumber', t)}
                        placeholder="090-9876-5432"
                        keyboardType="phone-pad"
                        placeholderTextColor="#9CA3AF"
                      />
                      <Text style={styles.note}>090-1234-5678 形式</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.buttonContainer}>
                  <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                    <TouchableOpacity
                      activeOpacity={0.9}
                      onPress={handleUpdate}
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
                        <Text style={styles.buttonText}>更新</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </Animated.View>

                  <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                    <TouchableOpacity
                      activeOpacity={0.9}
                      onPress={handleCancel}
                      onPressIn={handlePressIn}
                      onPressOut={handlePressOut}
                    >
                      <LinearGradient
                        colors={['#6B7280', '#9CA3AF'] as const}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.button}
                      >
                        <Ionicons name="close-circle" size={24} color="#fff" />
                        <Text style={styles.buttonText}>キャンセル</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </Animated.View>
                </View>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#8B5CF6',
    fontWeight: '600',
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
  note: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 6,
    fontStyle: 'italic',
  },
  buttonContainer: {
    gap: 16,
    marginTop: 8,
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

export default ResidentUpdate;