import { useRef, useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Picker from "expo-image-picker";
import { Camera, Check, ArrowLeft } from "lucide-react-native";
import { outcomes, validate, type Draft } from "./queue";
import { s, green, Action } from "./ui";
export default function Form({
  save,
  back,
}: {
  save: (draft: Draft) => Promise<void>;
  back: () => void;
}) {
  const [shop, name] = useState(""),
    [notes, note] = useState(""),
    [outcome, choose] = useState<Draft["outcome"]>(),
    [photo, attach] = useState<string>(),
    [error, warn] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function capture() {
    warn("");
    try {
      if (
        Platform.OS !== "web" &&
        !(await Picker.requestCameraPermissionsAsync()).granted
      ) {
        warn("Allow camera access in Settings to take a photo.");
        return;
      }
      const options = {
        base64: true,
        quality: 0.35,
        mediaTypes: ["images"] as Picker.MediaType[],
      };
      const result =
        Platform.OS === "web"
          ? await Picker.launchImageLibraryAsync(options)
          : await Picker.launchCameraAsync(options);
      if (result.canceled) return;
      const asset = result.assets[0];
      const data =
        Platform.OS === "web" && asset.uri.startsWith("data:")
          ? asset.uri
          : "data:image/jpeg;base64," + (asset.base64 ?? "");
      if (data.length < 30 || data.length > 1200000) {
        warn("Choose a smaller photo (under 900 KB) or save without one.");
        return;
      }
      attach(data);
    } catch {
      warn("Could not open the camera or photo picker. You can still save.");
    }
  }
  async function submit() {
    if (lock.current) return;
    const issue = validate(shop, outcome ?? "");
    if (issue || !outcome) {
      warn(issue ?? "Choose an outcome.");
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      await save({ shop: shop.trim(), notes: notes.trim(), outcome, photo });
    } catch {
      warn(
        "Could not save. Free some storage or remove the photo and try again.",
      );
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <Pressable
        disabled={busy}
        onPress={back}
        accessibilityRole="button"
        style={s.row}
      >
        <ArrowLeft color={green} size={19} />
        <Text style={s.link}>Today’s visits</Text>
      </Pressable>
      <Text style={s.title}>Log new visit</Text>
      <Text style={s.label}>Shop name</Text>
      <TextInput
        accessibilityLabel="Shop name"
        placeholderTextColor="#73817d"
        placeholder="Enter shop name"
        value={shop}
        onChangeText={name}
        maxLength={80}
        style={s.input}
      />
      <Text style={s.label}>Outcome</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {outcomes.map((o) => (
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ checked: o === outcome }}
            key={o}
            onPress={() => choose(o)}
            style={[
              s.option,
              o === outcome && {
                backgroundColor: "#daeee1",
                borderColor: green,
              },
            ]}
          >
            <View
              style={[
                s.radio,
                o === outcome && { backgroundColor: green, borderColor: green },
              ]}
            >
              {o === outcome && <Check color="white" size={13} />}
            </View>
            <Text style={s.link}>{o}</Text>
          </Pressable>
        ))}
      </View>
      <View style={s.between}>
        <Text style={s.label}>
          Notes <Text style={s.small}> · Optional</Text>
        </Text>
        <Text style={s.small}>{notes.length}/500</Text>
      </View>
      <TextInput
        accessibilityLabel="Notes"
        placeholderTextColor="#73817d"
        placeholder="What happened during this visit?"
        value={notes}
        onChangeText={note}
        maxLength={500}
        multiline
        style={[s.input, { minHeight: 102, textAlignVertical: "top" }]}
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => (photo ? attach(undefined) : capture())}
        style={[
          s.row,
          s.input,
          { borderStyle: "dashed", justifyContent: "center", marginTop: 16 },
        ]}
      >
        {photo ? (
          <Image source={{ uri: photo }} style={s.thumb} />
        ) : (
          <Camera size={20} color={green} />
        )}
        <Text style={s.link}>
          {photo
            ? "Remove photo"
            : Platform.OS === "web"
              ? "Add shop photo"
              : "Take shop photo"}
        </Text>
      </Pressable>
      {error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      <View style={{ marginTop: 24 }}>
        <Action
          text={busy ? "Saving…" : "Save visit"}
          onPress={submit}
          disabled={busy}
        />
      </View>
      <Text style={[s.small, { textAlign: "center", marginVertical: 12 }]}>
        Saved on this device, even when offline.
      </Text>
    </>
  );
}
