import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput, TouchableOpacity,
    View
} from 'react-native';

// --- 仮の検索結果データ ---
const DUMMY_RESULTS = [
  { id: '1', item: '黒い財布', time: '10:30 AM', location: 'エントランス中央', status: 'ALERT' },
  { id: '2', item: '青い傘', time: '14:15 PM', location: '宅配ボックス前', status: 'NORMAL' },
  { id: '3', item: '車の鍵', time: '08:00 AM', location: '自動ドア付近', status: 'NORMAL' },
];

export default function LostAndFoundScreen() {
  const [searchText, setSearchText] = useState('');
  const [results, setResults] = useState<typeof DUMMY_RESULTS>([]);
  const [isSearching, setIsSearching] = useState(false);

  // 🔍 検索処理
  const handleSearch = () => {
    if (searchText.length < 2) {
      Alert.alert("エラー", "2文字以上入力してください。");
      return;
    }

    setIsSearching(true);
    setResults([]);

    // 検索シミュレーション（API通信の代わり）
    setTimeout(() => {
      const filtered = DUMMY_RESULTS.filter(r => r.item.includes(searchText));
      setResults(
        filtered.length > 0
          ? filtered
          : [{ id: '99', item: '該当なし', time: '', location: '', status: 'NOT_FOUND' }]
      );
      setIsSearching(false);
    }, 1500);
  };

  // 📋 リストアイテム描画
  const renderItem = ({ item }: { item: any }) => (
    <View
      style={[
        styles.resultItem,
        item.status === 'NOT_FOUND' && { backgroundColor: '#FCE4EC', borderLeftColor: '#C62828' },
      ]}
    >
      <Text style={styles.itemTitle}>
        {item.item}
        {item.time ? ` (${item.time})` : ''}
      </Text>
      {item.location ? (
        <Text style={styles.itemDetail}>場所: {item.location}</Text>
      ) : (
        <Text style={styles.itemDetail}>該当する落とし物は見つかりませんでした。</Text>
      )}
    </View>
  );

  // 🔸 空リスト時のコンポーネント（安全な型対応）
  const renderEmpty = () => {
    if (isSearching) return null;
    return <Text style={styles.emptyText}>検索ボタンを押して開始してください。</Text>;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen
        options={{
          title: '落とし物検索',
          headerStyle: { backgroundColor: '#0064B4' },
          headerTintColor: 'white',
        }}
      />

      <View style={styles.container}>
        {/* 🔍 入力エリア */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={22} color="#555" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="探したい物を入力してください（例: 鍵, 財布）"
            value={searchText}
            onChangeText={setSearchText}
            autoCapitalize="none"
            returnKeyType="search"
            onSubmitEditing={handleSearch}
          />
        </View>

        {/* 🔘 検索ボタン */}
        <TouchableOpacity
          style={[styles.searchButton, isSearching && { opacity: 0.6 }]}
          onPress={handleSearch}
          disabled={isSearching}
        >
          {isSearching ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.searchButtonText}>映像から検索</Text>
          )}
        </TouchableOpacity>

        {/* 📋 検索結果 */}
        <Text style={styles.resultsHeader}>検索結果:</Text>

        <FlatList
          data={results}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={renderEmpty}
          style={styles.resultsList}
        />
      </View>
    </SafeAreaView>
  );
}

// --- 💅 スタイル定義 ---
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F9F9F9' },
  container: { flex: 1, padding: 20 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 50,
    marginBottom: 15,
  },
  searchInput: { flex: 1, fontSize: 15, color: '#333' },
  searchButton: {
    backgroundColor: '#0064B4',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  searchButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  resultsHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 25,
    marginBottom: 10,
    color: '#333',
  },
  resultsList: { flex: 1 },
  resultItem: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#0064B4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  itemTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  itemDetail: { fontSize: 12, color: '#777', marginTop: 3 },
  emptyText: { textAlign: 'center', marginTop: 50, color: '#888' },
});
