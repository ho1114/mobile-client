// app/management/manager_lost_item/lostitem_edit.tsx
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ref, set } from 'firebase/database';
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
}> = ({ value, onValueChange, items, placeholder }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const selectedLabel = value ? items.find(i => i.value === value)?.label || '' : '';

  return (
    <>
      <TouchableOpacity style={styles.pickerWrapper} onPress={() => setModalVisible(true)}>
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

export default function LostItemEdit() {
  const router = useRouter();
  const { adminId } = useLocalSearchParams<{ adminId: string }>();
  const params = useLocalSearchParams<{
    id: string;
    name: string;
    color: string;
    genre: string;
    date: string;
    managementLocation: string;
    details: string;
    image: string;
  }>();

  const scaleAnim = new Animated.Value(1);

  // date フィールドをパースして初期値を取得
  const parseDate = (date: string) => {
    const match = date.match(/(\d+)月(\d+)日 (\d+)時(\d+)分/);
    if (match) {
      return {
        month: match[1],
        day: match[2],
        hour: match[3],
        minute: match[4],
      };
    }
    return { month: "1", day: "1", hour: "0", minute: "0" };
  };

  const { month, day, hour, minute } = parseDate(params.date || "1月1日 00時00分");

  const [name, setName] = useState(params.name || "");
  const [color, setColor] = useState<string>(params.color || "");
  const [genre, setGenre] = useState<string>(params.genre || "");
  const [monthValue, setMonthValue] = useState<string>(month);
  const [dayValue, setDayValue] = useState<string>(day);
  const [hourValue, setHourValue] = useState<string>(hour);
  const [minuteValue, setMinuteValue] = useState<string>(minute);
  const [managementLocation, setManagementLocation] = useState<string>(
    params.managementLocation || ""
  );
  const [details, setDetails] = useState(params.details || "");
  const [image, setImage] = useState<string | null>(params.image || null);

  // 画像選択処理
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
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  // 更新ボタン押下時
  const handleSubmit = async () => {
    if (!name || !color || !genre || !monthValue || !dayValue || !hourValue || !minuteValue || !managementLocation) {
      Alert.alert("入力エラー", "詳細情報以外のすべての項目を入力してください。");
      return;
    }

    try {
      const formattedHour = hourValue.padStart(2, "0");
      const formattedMinute = minuteValue.padStart(2, "0");

      const updatedItem = {
        name,
        color,
        genre,
        date: `${monthValue}月${dayValue}日 ${formattedHour}時${formattedMinute}分`,
        managementLocation,
        details,
        image,
        updatedAt: new Date().toISOString(),
      };

      const itemRef = ref(db, `lost_items/${params.id}`);
      await set(itemRef, updatedItem);

      router.push({
        pathname: "/management/manager_lost_item/lostitem_edit_result",
        params: { name },
      });
    } catch (error) {
      console.error("更新エラー:", error);
      Alert.alert("エラー", "更新中に問題が発生しました。");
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
    { label: "橙", value: "橙" },
    { label: "黄", value: "黄" },
    { label: "茶", value: "茶" },
    { label: "紫", value: "紫" },
    { label: "ピンク", value: "ピンク" },
    { label: "黒", value: "黒" },
    { label: "グレー", value: "グレー" },
    { label: "白", value: "白" },
    { label: "その他", value: "その他" },
  ];

  const genres = [
    { label: "財布", value: "財布" },
    { label: "鍵", value: "鍵" },
    { label: "スマホ", value: "スマホ" },
    { label: "傘", value: "傘" },
    { label: "キーホルダー", value: "キーホルダー" },
    { label: "帽子", value: "帽子" },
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
      <Header currentPageLink="lostitem_edit.tsx" />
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
                <Ionicons name="create-outline" size={40} color="#8B5CF6" />
                <Text style={styles.pageTitle}>落とし物編集</Text>
              </View>

              <View style={styles.formCard}>
                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="image-outline" size={16} color="#8B5CF6" /> 画像
                  </Text>
                  <TouchableOpacity style={styles.imageContainer} onPress={pickImage}>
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
                  />
                  <CustomPicker
                    value={genre}
                    onValueChange={setGenre}
                    items={genres}
                    placeholder="ジャンルを選択"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="calendar" size={16} color="#8B5CF6" /> 日時
                  </Text>
                  <View style={styles.pickerRow}>
                    <CustomPicker
                      value={monthValue}
                      onValueChange={setMonthValue}
                      items={months}
                      placeholder="月"
                    />
                    <Text style={styles.unit}>月</Text>
                    <CustomPicker
                      value={dayValue}
                      onValueChange={setDayValue}
                      items={days}
                      placeholder="日"
                    />
                    <Text style={styles.unit}>日</Text>
                    <CustomPicker
                      value={hourValue}
                      onValueChange={setHourValue}
                      items={hours}
                      placeholder="時"
                    />
                    <Text style={styles.unit}>時</Text>
                    <CustomPicker
                      value={minuteValue}
                      onValueChange={setMinuteValue}
                      items={minutes}
                      placeholder="分"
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
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="document-text-outline" size={16} color="#8B5CF6" /> 詳細情報
                  </Text>
                  <TextInput
                    placeholder="落とし物に関する詳細情報"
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