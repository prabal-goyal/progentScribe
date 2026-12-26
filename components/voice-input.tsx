import { useEffect, useRef, useState } from "react";
import { useLeaveWarning } from "@/hooks/use-leave-warning";
import { useRecorder, type Recording } from "@/hooks/use-recorder";
import { errorMessage, requestTranscript, type Speech } from "@/lib/api-client";
import { formatDuration, MAX_RECORDING_SECONDS } from "@/lib/recording";
import { MicIcon } from "./icons";
import { SoundWave } from "./sound-wave";
import { PRIMARY_BUTTON, SECONDARY_BUTTON, TEXT_BUTTON } from "./button-styles";

export type VoiceMode = "visit" | "dictation";

const SILENCE_WARNING_SECONDS = 5;
const TIME_WARNING_SECONDS = 30;

interface UnsentRecording {
  audio: Blob;
  mode: VoiceMode;
}

interface VoiceInputProps {
  hasTranscript: boolean;
  isDisabled: boolean;
  /** Null when the loaded patient has no made-up conversation. */
  onUseSample: (() => void) | null;
  onType: () => void;
  /** The backup for when nothing was recorded. Null once there is a prescription to edit. */
  onWriteByHand: (() => void) | null;
  onBusyChange: (isBusy: boolean) => void;
  onTranscribed: (speech: Speech, mode: VoiceMode) => void;
}

export function VoiceInput({ hasTranscript, isDisabled, onUseSample, onType, onWriteByHand, onBusyChange, onTranscribed }: VoiceInputProps) {
  const [mode, setMode] = useState<VoiceMode>("visit");
  const [unsent, setUnsent] = useState<UnsentRecording | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRecorder();
  const isRecording = recorder.status === "recording" || recorder.status === "paused";
  useLeaveWarning(isRecording || unsent !== null);

  // The doctor can answer questions while speech is processed, so a finished
  // recording must be handed to the newest callback, not the one it started with.
  const latestOnTranscribed = useRef(onTranscribed);
  useEffect(() => {
    latestOnTranscribed.current = onTranscribed;
  }, [onTranscribed]);

  function handleRecording({ audio, heardSpeech }: Recording, recordedMode: VoiceMode) {
    if (!heardSpeech) {
      setError("Nothing was heard, so no note was created. Check the microphone and record again.");
      onBusyChange(false);
      return;
    }
    const recording = { audio, mode: recordedMode };
    setUnsent(recording);
    void send(recording);
  }

  async function send(recording: UnsentRecording) {
    setIsSending(true);
    setError(null);
    onBusyChange(true);
    try {
      const speech = await requestTranscript(recording.audio);
      setUnsent(null);
      onBusyChange(false);
      latestOnTranscribed.current(speech, recording.mode);
    } catch (cause) {
      setError(errorMessage(cause));
      onBusyChange(false);
    } finally {
      setIsSending(false);
    }
  }

  async function begin(nextMode: VoiceMode) {
    setMode(nextMode);
    setError(null);
    onBusyChange(true);
    const hasStarted = await recorder.start((recording) => handleRecording(recording, nextMode));
    if (!hasStarted) onBusyChange(false);
  }

  const message = error ?? recorder.error;
  const remaining = MAX_RECORDING_SECONDS - recorder.seconds;

  return (
    <section aria-label="Voice" className="space-y-3">
      {isRecording && (
        <div className="screen-enter space-y-5 bg-white p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-3 text-xl font-semibold">
              <span aria-hidden className={`size-3.5 rounded-full bg-red-700 ${recorder.status === "recording" ? "record-dot" : "opacity-40"}`} />
              {recorder.status === "paused" ? "Paused" : mode === "visit" ? "Recording the visit" : "Recording your summary"}
            </p>
            <p className="text-4xl font-bold tabular-nums" aria-label="Recorded time">
              {formatDuration(recorder.seconds)}
            </p>
          </div>
          <div className={recorder.status === "paused" ? "opacity-30" : ""}>
            <SoundWave levels={recorder.levels} />
          </div>
          {!recorder.heardSpeech && recorder.seconds >= SILENCE_WARNING_SECONDS && (
            <p role="alert" className="text-sm font-medium text-red-900">
              We can&apos;t hear anything yet. Check the microphone.
            </p>
          )}
          {remaining <= TIME_WARNING_SECONDS && (
            <p role="alert" className="text-sm font-medium text-red-900">
              Recording stops in {remaining} seconds. Everything so far is kept.
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={SECONDARY_BUTTON}
              onClick={recorder.status === "paused" ? recorder.resume : recorder.pause}
            >
              {recorder.status === "paused" ? "Resume" : "Pause"}
            </button>
            <button type="button" className={PRIMARY_BUTTON} onClick={recorder.stop}>
              {mode === "visit" ? "Finish visit" : "Finish"}
            </button>
          </div>
        </div>
      )}

      {!isRecording && !unsent && (
        <div className="grid gap-2">
          {!hasTranscript && (
            <button type="button" className={`${PRIMARY_BUTTON} flex min-h-16 items-center justify-center gap-3 text-xl`} disabled={isDisabled} onClick={() => void begin("visit")}>
              <MicIcon className="size-6" />
              {recorder.status === "starting" ? "Starting the microphone…" : "Start recording"}
            </button>
          )}
          {hasTranscript && (
            <button type="button" className={`${SECONDARY_BUTTON} flex items-center justify-center gap-2`} disabled={isDisabled} onClick={() => void begin("dictation")}>
              <MicIcon />
              Dictate what wasn&apos;t said
            </button>
          )}
          {!hasTranscript && (
            <>
              <p className="text-sm text-stone-700">Ask the patient before you record. Up to 5 minutes.</p>
              <div className="flex flex-wrap gap-x-6">
                <button type="button" className={TEXT_BUTTON} disabled={isDisabled} onClick={() => void begin("dictation")}>
                  Dictate instead
                </button>
                <button type="button" className={TEXT_BUTTON} disabled={isDisabled} onClick={onType}>
                  Type or paste instead
                </button>
                {onWriteByHand && (
                  <button type="button" className={TEXT_BUTTON} disabled={isDisabled} onClick={onWriteByHand}>
                    Write the prescription by hand
                  </button>
                )}
                {onUseSample && (
                  <button type="button" className={TEXT_BUTTON} disabled={isDisabled} onClick={onUseSample}>
                    Use a made-up conversation
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {isSending && (
        <p role="status" className="screen-enter flex items-center gap-3 bg-white p-6 text-xl font-semibold">
          <span aria-hidden className="record-dot size-3.5 rounded-full bg-pen" />
          Turning speech into text…
        </p>
      )}

      {message && (
        <p role="alert" className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          {message}
        </p>
      )}
      {unsent && !isSending && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={PRIMARY_BUTTON} onClick={() => void send(unsent)}>
            Try again
          </button>
          <button type="button" className={SECONDARY_BUTTON} onClick={() => { setUnsent(null); setError(null); }}>
            Delete recording
          </button>
          {onWriteByHand && (
            <button type="button" className={`${SECONDARY_BUTTON} col-span-2`} onClick={onWriteByHand}>
              Write the prescription by hand
            </button>
          )}
        </div>
      )}
    </section>
  );
}
