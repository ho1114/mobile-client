import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { Button, StyleSheet, Text, View } from "react-native";
// HeaderとSidebarのインポート
import Header from "../management_item/header";
import Sidebar from "../management_item/sidebar";

// index.tsxからの定数をコピー
const SIDEBAR_WIDTH = 200;
const HEADER_HEIGHT = 60;

export default function LostItemDeleteResult() {
  const router = useRouter();
  // adminIdを取得できるように修正
  const { name, adminId } = useLocalSearchParams<{ name: string, adminId: string }>(); 

  return (
    <>
      {/* 1. Header (固定表示) */}
      <Header currentPageLink="lostitem_delete_result.tsx" /> 

      {/* 2. Sidebar (固定表示) */}
      <Sidebar adminId={adminId as string} />

      {/* 3. メインコンテンツコンテナ（Headerの下、Sidebarの右） */}
      <View style={styles.mainLayoutContainer}>
        {/* 従来のコンテンツ全体。この中で中央寄せを実現 */}
        <View style={styles.contentContainer}>
          <Text style={styles.title}>削除が完了しました</Text>
          <Text style={styles.message}>
            以下の落とし物が削除されました。
          </Text>
          <Text style={styles.itemName}>{name}</Text>
          <View style={styles.buttonContainer}>
            <Button
              title="OK"
              color="#800080"
              onPress={() => router.replace('/management/manager_lost_item/manager_lostitem_list')}
            />
          </View>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  // 新しいメインレイアウトコンテナ: HeaderとSidebarの領域を避けて絶対配置
  mainLayoutContainer: {
    position: 'absolute',
    top: HEADER_HEIGHT,
    left: SIDEBAR_WIDTH,
    right: 0,
    bottom: 0,
    backgroundColor: 'white',
  },
  // 従来のcontainerの機能を継承し、新しいコンテナ内で中央寄せを実現
  contentContainer: {
    flex: 1, // mainLayoutContainer全体に広がる
    padding: 20,
    backgroundColor: "#fff",
    justifyContent: "center", // 垂直方向中央寄せ
    alignItems: "center", // 水平方向中央寄せ
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
  },
  message: {
    fontSize: 18,
    marginBottom: 10,
    textAlign: "center",
  },
  itemName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 30,
  },
  buttonContainer: {
    width: "80%",
  },
});