import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput } from "react-native";
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { useState } from "react";

import { Button } from "@/components/Button";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { DESIGN, RAISED_SURFACE } from "@/constants/design";

import { useWorkNote } from "./hooks/useWorkNote";

export default function DictadoScreen() {
  const { error, note, saveAudio, saveNote, setNote } = useWorkNote();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);
  const [recordedUri, setRecordedUri] = useState<string | null>(null);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const [savingAudio, setSavingAudio] = useState(false);

  const toggleRecording = async () => {
    setRecordingError(null);
    try {
      if (recorderState.isRecording) {
        await recorder.stop();
        if (!recorder.uri) {
          throw new Error("No se encontró el archivo de la grabación.");
        }
        setRecordedUri(recorder.uri);
        return;
      }

      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setRecordingError("Autoriza el uso del micrófono para grabar la nota de voz.");
        return;
      }

      await recorder.prepareToRecordAsync();
      recorder.record();
      setRecordedUri(null);
    } catch (cause) {
      setRecordingError(cause instanceof Error ? cause.message : "No se pudo grabar la nota de voz.");
    }
  };

  const saveRecordedAudio = async () => {
    if (!recordedUri) return;
    setSavingAudio(true);
    try {
      await saveAudio(recordedUri);
    } finally {
      setSavingAudio(false);
    }
  };

  return (
    <KeyboardAvoidingView className="flex-1" style={{ backgroundColor: DESIGN.colors.canvas }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        contentContainerClassName="min-h-full items-center justify-center gap-6 p-6"
        keyboardShouldPersistTaps="handled"
      >
        <IconSymbol size={72} name="mic.fill" color={DESIGN.colors.brand} />
        <Text className="text-center text-lg" style={{ color: DESIGN.colors.text }}>Cuenta con tus palabras qué encontraste y qué hiciste.</Text>
        <Button
          text={recorderState.isRecording ? "Detener grabación" : recordedUri ? "Grabar de nuevo" : "Grabar nota de voz"}
          variant={recorderState.isRecording ? "danger" : "secondary"}
          onPress={() => void toggleRecording()}
          disabled={savingAudio}
          accessibilityHint={recorderState.isRecording ? "Detiene y prepara la nota de voz para guardarla." : "Graba una nota de voz sin necesidad de conexión."}
        />
        {recorderState.isRecording ? (
          <Text className="text-center text-sm" style={{ color: DESIGN.colors.textSecondary }}>
            Grabando: {Math.floor(recorderState.durationMillis / 1000)} s
          </Text>
        ) : null}
        {recordedUri ? (
          <Button
            text="Guardar nota de voz"
            onPress={() => void saveRecordedAudio()}
            loading={savingAudio}
            disabled={savingAudio}
          />
        ) : null}
        <TextInput keyboardAppearance="light" className="min-h-28 w-full rounded-2xl border p-3" style={{ color: DESIGN.colors.text, backgroundColor: DESIGN.colors.surface, borderColor: DESIGN.colors.border, borderRadius: DESIGN.radius.card, borderBottomWidth: 3, borderBottomColor: DESIGN.colors.borderSubtle, ...RAISED_SURFACE }} placeholder="Escribe qué encontraste y qué hiciste" placeholderTextColor={DESIGN.colors.textSecondary} multiline value={note} onChangeText={setNote} />
        {recordingError ? <Text className="text-sm" style={{ color: DESIGN.colors.error }}>{recordingError}</Text> : null}
        {error ? <Text className="text-sm" style={{ color: DESIGN.colors.error }}>{error}</Text> : null}
        <Button text="Guardar nota escrita" onPress={() => void saveNote()} className="w-full" disabled={recorderState.isRecording || savingAudio} />
        <Text className="text-center text-xs" style={{ color: DESIGN.colors.textSecondary }}>El reporte lo redacta el sistema después. Nadie lo escribe a mano.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}