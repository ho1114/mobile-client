import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function Layout() {
  return (
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="management/index" options={{ headerShown: false, title: "管理ダッシュボード" }} />
        <Stack.Screen name="client/index" options={{ headerShown: false, title: "住人ダッシュボード" }} />
        <Stack.Screen
          name="management/resident_management/ma_screen"
          options={{ headerShown: false, title: "住人管理" }}
        />
        <Stack.Screen
          name="management/resident_management/resident_registration"
          options={{ headerShown: false, title: "住人登録" }}
        />
        <Stack.Screen
          name="management/resident_management/resident_registration_result"
          options={{ headerShown: false, title: "登録結果" }}
        />
        <Stack.Screen
          name="management/resident_management/resident_list"
          options={{ headerShown: false, title: "住人一覧" }}
        />
        <Stack.Screen
          name="management/resident_management/resident_detail"
          options={{ headerShown: false, title: "住人詳細" }}
        />
        <Stack.Screen
          name="management/resident_management/resident_delete"
          options={{ headerShown: false, title: "削除確認" }}
        />
        <Stack.Screen name="qrcode" options={{ headerShown: false, title: "QRコード生成" }} />
      </Stack>
    </SafeAreaProvider>
  );
}
