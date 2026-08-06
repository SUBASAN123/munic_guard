
import React, { useRef, useState, useEffect } from 'react';

const EmergencyPortal: React.FC = () => {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeNodes = useRef<Map<string, { osc: OscillatorNode; gain: GainNode }>>(new Map());
  const [activeSound, setActiveSound] = useState<string | null>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  const initAudio = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
  };

  const stopAll = () => {
    activeNodes.current.forEach(({ osc }) => {
      try { osc.stop(); } catch (e) {}
    });
    activeNodes.current.clear();
    setActiveSound(null);
  };

  const fetchLocation = () => {
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setIsLocating(false);
      },
      (err) => {
        console.error(err);
        setIsLocating(false);
      },
      { enableHighAccuracy: true }
    );
  };

  const sendSOSMail = () => {
    if (!location) {
      alert("GPS Signal required for SOS mail. Attempting to fetch...");
      fetchLocation();
      return;
    }

    const subject = `EMERGENCY: SOS SIGNAL ACTIVATED - ${activeSound?.toUpperCase()} TRIPPED`;
    const mapsLink = `https://www.google.com/maps?q=${location.lat},${location.lng}`;
    const body = `
!!! EMERGENCY SOS ALERT !!!

The user of this device has activated a tactical ${activeSound} signal.
This may indicate a crisis situation (Kidnapping, Assault, or Medical Emergency).

CURRENT LOCATION:
Latitude: ${location.lat}
Longitude: ${location.lng}
Google Maps Link: ${mapsLink}

TIMESTAMP: ${new Date().toLocaleString()}

--------------------------------------------------
Sent via Munic Guard Tactical SOS Portal
--------------------------------------------------
    `.trim();

    window.location.href = `mailto:emergency-contact@city.gov?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const playDogDeterrent = () => {
    initAudio();
    if (activeSound === 'deterrent') { stopAll(); return; }
    stopAll();

    const ctx = audioCtxRef.current!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'square';
    osc.frequency.setValueAtTime(17500, ctx.currentTime);
    
    gain.gain.setValueAtTime(0.8, ctx.currentTime);
    for (let i = 0; i < 100; i += 0.2) {
      gain.gain.setValueAtTime(0.8, ctx.currentTime + i);
      gain.gain.setValueAtTime(0.01, ctx.currentTime + i + 0.1);
    }
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    activeNodes.current.set('deterrent', { osc, gain });
    setActiveSound('deterrent');
  };

  const playDogBark = () => {
    initAudio();
    if (activeSound === 'bark') { stopAll(); return; }
    stopAll();

    const ctx = audioCtxRef.current!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.15);
    
    gain.gain.setValueAtTime(0, ctx.currentTime);
    for (let i = 0; i < 100; i += 1.5) {
      gain.gain.setTargetAtTime(1, ctx.currentTime + i, 0.01);
      gain.gain.setTargetAtTime(0, ctx.currentTime + i + 0.2, 0.05);
      gain.gain.setTargetAtTime(1, ctx.currentTime + i + 0.4, 0.01);
      gain.gain.setTargetAtTime(0, ctx.currentTime + i + 0.6, 0.05);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    activeNodes.current.set('bark', { osc, gain });
    setActiveSound('bark');
  };

  const playEmergencyAlarm = () => {
    initAudio();
    if (activeSound === 'alarm') { stopAll(); return; }
    stopAll();
    fetchLocation();

    const ctx = audioCtxRef.current!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(900, ctx.currentTime);
    
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 1.5;
    lfoGain.gain.value = 400;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    
    gain.gain.setValueAtTime(0.5, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    lfo.start();
    osc.start();
    activeNodes.current.set('alarm', { osc, gain });
    setActiveSound('alarm');
  };

  const playPoliceWhistle = () => {
    initAudio();
    if (activeSound === 'whistle') { stopAll(); return; }
    stopAll();
    fetchLocation();

    const ctx = audioCtxRef.current!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2500, ctx.currentTime);
    
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 30;
    lfoGain.gain.value = 100;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    
    gain.gain.setValueAtTime(0.6, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    lfo.start();
    osc.start();
    activeNodes.current.set('whistle', { osc, gain });
    setActiveSound('whistle');
  };

  return (
    <div className={`flex flex-col h-full relative transition-colors duration-300 ${activeSound === 'alarm' || activeSound === 'whistle' ? 'bg-red-950' : 'bg-slate-950'} p-6 overflow-y-auto no-scrollbar`}>
      
      {/* Visual Emergency Light Overlay - Fixed to background */}
      {(activeSound === 'alarm' || activeSound === 'whistle') && (
        <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute inset-0 bg-red-600/40 animate-pulse"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200%] h-32 bg-red-500/20 blur-[100px] rotate-45 animate-[spin_2s_linear_infinite]"></div>
        </div>
      )}

      <div className="mb-8 mt-4 relative z-10 flex justify-between items-start shrink-0">
        <div>
          <h2 className="text-white text-3xl font-black uppercase tracking-tighter italic leading-none">Tactical SOS</h2>
          <p className="text-slate-500 text-[9px] font-black uppercase tracking-[0.2em] mt-2">Guardian Protocol v1.5</p>
        </div>
        {location && (
          <div className="bg-emerald-500/20 px-3 py-1 rounded-full border border-emerald-500/40 flex items-center gap-2 animate-in slide-in-from-right-2">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
            <span className="text-[7px] font-black text-emerald-400 uppercase tracking-widest">GPS Locked</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 relative z-10 shrink-0">
        {/* Dog Deterrent */}
        <button 
          onClick={playDogDeterrent}
          className={`relative group aspect-square rounded-[2.5rem] flex flex-col items-center justify-center gap-4 transition-all border-4 ${
            activeSound === 'deterrent' 
            ? 'bg-rose-600 border-rose-400 shadow-[0_0_50px_rgba(225,29,72,0.4)] animate-pulse' 
            : 'bg-slate-900/80 backdrop-blur-md border-slate-800 text-slate-400'
          }`}
        >
          <div className={`text-4xl ${activeSound === 'deterrent' ? 'animate-bounce' : ''}`}>🐕</div>
          <div className="text-center">
            <div className="text-[10px] font-black uppercase tracking-widest text-white">Dog Deterrent</div>
            <div className="text-[7px] font-bold text-slate-500 uppercase mt-1">Irritant Freq</div>
          </div>
        </button>

        {/* Dog Bark Confusion */}
        <button 
          onClick={playDogBark}
          className={`relative group aspect-square rounded-[2.5rem] flex flex-col items-center justify-center gap-4 transition-all border-4 ${
            activeSound === 'bark' 
            ? 'bg-indigo-600 border-indigo-400 shadow-[0_0_50px_rgba(79,70,229,0.4)]' 
            : 'bg-slate-900/80 backdrop-blur-md border-slate-800 text-slate-400'
          }`}
        >
          <div className={`text-4xl ${activeSound === 'bark' ? 'scale-125 duration-100' : ''}`}>🗣️</div>
          <div className="text-center">
            <div className="text-[10px] font-black uppercase tracking-widest text-white">Fake Bark</div>
            <div className="text-[7px] font-bold text-slate-500 uppercase mt-1">Confusion mode</div>
          </div>
        </button>

        {/* Emergency Alarm - Siren */}
        <button 
          onClick={playEmergencyAlarm}
          className={`relative group aspect-square rounded-[2.5rem] flex flex-col items-center justify-center gap-4 transition-all border-4 ${
            activeSound === 'alarm' 
            ? 'bg-red-600 border-red-400 shadow-[0_0_80px_rgba(239,68,68,0.6)] ring-4 ring-red-500/50' 
            : 'bg-slate-900/80 backdrop-blur-md border-slate-800 text-slate-400'
          }`}
        >
          <div className={`text-4xl ${activeSound === 'alarm' ? 'animate-[spin_0.8s_linear_infinite] drop-shadow-[0_0_10px_white]' : ''}`}>🚨</div>
          <div className="text-center">
            <div className="text-[10px] font-black uppercase tracking-widest text-white">Loud Siren</div>
            <div className="text-[7px] font-bold text-slate-500 uppercase mt-1">Kidnap Alert</div>
          </div>
          {activeSound === 'alarm' && <div className="absolute inset-0 bg-red-500/20 rounded-[2.5rem] animate-ping"></div>}
        </button>

        {/* Police Whistle */}
        <button 
          onClick={playPoliceWhistle}
          className={`relative group aspect-square rounded-[2.5rem] flex flex-col items-center justify-center gap-4 transition-all border-4 ${
            activeSound === 'whistle' 
            ? 'bg-red-600 border-red-300 shadow-[0_0_80px_rgba(239,68,68,0.6)] ring-4 ring-red-500/50' 
            : 'bg-slate-900/80 backdrop-blur-md border-slate-800 text-slate-400'
          }`}
        >
          <div className={`text-4xl ${activeSound === 'whistle' ? 'animate-[ping_0.3s_ease-in-out_infinite] scale-110' : ''}`}>👮</div>
          <div className="text-center">
            <div className="text-[10px] font-black uppercase tracking-widest text-white">Whistle</div>
            <div className="text-[7px] font-bold text-slate-500 uppercase mt-1">Pierce Density</div>
          </div>
        </button>
      </div>

      <div className="mt-8 space-y-4 relative z-10 shrink-0">
        {(activeSound === 'alarm' || activeSound === 'whistle') && (
          <button 
            onClick={sendSOSMail}
            className="w-full bg-white text-rose-600 font-black py-6 rounded-3xl text-sm uppercase tracking-widest shadow-[0_0_60px_rgba(255,255,255,0.4)] flex items-center justify-center gap-4 animate-in slide-in-from-bottom-6 ring-4 ring-white/50"
          >
            <span className="text-xl">📩</span>
            {isLocating ? 'Capturing Location...' : 'SEND SOS LOCATION MAIL'}
          </button>
        )}
        
        <button 
          onClick={() => window.location.href = "tel:112"}
          className="w-full bg-rose-600 text-white font-black py-5 rounded-3xl text-sm uppercase tracking-widest shadow-2xl flex items-center justify-center gap-4 active:scale-95 transition-all"
        >
          <span className="text-xl">📞</span>
          DIRECT EMERGENCY CALL
        </button>
        
        <button 
          onClick={stopAll}
          className="w-full bg-slate-800 text-slate-400 font-black py-4 rounded-3xl text-[10px] uppercase tracking-[0.3em] active:scale-95 transition-all"
        >
          SILENCE ALL
        </button>
      </div>

      <div className="mt-8 pb-4 relative z-10 shrink-0">
        <div className={`p-6 ${activeSound === 'alarm' || activeSound === 'whistle' ? 'bg-red-900/40 border-red-500/40 shadow-[0_0_30px_rgba(239,68,68,0.2)]' : 'bg-white/5 border-white/10'} rounded-[2rem] border backdrop-blur-xl transition-all`}>
           <div className="flex items-center gap-3 mb-2">
              <div className={`w-2 h-2 rounded-full animate-pulse ${activeSound === 'alarm' || activeSound === 'whistle' ? 'bg-white' : 'bg-rose-500'}`}></div>
              <span className={`text-[9px] font-black uppercase tracking-widest ${activeSound === 'alarm' || activeSound === 'whistle' ? 'text-white' : 'text-rose-500'}`}>Guardian Logic</span>
           </div>
           <p className={`${activeSound === 'alarm' || activeSound === 'whistle' ? 'text-white/80' : 'text-slate-400'} text-[10px] leading-relaxed italic`}>
             {activeSound === 'alarm' || activeSound === 'whistle' 
               ? "SOS Mode: GPS location is being polled. Use the 'Send SOS' button above to transmit coordinates to responders."
               : "Acoustic defense portal. Designed for deployment during stressful scenarios. Navigation bar is below; scroll if buttons are covered."}
           </p>
        </div>
      </div>

      {/* FIXED SPACER: Ensures bottom elements are never blocked by the Floating Navigation bar */}
      <div className="h-40 shrink-0 w-full"></div>
    </div>
  );
};

export default EmergencyPortal;
