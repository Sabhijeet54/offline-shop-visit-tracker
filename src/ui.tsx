import { Pressable, StyleSheet, Text } from "react-native";
import { Plus, Check } from "lucide-react-native";
export const green = "#164c3e";
const ink = "#182f29",
  border = "#dce2da";
export function Action({
  text,
  onPress,
  disabled = false,
}: {
  text: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const Icon = text === "Log new visit" ? Plus : Check;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.row,
        {
          backgroundColor: green,
          padding: 17,
          borderRadius: 16,
          justifyContent: "center",
          opacity: pressed || disabled ? 0.65 : 1,
        },
      ]}
    >
      <Icon color="white" size={21} />
      <Text style={{ color: "white", fontSize: 16, fontWeight: "700" }}>
        {text}
      </Text>
    </Pressable>
  );
}
export const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  title: {
    color: ink,
    fontSize: 31,
    fontWeight: "800",
    letterSpacing: -1,
    marginTop: 23,
    marginBottom: 6,
  },
  label: {
    color: ink,
    fontSize: 15,
    fontWeight: "700",
    marginTop: 22,
    marginBottom: 10,
  },
  small: { fontSize: 13, color: "#596b64", lineHeight: 19, fontWeight: "400" },
  link: { color: green, fontSize: 14, fontWeight: "600" },
  input: {
    padding: 15,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: border,
    backgroundColor: "white",
    color: ink,
    fontSize: 16,
  },
  option: {
    flexGrow: 1,
    flexBasis: "46%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: border,
    paddingHorizontal: 10,
    paddingVertical: 16,
    backgroundColor: "white",
  },
  radio: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#a1afa6",
    justifyContent: "center",
    alignItems: "center",
  },
  thumb: { height: 49, width: 49, borderRadius: 10 },
  error: { fontSize: 14, color: "#a53925", marginTop: 12 },
  panel: {
    backgroundColor: "white",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: border,
    marginBottom: 12,
    gap: 10,
  },
  badge: {
    flexDirection: "row",
    gap: 5,
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
});
