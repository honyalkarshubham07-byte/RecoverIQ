import "server-only";
import type { SpeechProvider } from "./types";

const SAMPLES: Record<string, string> = {
  "en-IN": "My salary was delayed, I will pay next week.",
  "hi-IN": "मेरी तनख्वाह देर से आई है, अगले हफ़्ते पैसे दे दूँगा।",
  "mr-IN": "माझा पगार उशिरा झाला, पुढच्या आठवड्यात पैसे देतो.",
  "kn-IN": "ನನ್ನ ಸಂಬಳ ತಡವಾಗಿದೆ, ಮುಂದಿನ ವಾರ ಹಣ ಕೊಡುತ್ತೇನೆ.",
  "gu-IN": "મારો પગાર મોડો આવ્યો છે, આવતા અઠવાડિયે ચૂકવી દઈશ.",
};

export const mockProvider: SpeechProvider = {
  name: "mock",
  async transcribe({ language }) {
    const lang = language === "unknown" ? "en-IN" : language;
    return { text: SAMPLES[lang] ?? SAMPLES["en-IN"], language: lang };
  },
};