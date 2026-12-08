import { StyleSheet, Text } from "react-native";

export function FictionalNotice() {
  return (
    <Text accessibilityRole="text" style={styles.notice}>
      Educational project: fictional partnerships.{" "}
      {/* accessibilityLanguage is iOS-only in React Native: a known TalkBack gap (docs/technical). */}
      <Text accessibilityLanguage="fr">« Projet pédagogique : partenariats fictifs »</Text>
    </Text>
  );
}

const styles = StyleSheet.create({
  notice: { fontSize: 14, color: "#3d3d3d" },
});
