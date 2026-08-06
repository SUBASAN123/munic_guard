
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Shield, Camera, AlertTriangle, CheckCircle, Info, Zap, RefreshCw, Navigation } from 'lucide-react';

interface LogEntry {
  id: string;
  time: string;
  message: string;
  type: 'info' | 'alert' | 'guidance' | 'warn';
}

const speakText = (text: string) => {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  }
};

const SafetyPortal: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [diagnostic, setDiagnostic] = useState<string>('System Ready');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [capturedFrames, setCapturedFrames] = useState<string[]>([]);
  const [safetyStatus, setSafetyStatus] = useState<'SAFE' | 'DANGEROUS' | 'UNKNOWN'>('UNKNOWN');
  const [safetyScore, setSafetyScore] = useState<number | null>(null);
  const [recommendation, setRecommendation] = useState<string | null>(null);
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [isLogsExpanded, setIsLogsExpanded] = useState(false);
  const [swipeRotation, setSwipeRotation] = useState(0);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const framesRef = useRef<string[]>([]);
  const touchStartX = useRef<number | null>(null);
  const lastCapturedRotation = useRef<number>(0);

  const addLog = (message: string, type: LogEntry['type'] = 'info') => {
    const newLog: LogEntry = {
      id: Math.random().toString(36).substr(2, 9),
      time: new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      message,
      type
    };
    setLogs(prev => [newLog, ...prev].slice(0, 15));
  };

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => console.log("GPS Location offline")
      );
    }
    // Auto-launch camera when safety portal is loaded
    startCamera();
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    setDiagnostic('Hardware Link...');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera API not supported.");
      }

      // Stop any existing stream
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } 
      });
      
      streamRef.current = stream;
      setIsActive(true);
      setDiagnostic('Optics Online');
      addLog("Safety Optics Synchronized", 'info');
      speakText("Safety portal activated. Rotate phone to scan environment.");

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err: any) {
      console.error("Camera access error:", err);
      const msg = err.name === 'NotAllowedError' ? "Permission Denied" : "Hardware Failure";
      setDiagnostic(msg);
      addLog(`Optics Error: ${msg}`, 'warn');
      speakText("Camera connection failed.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsActive(false);
    setIsScanning(false);
    setDiagnostic('Standby...');
  };

  const captureFrame = () => {
    if (!videoRef.current || !canvasRef.current) return null;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (video.readyState < 2) return null;

    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;

    canvas.width = 640;
    canvas.height = (height / width) * 640;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const frame = canvas.toDataURL('image/jpeg', 0.6).split(',')[1];
    if (frame) {
      framesRef.current.push(frame);
      setCapturedFrames([...framesRef.current]);
      return frame;
    }
    return null;
  };

  const startSafetyAudit = async () => {
    if (!streamRef.current) {
      addLog("Error: Optics not initialized", 'warn');
      speakText("Error. Camera not initialized.");
      return;
    }

    setIsScanning(true);
    setScanProgress(0);
    setSwipeRotation(0);
    lastCapturedRotation.current = 0;
    framesRef.current = [];
    setCapturedFrames([]);
    setSafetyStatus('UNKNOWN');
    setRecommendation(null);
    setSafetyScore(null);
    setDiagnostic('Scanning Environment...');
    addLog("Starting 360° Safety Assessment...", 'info');
    speakText("Scanning started. Please keep rotating your phone slowly 360 degrees.");

    const duration = 8000; // 8 seconds
    const start = Date.now();
    let lastAnnouncedProgress = 0;

    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const timeProgress = (elapsed / duration) * 100;
      
      // Use the maximum of time progress or swipe progress
      const progress = Math.min(100, Math.max(timeProgress, (swipeRotation / 360) * 100));
      setScanProgress(progress);

      // Rotation guide logic
      const rotationStep = Math.floor((progress / 100) * 360);
      setDiagnostic(`Rotate: ${rotationStep}°`);

      // Accessibility updates during scan
      const progressInt = Math.floor(progress);
      if (progressInt >= lastAnnouncedProgress + 25 && progressInt < 100) {
        lastAnnouncedProgress = Math.floor(progressInt / 25) * 25;
        speakText(`Scanning ${lastAnnouncedProgress} percent.`);
      }

      // Capture frame every 45 degrees (8 frames total)
      if (rotationStep >= lastCapturedRotation.current + 45 && framesRef.current.length < 8) {
        if (captureFrame()) {
          lastCapturedRotation.current = rotationStep;
          addLog(`Sector ${framesRef.current.length}/8 Captured`, 'info');
        }
      }

      if (progress >= 100) {
        clearInterval(interval);
        setIsScanning(false);
        setIsAnalyzing(true);
        speakText("Scanning complete. Auditing safety list.");
        runAIAnalysis(framesRef.current);
      }
    }, 100);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!isScanning) return;
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isScanning || touchStartX.current === null) return;
    const currentX = e.touches[0].clientX;
    const diff = touchStartX.current - currentX;
    
    // Sensitivity: 1 pixel = 0.5 degrees
    const newRotation = Math.min(360, Math.max(swipeRotation, swipeRotation + diff * 0.5));
    setSwipeRotation(newRotation);
    touchStartX.current = currentX;
  };

  const handleTouchEnd = () => {
    touchStartX.current = null;
  };

  const handleViewportClick = () => {
    if (!isActive) {
      startCamera();
    } else if (!isScanning && !isAnalyzing) {
      startSafetyAudit();
    }
  };

  const runAIAnalysis = async (frames: string[]) => {
    if (!process.env.GEMINI_API_KEY) {
      addLog("Analysis Failed: API Key missing.", 'warn');
      setDiagnostic('Config Error');
      setIsAnalyzing(false);
      return;
    }
    
    if (frames.length === 0) {
      addLog("Analysis Failed: No visual data.", 'warn');
      setDiagnostic('Data Error');
      setIsAnalyzing(false);
      return;
    }

    setDiagnostic('AI Safety Audit...');
    addLog("Auditing environment...", 'info');

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const parts = frames.map(data => ({
        inlineData: { data, mimeType: 'image/jpeg' }
      }));

      const promptText = `You are a Safety Assessment AI. Analyze this 360-degree environment scan (captured from a mobile phone rotation). Focus on identifying if there are threats, chaotic conditions, suspicious behavior, obstructions, or safety hazards. Decide if the user is in a 'SAFE' zone or a 'DANGEROUS' zone. Your response MUST begin exactly with either 'STATUS: SAFE' or 'STATUS: DANGEROUS'. Include a recommendation 'RECOMMENDATION: STAY' or 'RECOMMENDATION: MOVE ON' and a safety score (0-100). Write a brief, easy-to-understand 1-sentence explanation of what you see. Max 25 words total.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: {
          parts: [
            ...parts,
            { text: promptText }
          ]
        }
      });

      const text = response.text || "Audit Complete.";
      const isDangerous = text.toUpperCase().includes('DANGEROUS') || text.toUpperCase().includes('THREAT') || text.toUpperCase().includes('MOVE');
      
      setSafetyStatus(isDangerous ? 'DANGEROUS' : 'SAFE');
      
      const scoreMatch = text.match(/\d+/);
      if (scoreMatch) setSafetyScore(parseInt(scoreMatch[0]));

      let voiceAlert = "";
      if (isDangerous) {
        setRecommendation('MOVE ON IMMEDIATELY');
        voiceAlert = "Dangerous area! Recommend moving on.";
      } else {
        setRecommendation('SAFE TO STAY');
        voiceAlert = "Situation secure. This is a safety zone.";
      }

      addLog(text, isDangerous ? 'alert' : 'guidance');
      setDiagnostic(isDangerous ? 'DANGER DETECTED' : 'ENVIRONMENT SECURE');
      
      // Read the evaluation text out loud to make it completely accessible
      const cleanSummary = text
        .replace(/STATUS:\s*(SAFE|DANGEROUS)/gi, "")
        .replace(/RECOMMENDATION:\s*([^\n]+)/gi, "")
        .replace(/\d+/g, "");

      speakText(`${voiceAlert} ${cleanSummary}`);
    } catch (e: any) {
      console.error("Analysis error:", e);
      addLog("Analysis Failed: " + (e.message || "Unknown error"), 'warn');
      setDiagnostic('Link Error');
      speakText("Error running safety audit. Please check camera link.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="h-full bg-slate-950 text-indigo-100 flex flex-col overflow-hidden relative">
      {/* HUD Header */}
      <div className="p-3 border-b border-indigo-500/20 bg-slate-900/90 backdrop-blur-md flex justify-between items-center z-50 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
            <Shield className="text-white w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs font-black uppercase tracking-wider italic text-white truncate">Safety Portal</h2>
            <div className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full animate-pulse shrink-0 ${isActive ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
              <span className="text-[9px] font-bold text-indigo-300/80 uppercase tracking-tight truncate">{diagnostic}</span>
            </div>
          </div>
        </div>

        {/* Top Right GPS / Satellite Status */}
        <div className="text-right shrink-0">
          <div className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Sat Link</div>
          <div className="text-[10px] font-mono text-indigo-200/80">
            {location ? `${location.lat.toFixed(3)}N ${location.lng.toFixed(3)}E` : 'ACTIVE'}
          </div>
        </div>
      </div>

      {/* Main Viewport */}
      <div 
        className="flex-1 relative bg-black overflow-hidden cursor-pointer"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={handleViewportClick}
      >

        {!isActive ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-12 text-center z-30 bg-slate-950">
            <div className="w-24 h-24 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center shadow-[0_0_50px_rgba(79,70,229,0.3)] mb-10 border-4 border-white/10">
               <Shield className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-white text-3xl font-black uppercase tracking-tighter mb-4 italic">Safety Portal</h2>
            <p className="text-slate-400 text-[10px] font-bold mb-4 uppercase tracking-widest leading-loose">Real-time Environmental Safety Audit</p>
            <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl p-4 mb-12 max-w-xs">
              <p className="text-[9px] text-indigo-300 font-bold uppercase tracking-widest leading-relaxed">
                Instructions: Once synced, rotate your device 360° or swipe on the screen to capture your full surroundings.
              </p>
            </div>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                startCamera();
              }} 
              className="w-full bg-white text-slate-950 font-black py-5 rounded-[1.5rem] text-[11px] uppercase tracking-widest shadow-2xl active:scale-95 transition-all"
            >
              Activate Camera Feed
            </button>
          </div>
        ) : (
          <>
            <video 
              ref={(node) => {
                videoRef.current = node;
                if (node && streamRef.current) {
                  node.srcObject = streamRef.current;
                }
              }} 
              autoPlay 
              playsInline 
              muted 
              className={`w-full h-full object-cover transition-all duration-1000 ${isScanning ? 'grayscale-0' : 'grayscale brightness-75 contrast-125'}`} 
            />
            <canvas ref={canvasRef} className="hidden" />

            {/* HUD Overlays */}
            <div className="absolute inset-0 pointer-events-none">
              {/* Corner Brackets */}
              <div className="absolute top-8 left-8 w-16 h-16 border-t-2 border-l-2 border-indigo-500/40"></div>
              <div className="absolute top-8 right-8 w-16 h-16 border-t-2 border-r-2 border-indigo-500/40"></div>
              <div className="absolute bottom-64 left-8 w-16 h-16 border-b-2 border-l-2 border-indigo-500/40"></div>
              <div className="absolute bottom-64 right-8 w-16 h-16 border-b-2 border-r-2 border-indigo-500/40"></div>

              {/* Scanning HUD */}
              {isScanning && (
                <div className="absolute inset-0 flex items-center justify-center bg-indigo-950/20">
                  <div className="relative w-64 h-64 flex items-center justify-center">
                    <div className="absolute inset-0 border-2 border-dashed border-indigo-500/20 rounded-full animate-[spin_20s_linear_infinite]"></div>
                    <svg className="w-full h-full -rotate-90">
                      <circle cx="128" cy="128" r="100" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
                      <circle 
                        cx="128" cy="128" r="100" fill="none" stroke="#6366f1" strokeWidth="8" 
                        strokeDasharray="628" strokeDashoffset={628 - (628 * scanProgress) / 100}
                        className="transition-all duration-100 ease-linear"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin mb-2" />
                      <span className="text-white font-black text-xs uppercase tracking-widest">Rotate or Swipe</span>
                      <span className="text-white/40 font-mono text-[10px] mt-1">360° Environment Sync</span>
                      <span className="text-indigo-400 font-mono text-[10px] mt-1 font-bold">{Math.floor(scanProgress)}%</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Safety Status Overlay */}
              {(safetyStatus !== 'UNKNOWN' || isAnalyzing) && (
                <div 
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-auto"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className={`p-8 rounded-[2.5rem] border-2 backdrop-blur-xl flex flex-col items-center text-center min-w-[280px] shadow-2xl transition-all duration-500 ${
                    isAnalyzing ? 'border-indigo-500/50 bg-indigo-950/40' :
                    safetyStatus === 'DANGEROUS' ? 'border-rose-500 bg-rose-950/60 animate-pulse' : 
                    'border-emerald-500 bg-emerald-950/60'
                  }`}>
                    {isAnalyzing ? (
                      <RefreshCw className="w-16 h-16 text-indigo-400 animate-spin mb-6" />
                    ) : safetyStatus === 'DANGEROUS' ? (
                      <AlertTriangle className="w-16 h-16 text-rose-500 mb-6" />
                    ) : (
                      <CheckCircle className="w-16 h-16 text-emerald-500 mb-6" />
                    )}
                    
                    <div className="text-2xl font-black uppercase italic tracking-tighter mb-2">
                       {isAnalyzing ? 'AUDITING...' : safetyStatus === 'DANGEROUS' ? 'DANGER DETECTED' : 'SITUATION SAFE'}
                    </div>
                    
                    {recommendation && (
                      <div className={`text-sm font-black uppercase px-4 py-2 rounded-full inline-block shadow-lg mb-4 ${
                        recommendation.includes('MOVE') ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
                      }`}>
                        {recommendation}
                      </div>
                    )}
                    
                    {safetyScore !== null && (
                      <div className="text-xs font-bold text-white/80">Safety Index: {safetyScore}/100</div>
                    )}
                    
                    {!isAnalyzing && (
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setSafetyStatus('UNKNOWN');
                        }}
                        className="mt-6 text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-white transition-colors"
                      >
                        Dismiss Audit
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Center Reticle */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-20 h-20 border border-white/10 rounded-full flex items-center justify-center">
                  <div className="w-2 h-2 bg-indigo-500 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.8)]"></div>
                </div>
                <div className="absolute w-64 h-[1px] bg-white/5"></div>
                <div className="absolute h-64 w-[1px] bg-white/5"></div>
              </div>

              {/* Captured Frames Strip */}
              {capturedFrames.length > 0 && (
                <div 
                  className="absolute top-40 left-0 right-0 px-8 z-40 flex gap-3 overflow-x-auto no-scrollbar py-3 bg-black/40 backdrop-blur-md border-y border-white/5 pointer-events-auto"
                  onClick={(e) => e.stopPropagation()}
                >
                  {capturedFrames.map((frame, i) => (
                    <div key={i} className="w-16 h-16 rounded-xl border border-white/20 overflow-hidden shrink-0 animate-in zoom-in duration-300 shadow-xl">
                      <img src={`data:image/jpeg;base64,${frame}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              )}
              
              {/* Control Panel */}
              <div 
                className="absolute bottom-64 left-0 right-0 px-8 z-40 flex flex-col gap-4 pointer-events-auto"
                onClick={(e) => e.stopPropagation()}
              >
                {isScanning ? (
                  <div className="w-full py-6 bg-indigo-900/50 border border-indigo-500/50 text-indigo-200 rounded-3xl font-black uppercase tracking-[0.3em] text-[11px] flex items-center justify-center gap-4 backdrop-blur-md">
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    Scanning Environment...
                  </div>
                ) : (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      startSafetyAudit();
                    }}
                    disabled={isAnalyzing}
                    className="w-full py-6 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-3xl font-black uppercase tracking-[0.3em] text-[11px] flex items-center justify-center gap-4 shadow-2xl shadow-indigo-600/20 transition-all active:scale-95"
                  >
                    <Camera className="w-5 h-5" />
                    Start Safety Audit
                  </button>
                )}
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    stopCamera();
                  }}
                  className="w-full py-2 text-indigo-400/60 text-[10px] font-black uppercase tracking-[0.2em] hover:text-indigo-300 transition-colors"
                >
                  Terminate Optics Link
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Safety Intel Stream */}
      <div className={`bg-slate-900 border-t border-indigo-500/20 flex flex-col z-50 pb-20 transition-all duration-300 ${isLogsExpanded ? 'h-80' : 'h-32'}`}>
        <div 
          className="px-4 py-2 border-b border-indigo-500/10 flex items-center justify-between bg-slate-950/50 cursor-pointer"
          onClick={() => setIsLogsExpanded(!isLogsExpanded)}
        >
          <div className="flex items-center gap-2">
            <Info className="w-3 h-3 text-indigo-400" />
            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-300">Safety Intel Stream</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex gap-1">
              <div className="w-1 h-1 rounded-full bg-indigo-500 animate-pulse"></div>
              <div className="w-1 h-1 rounded-full bg-indigo-500 animate-pulse delay-75"></div>
              <div className="w-1 h-1 rounded-full bg-indigo-500 animate-pulse delay-150"></div>
            </div>
            <div className={`text-[8px] font-bold uppercase transition-transform ${isLogsExpanded ? 'rotate-180' : ''}`}>▼</div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 font-mono text-[11px] space-y-3 no-scrollbar">
          {logs.length === 0 && (
            <div className="text-indigo-500/30 italic">Awaiting environmental data...</div>
          )}
          {logs.map(log => (
            <div key={log.id} className="flex gap-4 animate-in slide-in-from-left-2 duration-300">
              <span className="text-indigo-500/50 shrink-0">[{log.time}]</span>
              <span className={`leading-relaxed
                ${log.type === 'alert' ? 'text-rose-400 font-bold' : 
                  log.type === 'guidance' ? 'text-emerald-400' : 
                  log.type === 'warn' ? 'text-amber-400' : 'text-indigo-200/70'}
              `}>
                {log.type === 'alert' && '⚠️ '}
                {log.type === 'guidance' && '✅ '}
                {log.message}
              </span>
            </div>
          ))}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}} />
    </div>
  );
};

export default SafetyPortal;
