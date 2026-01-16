// firebaseConfig.example.ts
// Copy this file to firebaseConfig.ts and fill in your actual Firebase configuration
import { getApp, getApps, initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import "react-native-url-polyfill/auto";

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "your_api_key_here",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "your_auth_domain_here",
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL || "your_database_url_here",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "your_project_id_here",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "your_storage_bucket_here",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "your_messaging_sender_id_here",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "your_app_id_here",
};

// getApps()を使って、すでに初期化されている場合は再利用
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const db = getDatabase(app);
export { app };
export const database = getDatabase(app);
