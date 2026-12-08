import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, View } from "react-native";
import { FictionalNotice } from "./src/components/fictional-notice";

export default function App() {
  return (
    <View style={styles.screen}>
      <View style={styles.content}>
        <Text accessibilityRole="header" style={styles.heading}>
          International mobility
        </Text>
        <Text style={styles.body}>Choose where you will spend your fourth year abroad.</Text>
      </View>
      <FictionalNotice />
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#ffffff", paddingHorizontal: 24, paddingVertical: 48 },
  content: { flex: 1, justifyContent: "center", gap: 12 },
  heading: { fontSize: 28, fontWeight: "700", color: "#1a1a1a" },
  body: { fontSize: 16, color: "#1a1a1a" },
});
