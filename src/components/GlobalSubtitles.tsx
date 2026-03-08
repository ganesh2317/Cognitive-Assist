import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import SubtitleOverlay from "./SubtitleOverlay";

const GlobalSubtitles = () => {
  const { isListening, transcript, interimTranscript, startListening, stopListening, supported } = useSpeechRecognition();

  if (!supported) return null;

  const toggle = () => {
    if (isListening) stopListening();
    else startListening();
  };

  return (
    <div className="fixed inset-x-0 bottom-20 z-50 pointer-events-none">
      <div className="relative pointer-events-auto">
        <SubtitleOverlay
          transcript={transcript}
          interimTranscript={interimTranscript}
          isListening={isListening}
          onToggle={toggle}
        />
      </div>
    </div>
  );
};

export default GlobalSubtitles;
