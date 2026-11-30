# SahaVani (ಸಹವಾಣಿ) — Voice-First Kannada–English Clinical Bridge

**SahaVani** is an accessible, voice-first clinical communication bridge designed for rural and elderly Kannada-speaking patients and English-speaking clinicians. It requires **zero API keys** and **zero `.env` configuration** — running 100% in the browser using native Web Speech APIs (`SpeechRecognition` & `speechSynthesis`) with a `no-referrer` Kannada audio fallback.

---

## The Problem

In many rural clinics across Karnataka, elderly and non-literate patients describe symptoms naturally in colloquial Kannada (e.g., *"ಬಲಗಡೆಗೆ ಎಳೆಯುವ ಹಾಗೆ ನೋವು"*, *"ಹುಳಿ ತೇಗು"*), while clinicians document consultations in structured English SOAP notes and prescribe care instructions that patients may struggle to read or remember.

## How SahaVani Works

1. **1-Tap Role Selection Entry Gate (No PIN / Password):**
   - **Patient App (`ನಾನು ರೋಗಿ — ರೋಗಿಯ ಧ್ವನಿ ಸೇವೆ`):** A 100% Kannada, zero-reading-required voice interface with high-contrast cards, large tactile buttons, automatic spoken guidance, and color-coded confirmation (`ಹೌದು, ಸರಿ ಇದೆ` in green vs. `ಮತ್ತೆ ಹೇಳಿ` in coral).
   - **Doctor Portal (`Clinician Portal — Doctor Dashboard`):** A 100% English clinical workstation showing the incoming patient's Kannada transcript, English translation, highlighted 2D SVG **Body Pain Map** (with anatomical codes like `RLQ`), longitudinal visit comparison, and an editable **Clinical SOAP Note** with 1-click copy.
2. **Dynamic Bilingual Voice & Symptom Bridge:**
   - **Dual-Ready Mic (`kn-IN` → `en-IN`):** Starts listening in Kannada (`kn-IN`) and seamlessly switches to Indian English (`en-IN`) if no Kannada speech result arrives within 3 seconds, mapping both Kannada and English symptom phrases to Kannada patient cards and the Body Pain Map.
   - **Kannada Audio Output:** Uses native Kannada voices (`Microsoft Sapna/Gagan` in Edge or `Google Kannada` in Chrome) via `window.speechSynthesis`, and falls back to `no-referrer` Kannada TTS audio when no local Kannada voice is installed — never reading Kannada script with an English voice.
   - **Doctor-to-Patient Care Loop:** Clinicians speak or select English care instructions (e.g., *"Do not lift anything heavy and take rest"* → *"ಭಾರವಾದ ವಸ್ತುಗಳನ್ನು ಎತ್ತಬೇಡಿ ಮತ್ತು ಚೆನ್ನಾಗಿ ವಿಶ್ರಾಂತಿ ತೆಗೆದುಕೊಳ್ಳಿ."*). Returning to the Patient App immediately reads the doctor's Kannada care plan aloud with a **🔊 ಮತ್ತೆ ಕೇಳಿ** replay button and a **+ ಹೊಸ ತೊಂದರೆ ಹೇಳಿ** reset button.

---

## Run Locally (2 Commands)

```bash
npm install
npm run dev
```

Then open the local URL printed by Vite (typically `http://localhost:5173/`).

> **Browser Recommendation:** Use **Google Chrome** or **Microsoft Edge** (desktop) for full `SpeechRecognition` and Kannada `speechSynthesis` voice support. No `.env` file or external API keys are needed; sample voice presets are also built in for instant 1-tap testing without a microphone.

## Production Build

```bash
npm run build
```
