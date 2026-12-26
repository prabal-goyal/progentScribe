import { useEffect, useRef, useState } from "react";
import { useWakeLock } from "./use-wake-lock";
import { AUDIO_BITS_PER_SECOND, MAX_AUDIO_BYTES, MAX_RECORDING_SECONDS } from "@/lib/recording";

const PREFERRED_TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];
const LEVEL_INTERVAL_MS = 100;
/** Loudness (0 to 1) above room hiss. Low, so quiet patients still count. */
const SPEECH_LEVEL = 0.008;
const SPEECH_READINGS_NEEDED = 3;
/** Enough bars to fill the widest recording panel. */
const LEVELS_SHOWN = 96;
const SILENCE: number[] = Array.from({ length: LEVELS_SHOWN }, () => 0);

export type RecorderStatus = "idle" | "starting" | "recording" | "paused";

export interface Recording {
  audio: Blob;
  heardSpeech: boolean;
}

interface Session {
  recorder: MediaRecorder;
  stream: MediaStream;
  context: AudioContext;
  timer: number;
}

function microphoneError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") {
    return "The microphone is blocked. Allow it in your browser's address bar, or type the visit below.";
  }
  if (name === "NotFoundError") return "No microphone was found. Connect one, or type the visit below.";
  return "The microphone couldn't start. Close other apps using it, or type the visit below.";
}

function loudness(analyser: AnalyserNode, samples: Float32Array<ArrayBuffer>): number {
  analyser.getFloatTimeDomainData(samples);
  const sum = samples.reduce((total, sample) => total + sample * sample, 0);
  return Math.sqrt(sum / samples.length);
}

function release(session: Session): void {
  window.clearInterval(session.timer);
  session.stream.getTracks().forEach((track) => track.stop());
  void session.context.close();
}

export function useRecorder() {
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [seconds, setSeconds] = useState(0);
  const [levels, setLevels] = useState(SILENCE);
  const [heardSpeech, setHeardSpeech] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sessionRef = useRef<Session | null>(null);
  useWakeLock(status === "recording" || status === "paused");

  useEffect(
    () => () => {
      const session = sessionRef.current;
      if (!session) return;
      session.recorder.onstop = null;
      release(session);
    },
    [],
  );

  /** Resolves to false when the microphone could not start. */
  async function start(onComplete: (recording: Recording) => void): Promise<boolean> {
    setError(null);
    setSeconds(0);
    setLevels(SILENCE);
    setHeardSpeech(false);
    setStatus("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Float32Array(analyser.fftSize);

      const recorder = new MediaRecorder(stream, {
        mimeType: PREFERRED_TYPES.find((type) => MediaRecorder.isTypeSupported(type)),
        audioBitsPerSecond: AUDIO_BITS_PER_SECOND,
      });
      const chunks: Blob[] = [];
      let bytes = 0;
      let elapsedMs = 0;
      let speechReadings = 0;

      const timer = window.setInterval(() => {
        if (recorder.state !== "recording") return;
        elapsedMs += LEVEL_INTERVAL_MS;
        const current = loudness(analyser, samples);
        if (current > SPEECH_LEVEL) speechReadings += 1;
        setLevels((previous) => [...previous.slice(1), current]);
        setHeardSpeech(speechReadings >= SPEECH_READINGS_NEEDED);
        setSeconds(Math.floor(elapsedMs / 1000));
        if (elapsedMs >= MAX_RECORDING_SECONDS * 1000) recorder.stop();
      }, LEVEL_INTERVAL_MS);

      const session: Session = { recorder, stream, context, timer };
      sessionRef.current = session;

      recorder.ondataavailable = (event) => {
        chunks.push(event.data);
        bytes += event.data.size;
        // Leave room for the final chunk.
        if (bytes > MAX_AUDIO_BYTES * 0.95 && recorder.state !== "inactive") recorder.stop();
      };
      // Also runs if the microphone is unplugged, so the audio so far is kept.
      recorder.onstop = () => {
        release(session);
        sessionRef.current = null;
        setStatus("idle");
        onComplete({
          audio: new Blob(chunks, { type: recorder.mimeType }),
          heardSpeech: speechReadings >= SPEECH_READINGS_NEEDED,
        });
      };
      recorder.start(1000);
      setStatus("recording");
      return true;
    } catch (cause) {
      setStatus("idle");
      setError(microphoneError(cause));
      return false;
    }
  }

  function pause() {
    sessionRef.current?.recorder.pause();
    setStatus("paused");
  }

  function resume() {
    sessionRef.current?.recorder.resume();
    setStatus("recording");
  }

  function stop() {
    sessionRef.current?.recorder.stop();
  }

  return { status, seconds, levels, heardSpeech, error, start, pause, resume, stop };
}
