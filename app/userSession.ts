// userSession.ts
 
import AsyncStorage from '@react-native-async-storage/async-storage';
 
const USER_KEY = 'userSession';
 
// ユーザーセッションの型定義
export type UserSession = {
  userId: string;
  role: 'admin' | 'resident';
  easyPassword?: string; // 簡易パスワード (オプション)
};
 
/**
 * ログイン情報を永続ストレージに保存します。
 */
export const setUserSession = async (
    userId: string,
    role: 'admin' | 'resident',
    easyPassword?: string // 簡易パスワードを受け取る
): Promise<void> => {
  try {
    const session: UserSession = { userId, role, easyPassword };
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(session));
  } catch (e) {
    console.error("セッションの保存に失敗しました", e);
  }
};
 
/**
 * 永続ストレージからログイン情報を取得します。
 */
export const getUserSession = async (): Promise<UserSession | null> => {
  try {
    const jsonValue = await AsyncStorage.getItem(USER_KEY);
    // 取得したJSON文字列をUserSession型に変換
    return jsonValue != null ? (JSON.parse(jsonValue) as UserSession) : null;
  } catch (e) {
    console.error("セッションの読み込みに失敗しました", e);
    return null;
  }
};
 
/**
 * ログイン情報を永続ストレージから削除します。（ログアウト用: 必要に応じて）
 */
export const clearUserSession = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(USER_KEY);
  } catch (e) {
    console.error("セッションの削除に失敗しました", e);
  }
};
 
 