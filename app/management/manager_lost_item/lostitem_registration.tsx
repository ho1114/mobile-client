// app/management/manager_lost_item/lostitem_registration.tsx
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { push, ref, set } from 'firebase/database';
import React, { useState } from 'react';
import {
    Alert,
    Animated,
    Image,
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

const CustomPicker: React.FC<{
  value: string;
  onValueChange: (value: string) => void;
  items: { label: string; value: string }[];
  placeholder: string;
  isDatePicker?: boolean; // 日時ピッカーのためのフラグ
}> = ({ value, onValueChange, items, placeholder, isDatePicker = false }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const selectedLabel = value ? items.find(i => i.value === value)?.label || '' : '';

  return (
    <>
      <TouchableOpacity 
        style={[
          styles.pickerWrapper, 
          isDatePicker ? styles.datePickerWrapper : styles.largePickerWrapper
        ]} 
        onPress={() => setModalVisible(true)}
      >
        <Text
          style={[
            styles.pickerText,
            value ? styles.selectedText : styles.placeholder,
          ]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {value ? selectedLabel : placeholder}
        </Text>
        <Ionicons name="chevron-down" size={20} color="#8B5CF6" />
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
          <View style={styles.modalContent}>
            <ScrollView>
              <TouchableOpacity
                style={styles.modalItem}
                onPress={() => {
                  onValueChange('');
                  setModalVisible(false);
                }}
              >
                <Text style={styles.modalPlaceholderText}>{placeholder}</Text>
              </TouchableOpacity>
              {items.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.modalItem}
                  onPress={() => {
                    onValueChange(item.value);
                    setModalVisible(false);
                  }}
                >
                  <Text style={styles.modalItemText}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
};

export default function LostItemRegistration() {
  const router = useRouter();
  const { adminId } = useLocalSearchParams();

  const scaleAnim = new Animated.Value(1);

  // 🔹 入力データの状態管理
  const [name, setName] = useState("");
  const [color, setColor] = useState("");
  const [genre, setGenre] = useState("");
  const [month, setMonth] = useState("1");
  const [day, setDay] = useState("1");
  const [hour, setHour] = useState("0");
  const [minute, setMinute] = useState("0");
  const [managementLocation, setManagementLocation] = useState("");
  const [details, setDetails] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // 🔹 画像選択処理
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("権限エラー", "カメラロールへのアクセス権限が必要です。");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
      base64: true, 
    });

    if (!result.canceled) {
      const asset = result.assets[0];
      setImage(`data:image/jpeg;base64,${asset.base64}`);
    }
  };

  // 🔹 登録処理
  const handleSubmit = async () => {
    if (
      !name ||
      !color ||
      !genre ||
      !month ||
      !day ||
      !hour ||
      !minute ||
      !managementLocation
    ) {
      Alert.alert("入力エラー", "詳細情報以外のすべての項目を入力してください。");
      return;
    }

    setUploading(true);

    try {
      const newItem = {
        name,
        color,
        genre,
        date: `${month}月${day}日 ${hour}時${minute}分`,
        managementLocation,
        details,
        image: image || null, 
        createdAt: new Date().toISOString(),
      };

      const newRef = push(ref(db, "lost_items"));
      await set(newRef, newItem);

      Alert.alert("登録完了", "落とし物情報が登録されました。");
      router.push("/management/manager_lost_item/lostitem_registration_result");
    } catch (error) {
      console.error("登録エラー:", error);
      Alert.alert("エラー", "登録中に問題が発生しました。");
    } finally {
      setUploading(false);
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

  const colors = [
    { label: "赤", value: "赤" },
    { label: "青", value: "青" },
    { label: "緑", value: "緑" },
    { label: "黄", value: "黄" },
    { label: "黒", value: "黒" },
    { label: "白", value: "白" },
    { label: "その他", value: "その他" },
  ];

  const genres = [
    { label: "財布", value: "財布" },
    { label: "鍵", value: "鍵" },
    { label: "電子機器", value: "電子機器" },
    { label: "バッグ", value: "バッグ" },
    { label: "傘", value: "傘" },
    { label: "衣類", value: "衣類" },
    { label: "アクセサリー", value: "アクセサリー" },
    { label: "メガネ", value: "メガネ" },
    { label: "カード類", value: "カード類" },
    { label: "おもちゃ", value: "おもちゃ" },
    { label: "スポーツ用品", value: "スポーツ用品" },
    { label: "その他", value: "その他" },
  ];

  const managementLocations = [
    { label: "当マンション", value: "当マンション" },
    { label: "警察署", value: "警察署" },
  ];

  const months = Array.from({ length: 12 }, (_, i) => ({
    label: `${i + 1}`,
    value: `${i + 1}`,
  }));
  const days = Array.from({ length: 31 }, (_, i) => ({
    label: `${i + 1}`,
    value: `${i + 1}`,
  }));
  const hours = Array.from({ length: 24 }, (_, i) => ({
    label: `${i}`,
    value: `${i}`,
  }));
  const minutes = Array.from({ length: 60 }, (_, i) => ({
    label: `${i}`,
    value: `${i}`,
  }));

  return (
    <>
      <Header currentPageLink="lostitem_registration.tsx" />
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
                <Ionicons name="add-circle-outline" size={40} color="#8B5CF6" />
                <Text style={styles.pageTitle}>落とし物登録</Text>
              </View>

              <View style={styles.formCard}>
                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="image-outline" size={16} color="#8B5CF6" /> 画像
                  </Text>
                  <TouchableOpacity style={styles.imageContainer} onPress={pickImage} disabled={uploading}>
                    {image ? (
                      <Image source={{ uri: image }} style={styles.image} />
                    ) : (
                      <View style={styles.cameraIcon}>
                        <Ionicons name="camera-outline" size={40} color="#9CA3AF" />
                      </View>
                    )}
                  </TouchableOpacity>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="information-circle" size={16} color="#8B5CF6" /> 基本情報
                  </Text>
                  <TextInput
                    placeholder="名称"
                    value={name}
                    onChangeText={setName}
                    style={styles.input}
                  />
                  <CustomPicker
                    value={color}
                    onValueChange={setColor}
                    items={colors}
                    placeholder="色を選択"
                    isDatePicker={false}
                  />
                  <CustomPicker
                    value={genre}
                    onValueChange={setGenre}
                    items={genres}
                    placeholder="ジャンルを選択"
                    isDatePicker={false}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="calendar" size={16} color="#8B5CF6" /> 日時
                  </Text>
                  <View style={styles.pickerRow}>
                    <CustomPicker
                      value={month}
                      onValueChange={setMonth}
                      items={months}
                      placeholder="月"
                      isDatePicker={true}
                    />
                    <Text style={styles.unit}>月</Text>
                    <CustomPicker
                      value={day}
                      onValueChange={setDay}
                      items={days}
                      placeholder="日"
                      isDatePicker={true}
                    />
                    <Text style={styles.unit}>日</Text>
                    <CustomPicker
                      value={hour}
                      onValueChange={setHour}
                      items={hours}
                      placeholder="時"
                      isDatePicker={true}
                    />
                    <Text style={styles.unit}>時</Text>
                    <CustomPicker
                      value={minute}
                      onValueChange={setMinute}
                      items={minutes}
                      placeholder="分"
                      isDatePicker={true}
                    />
                    <Text style={styles.unit}>分</Text>
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="location-outline" size={16} color="#8B5CF6" /> 管理場所
                  </Text>
                  <CustomPicker
                    value={managementLocation}
                    onValueChange={setManagementLocation}
                    items={managementLocations}
                    placeholder="管理場所を選択"
                    isDatePicker={false}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="document-text-outline" size={16} color="#8B5CF6" /> 詳細情報
                  </Text>
                  <TextInput
                    placeholder="詳細情報"
                    value={details}
                    onChangeText={setDetails}
                    style={[styles.input, styles.textarea]}
                    multiline
                    numberOfLines={4}
                  />
                </View>

                <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={handleSubmit}
                    onPressIn={handlePressIn}
                    onPressOut={handlePressOut}
                    disabled={uploading}
                  >
                    <LinearGradient
                      colors={['#8B5CF6', '#A78BFA'] as const}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.button}
                    >
                      <Ionicons name={uploading ? 'hourglass' : 'checkmark-circle'} size={24} color="#fff" />
                      <Text style={styles.buttonText}>{uploading ? "アップロード中..." : "登録"}</Text>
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
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  imageContainer: {
    width: 120,
    height: 120,
    borderRadius: 16,
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(139, 92, 246, 0.3)',
    borderStyle: 'dashed',
  },
  cameraIcon: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: 120,
    height: 120,
    borderRadius: 14,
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
    flex: 1,
    marginRight: 8,
  },
  largePickerWrapper: {
    height: 70, // その他のピッカーの縦幅を大きく
  },
  datePickerWrapper: {
    height: 50, // 日時ピッカーはそのまま
    flex: 0.2, // 日時ピッカーの幅を調整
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
  input: {
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    backgroundColor: '#F9FAFB',
    color: '#374151',
    height: 50,
    marginBottom: 16,
  },
  textarea: {
    height: 100,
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
});