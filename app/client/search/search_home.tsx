// app/client/search_home.tsx
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useRouter } from 'expo-router';
import { onValue, ref } from "firebase/database";
import React, { useEffect, useState } from "react";
import {
  FlatList,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { db } from "../../../firebaseConfig";
import Header from '../resident_item/header';

interface LostItem {
  id: string;
  name: string;
  color: string;
  genre: string;
  date?: string;
  month?: string;
  day?: string;
  hour?: string;
  minute?: string;
  managementLocation: string;
  details?: string;
  image?: string;
}

const CustomPicker: React.FC<{
  value: string;
  onValueChange: (value: string) => void;
  items: { label: string; value: string }[];
  placeholder: string;
}> = ({ value, onValueChange, items, placeholder }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const selectedLabel = value ? items.find(i => i.value === value)?.label || '' : placeholder;

  return (
    <>
      <TouchableOpacity style={styles.pickerWrapper} onPress={() => setModalVisible(true)}>
        <Text
          style={[
            styles.pickerText,
            value ? styles.selectedText : styles.placeholderText,
          ]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {selectedLabel}
        </Text>
        <MaterialIcons name="keyboard-arrow-down" size={20} color="#64748B" />
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
          <View style={styles.modalContent}>
            <FlatList
              data={[{ label: placeholder, value: '' }, ...items]}
              keyExtractor={(item) => item.value || 'placeholder'}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItem,
                    item.value === '' && styles.modalPlaceholderItem,
                  ]}
                  onPress={() => {
                    onValueChange(item.value);
                    setModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      item.value === '' && styles.modalPlaceholderText,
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

export default function LostItemSearchScreen() {
  const router = useRouter();
  const [lostItems, setLostItems] = useState<LostItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<LostItem[]>([]);
  const [keyword, setKeyword] = useState("");
  const [color, setColor] = useState("");
  const [genre, setGenre] = useState("");
  const [searchMonth, setSearchMonth] = useState("");
  const [searchDay, setSearchDay] = useState("");
  const [isSearched, setIsSearched] = useState(false);

  // 月と日の選択肢
  const months = Array.from({ length: 12 }, (_, i) => ({
    label: `${i + 1}月`,
    value: (i + 1).toString(),
  }));
  const days = Array.from({ length: 31 }, (_, i) => ({
    label: `${i + 1}日`,
    value: (i + 1).toString(),
  }));

  // 色の選択肢
  const colors = [
    { label: "赤", value: "赤" },
    { label: "ピンク", value: "ピンク" },
    { label: "オレンジ", value: "オレンジ" },
    { label: "黄", value: "黄" },
    { label: "青", value: "青" },
    { label: "緑", value: "緑" },
    { label: "紫", value: "紫" },
    { label: "黒", value: "黒" },
    { label: "白", value: "白" },
    { label: "茶", value: "茶" },
    { label: "グレー", value: "グレー" },
    { label: "その他", value: "その他" },
  ];

  // ジャンルの選択肢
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

  useEffect(() => {
    const itemsRef = ref(db, "lost_items");
    const unsubscribe = onValue(itemsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const itemsArray = Object.entries(data).map(([id, value]: any) => ({
          id,
          ...value,
        }));
        setLostItems(itemsArray.reverse());
      } else {
        setLostItems([]);
      }
    }, (error) => {
      console.error("Firebaseデータ取得エラー:", error);
    });
    return () => unsubscribe();
  }, []);

  const handleSearch = () => {
    setIsSearched(true);
    if (!keyword && !color && !genre && !searchMonth && !searchDay) {
      setFilteredItems([]);
      return;
    }
    let result = [...lostItems];
    if (keyword) {
      const lowerKeyword = keyword.toLowerCase();
      result = result.filter(
        (item) =>
          item.name.toLowerCase().includes(lowerKeyword) ||
          (item.details && item.details.toLowerCase().includes(lowerKeyword))
      );
    }
    if (color) {
      result = result.filter((item) => item.color === color);
    }
    if (genre) {
      result = result.filter((item) => item.genre === genre);
    }
    if (searchMonth || searchDay) {
      result = result.filter((item) => {
        const itemMonth = item.month || item.date?.match(/(\d+)月/)?.[1];
        const itemDay = item.day || item.date?.match(/月(\d+)日/)?.[1];
        const monthMatch = !searchMonth || itemMonth === searchMonth;
        const dayMatch = !searchDay || itemDay === searchDay;
        return monthMatch && dayMatch;
      });
    }
    setFilteredItems(result);
  };

  const renderItem = ({ item }: { item: LostItem }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push({ pathname: '/client/apply/apply_request_input', params: { item: JSON.stringify(item) } })}
    >
      <View style={styles.info}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.detailsText}>
          {item.genre} / {item.color}
        </Text>
        {item.date ? (
          <Text style={styles.detailsText}>日時: {item.date}</Text>
        ) : (
          <Text style={styles.detailsText}>
            日時: {item.month}月{item.day}日 {item.hour?.padStart(2, "0")}時{item.minute?.padStart(2, "0")}分
          </Text>
        )}
        <Text style={styles.detailsText}>保管場所: {item.managementLocation}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.container}>
        <Header />
        {/* ヘッダー直下に密着 */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          // 🎯 iOS対策: スクロールビュー内のコントロールへのタッチイベントの競合を防ぐ(重要)
          keyboardShouldPersistTaps="handled"
          style={styles.content}
        >
          {/* マーブルグラデーション背景 */}
          <View style={styles.gradientBackground}>
            <View style={styles.gradientBlue1} />
            <View style={styles.gradientBlue2} />
            <View style={styles.gradientIndigo} />
          </View>

          <View style={styles.contentContainer}>
            {/* 検索フォームカード */}
            <View style={styles.searchCard}>
              <Text style={styles.sectionTitle}>落とし物検索</Text>
              <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color="#64748B" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="アイテムを検索(名称または詳細)"
                  placeholderTextColor="#64748B"
                  value={keyword}
                  onChangeText={setKeyword}
                />
              </View>
              <View style={styles.filterOptions}>
                {/* 月と日のPicker */}
                <View style={styles.datePickerContainer}>
                  <CustomPicker
                    value={searchMonth}
                    onValueChange={setSearchMonth}
                    items={months}
                    placeholder="月: すべて"
                  />
                  <CustomPicker
                    value={searchDay}
                    onValueChange={setSearchDay}
                    items={days}
                    placeholder="日: すべて"
                  />
                </View>
                {/* 色とジャンルのPicker */}
                <View style={styles.colorGenreContainer}>
                  <CustomPicker
                    value={color}
                    onValueChange={setColor}
                    items={colors}
                    placeholder="色で絞り込み: すべての色"
                  />
                  <CustomPicker
                    value={genre}
                    onValueChange={setGenre}
                    items={genres}
                    placeholder="ジャンルで絞り込み: すべてのジャンル"
                  />
                </View>
              </View>
              <TouchableOpacity style={styles.searchButtonContainer} onPress={handleSearch}>
                <LinearGradient
                  // グラデーションの色を調整するには、colors配列の値を変更してください。例えば ['#1E40AF', '#3B82F6'] を ['#yourLeftColor', '#yourRightColor'] に置き換え
                  colors={['#1E40AF', '#3B82F6']}
                  start={{x: 0, y: 0}} // 左から始まる横方向グラデーション
                  end={{x: 1, y: 0}}   // 右に向かってグラデーション
                  style={styles.searchButton}
                >
                  <Text style={styles.searchButtonText}>検索を実行</Text>
                  <Ionicons name="arrow-forward-circle-outline" size={20} color="#FFF" style={{ marginLeft: 10 }} />
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {/* 検索結果セクション */}
            <View style={styles.resultsSection}>
              {isSearched ? (
                <FlatList
                  data={filteredItems}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={false}
                  ListHeaderComponent={
                    <Text style={styles.resultsTitle}>検索結果 ({filteredItems.length}件)</Text>
                  }
                  ListEmptyComponent={
                    <View style={styles.emptyState}>
                      <Ionicons name="search-outline" size={40} color="#1E40AF" />
                      <Text style={styles.placeholder}>
                        検索条件に該当する落とし物はありません。
                      </Text>
                    </View>
                  }
                  renderItem={renderItem}
                />
              ) : (
                <View style={styles.emptyState}>
                  <Ionicons name="search-outline" size={40} color="#1E40AF" />
                  <Text style={styles.placeholder}>検索ボタンを押して結果を表示してください。</Text>
                </View>
              )}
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
    paddingTop: 60,  // ← qrcode.tsxと同じ固定余白でヘッダー埋もれを解決
  },
  content: {
    flex: 1,
    // 余白なし → ヘッダー直下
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
  searchCard: {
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
    fontSize: 24,
    fontWeight: "800",
    color: "#1E40AF",
    textAlign: 'center',
    marginBottom: 20,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 20,
    height: 50,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1E40AF',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  filterOptions: {
    marginBottom: 20,
  },
  datePickerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  colorGenreContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  pickerWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 16,
    height: 56,
    marginHorizontal: 4,
  },
  pickerText: {
    fontSize: 16,
    flex: 1,
    flexShrink: 1,
    marginRight: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  placeholderText: {
    color: '#64748B',
  },
  selectedText: {
    color: '#1E40AF',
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
    borderRadius: 12,
    width: '85%',
    maxHeight: '60%',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  modalItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalPlaceholderItem: {
    backgroundColor: '#F8FAFC',
  },
  modalItemText: {
    fontSize: 16,
    color: '#1E40AF',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  modalPlaceholderText: {
    color: '#64748B',
    fontStyle: 'italic',
  },
  searchButtonContainer: {
    borderRadius: 16,
    overflow: 'hidden', // グラデーションの端を丸くするために必要
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  searchButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderRadius: 16,
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  resultsSection: {
    flex: 1,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
    color: '#1E40AF',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  card: {
    marginBottom: 12,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#1E40AF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  info: { flex: 1 },
  name: { 
    fontWeight: '800', 
    fontSize: 18, 
    marginBottom: 8, 
    color: '#1E40AF',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  detailsText: { 
    fontSize: 14, 
    color: '#475569',
    marginBottom: 4,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },
  placeholder: { 
    textAlign: 'center', 
    color: '#64748B', 
    marginTop: 12, 
    fontSize: 16,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
});