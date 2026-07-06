import React, { useState, useEffect, useRef } from 'react';
import { Mic, Square, Play, Pause, X, Loader2, AlertCircle } from 'lucide-react';

const VoiceRecorderModal = ({ isOpen, onClose, onUploadSuccess, noteId }) => {
  const [status, setStatus] = useState('IDLE'); // IDLE | RECORDING | PAUSED | PROCESSING | ERROR
  const [errorMessage, setErrorMessage] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [processingState, setProcessingState] = useState(''); // 'TRANSCRIBING' | 'FORMATTING'

  const mediaRecorderRef = useRef(null);
  const audioStreamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  // Clean up recording on unmount
  useEffect(() => {
    return () => {
      stopTimer();
      cleanupMediaStream();
    };
  }, []);

  const cleanupMediaStream = () => {
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach(track => track.stop());
      audioStreamRef.current = null;
    }
  };

  const startTimer = () => {
    stopTimer();
    timerRef.current = setInterval(() => {
      setElapsedSeconds(prev => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const formatTime = (totalSeconds) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  const startRecording = async () => {
    try {
      setErrorState('');
      chunksRef.current = [];
      setElapsedSeconds(0);

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm'
      });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        await handleAudioUpload(audioBlob);
      };

      mediaRecorder.start(250); // Slice chunks every 250ms
      setStatus('RECORDING');
      startTimer();
    } catch (err) {
      console.error('Failed to access microphone', err);
      setErrorState('Could not access your microphone. Please check your browser permissions.');
    }
  };

  const pauseRecording = () => {
    if (mediaRecorderRef.current && status === 'RECORDING') {
      mediaRecorderRef.current.pause();
      setStatus('PAUSED');
      stopTimer();
    }
  };

  const resumeRecording = () => {
    if (mediaRecorderRef.current && status === 'PAUSED') {
      mediaRecorderRef.current.resume();
      setStatus('RECORDING');
      startTimer();
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && (status === 'RECORDING' || status === 'PAUSED')) {
      mediaRecorderRef.current.stop();
      stopTimer();
      cleanupMediaStream();
      setStatus('PROCESSING');
      setProcessingState('TRANSCRIBING');
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
    }
    stopTimer();
    cleanupMediaStream();
    chunksRef.current = [];
    setStatus('IDLE');
    setElapsedSeconds(0);
    onClose();
  };

  const setErrorState = (msg) => {
    setErrorMessage(msg);
    setStatus(msg ? 'ERROR' : 'IDLE');
  };

  const handleAudioUpload = async (audioBlob) => {
    setProcessingState('TRANSCRIBING');
    try {
      // Import API locally to prevent circular/init order issues
      const { aiAPI } = await import('../services/api');
      
      // Step 1: Upload and Transcribe via Whisper
      const response = await aiAPI.transcribeVoice(noteId, audioBlob);
      
      setProcessingState('FORMATTING');
      
      const { formattedText } = response.data;
      if (formattedText) {
        onUploadSuccess(formattedText);
        cancelRecording();
      } else {
        throw new Error('Transcriber returned empty formatted result');
      }
    } catch (err) {
      console.error('Transcription upload failed', err);
      setErrorState(err.response?.data?.error || err.message || 'Failed to upload or transcribe your audio.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 select-none">
      <div className="w-full max-w-[360px] bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden flex flex-col items-center p-6 space-y-6 text-white text-center font-sans">
        {/* Header */}
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center space-x-1.5 text-slate-300">
            <Mic size={14} className={status === 'RECORDING' ? 'text-rose-500 animate-pulse' : ''} />
            <span className="text-[10px] font-bold uppercase tracking-wider">AI Voice Transcriber</span>
          </div>
          <button 
            onClick={cancelRecording} 
            disabled={status === 'PROCESSING'}
            className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* State Indicators & Graphics */}
        <div className="h-28 flex flex-col items-center justify-center w-full">
          {status === 'IDLE' && (
            <div className="flex flex-col items-center space-y-2">
              <div className="w-14 h-14 bg-slate-800 border border-slate-700/60 rounded-full flex items-center justify-center hover:bg-slate-700/50 transition-colors cursor-pointer" onClick={startRecording}>
                <Mic size={24} className="text-slate-300" />
              </div>
              <span className="text-[10px] text-slate-400 font-medium">Click to start recording</span>
            </div>
          )}

          {status === 'RECORDING' && (
            <div className="flex flex-col items-center space-y-3">
              {/* Voice wave simulation */}
              <div className="flex items-center justify-center space-x-1 h-6">
                {[...Array(6)].map((_, i) => (
                  <div 
                    key={i} 
                    className="w-1 bg-rose-500 rounded-full animate-bounce"
                    style={{ 
                      height: `${[14, 24, 18, 22, 16, 12][i]}px`,
                      animationDuration: `${[0.6, 0.9, 0.7, 0.8, 0.5, 0.7][i]}s`,
                      animationDelay: `${i * 0.1}s`
                    }}
                  />
                ))}
              </div>
              <span className="text-[10px] text-rose-400 font-semibold tracking-wider uppercase animate-pulse">RECORDING</span>
            </div>
          )}

          {status === 'PAUSED' && (
            <div className="flex flex-col items-center space-y-2">
              <span className="text-slate-400"><Pause size={20} /></span>
              <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase">PAUSED</span>
            </div>
          )}

          {status === 'PROCESSING' && (
            <div className="flex flex-col items-center space-y-3">
              <Loader2 className="animate-spin text-indigo-400" size={32} />
              <span className="text-xs font-semibold text-indigo-300 animate-pulse">
                {processingState === 'TRANSCRIBING' ? 'Transcribing speech...' : 'Formatting meeting notes...'}
              </span>
              <span className="text-[9px] text-slate-400">Processing audio with Groq Whisper & Llama-3 AI</span>
            </div>
          )}

          {status === 'ERROR' && (
            <div className="flex flex-col items-center space-y-2 text-rose-400">
              <AlertCircle size={28} />
              <p className="text-[10px] leading-relaxed max-w-[260px]">{errorMessage}</p>
            </div>
          )}
        </div>

        {/* Timer */}
        {status !== 'PROCESSING' && status !== 'ERROR' && (
          <div className="text-2xl font-bold tracking-widest text-slate-100 font-mono">
            {formatTime(elapsedSeconds)}
          </div>
        )}

        {/* Controls */}
        <div className="w-full flex justify-center gap-4">
          {status === 'IDLE' && (
            <button
              onClick={startRecording}
              className="px-6 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-lg text-xs font-bold shadow-lg transition-all active:scale-[0.98] cursor-pointer"
            >
              Start Recording
            </button>
          )}

          {status === 'RECORDING' && (
            <>
              <button
                onClick={pauseRecording}
                className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                <Pause size={12} />
                Pause
              </button>
              <button
                onClick={stopRecording}
                className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-lg shadow-rose-900/30"
              >
                <Square size={12} />
                Stop & Transcribe
              </button>
            </>
          )}

          {status === 'PAUSED' && (
            <>
              <button
                onClick={resumeRecording}
                className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                <Play size={12} />
                Resume
              </button>
              <button
                onClick={stopRecording}
                className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-lg shadow-rose-900/30"
              >
                <Square size={12} />
                Stop & Transcribe
              </button>
            </>
          )}

          {status === 'ERROR' && (
            <button
              onClick={startRecording}
              className="px-6 py-2 bg-slate-800 hover:bg-slate-750 text-slate-200 rounded-lg text-xs font-bold transition-all cursor-pointer"
            >
              Try Again
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default VoiceRecorderModal;
