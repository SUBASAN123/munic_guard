import React, { useState, useRef, useEffect } from 'react';
import { Category, Report, ReportStatus, ReportMode } from '../types';
import { analyzeReport } from '../services/geminiService';

interface ReportFormProps {
  onReportCreated: (report: Report) => void;
  reports: Report[];
}

const INFRA_CATEGORIES = [
  { id: Category.LAMP, icon: '💡', color: 'bg-amber-400 shadow-amber-100' },
  { id: Category.WATER_TANK, icon: '🚰', color: 'bg-sky-400 shadow-sky-100' },
  { id: Category.ROAD, icon: '🛣️', color: 'bg-slate-500 shadow-slate-100' },
  { id: Category.SEWAGE, icon: '🌊', color: 'bg-teal-400 shadow-teal-100' },
  { id: Category.OTHER, icon: '🛠️', color: 'bg-indigo-400 shadow-indigo-100' },
];

const SECURITY_CATEGORIES = [
  { id: Category.VIOLENCE, icon: '⚔️', color: 'bg-rose-600 shadow-rose-100' },
  { id: Category.THEFT, icon: '🕵️', color: 'bg-slate-800 shadow-slate-200' },
  { id: Category.VANDALISM, icon: '🚨', color: 'bg-orange-500 shadow-orange-100' },
  { id: Category.SUSPICIOUS, icon: '👁️', color: 'bg-indigo-600 shadow-indigo-100' },
  { id: Category.OTHER, icon: '🛠️', color: 'bg-slate-400 shadow-slate-100' },
];

const ReportForm: React.FC<ReportFormProps> = ({ onReportCreated, reports }) => {
  const [step, setStep] = useState(1);
  const [mode, setMode] = useState<ReportMode>(ReportMode.INFRASTRUCTURE);
  const [category, setCategory] = useState<Category | null>(null);
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [video, setVideo] = useState<string | null>(null);
  const [manualAddress, setManualAddress] = useState('');
  const [location, setLocation] = useState<{lat?: number, lng?: number}>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [rejection, setRejection] = useState<string | null>(null);
  const [isScanning360, setIsScanning360] = useState(false);
  const [duplicateFound, setDuplicateFound] = useState<Report | null>(null);
  const [confirmedDuplicate, setConfirmedDuplicate] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const categories = mode === ReportMode.INFRASTRUCTURE ? INFRA_CATEGORIES : SECURITY_CATEGORIES;

  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3; // metres
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lon2-lon1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // in metres
  };

  const checkForDuplicate = () => {
    if (!location.lat || !location.lng || !category) return null;
    
    // Find reports of same category within 50 meters
    const duplicate = reports.find(r => {
      if (r.category !== category) return false;
      if (!r.location.latitude || !r.location.longitude) return false;
      
      const dist = getDistance(
        location.lat!, location.lng!,
        r.location.latitude, r.location.longitude
      );
      
      return dist < 50; // 50 meters threshold
    });
    
    return duplicate || null;
  };

  const extractVideoFrames = async (videoUrl: string): Promise<string[]> => {
    return new Promise((resolve) => {
      const v = document.createElement('video');
      v.src = videoUrl;
      v.crossOrigin = "anonymous";
      v.load();
      v.onloadeddata = async () => {
        const frames: string[] = [];
        const canvas = document.createElement('canvas');
        canvas.width = v.videoWidth;
        canvas.height = v.videoHeight;
        const ctx = canvas.getContext('2d');
        const timestamps = [0.1, v.duration / 2, v.duration - 0.1];
        
        for (const time of timestamps) {
          v.currentTime = time;
          await new Promise(r => setTimeout(r, 200));
          ctx?.drawImage(v, 0, 0);
          frames.push(canvas.toDataURL('image/jpeg', 0.5));
        }
        resolve(frames);
      };
    });
  };

  const start360Scan = async () => {
    setIsScanning360(true);
    setImages([]);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      alert("Camera access denied.");
      setIsScanning360(false);
    }
  };

  const captureFrame = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        setImages(prev => [...prev, canvasRef.current!.toDataURL('image/jpeg')]);
      }
    }
  };

  const stopScan = () => {
    if (videoRef.current?.srcObject) (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
    setIsScanning360(false);
  };

  const handleGetGPS = () => {
    setIsDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
        setIsDetectingLocation(false);
        setManualAddress(`Location Locked: ${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`);
      },
      () => {
        setIsDetectingLocation(false);
        alert("GPS Error. Please type manually.");
      }
    );
  };

  const handleSubmit = async () => {
    if (!category || (images.length === 0 && !video) || !manualAddress) return;
    
    // Duplicate check
    if (!confirmedDuplicate) {
      const duplicate = checkForDuplicate();
      if (duplicate) {
        setDuplicateFound(duplicate);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      let analysisImages = [...images];
      if (video) {
        const frames = await extractVideoFrames(video);
        analysisImages = [...analysisImages, ...frames];
      }

      const result = await analyzeReport(mode, category, analysisImages, description);
      
      if (result.isFalseAccusation) {
        setRejection(result.rejectionReason || "AI Integrity Check Failed.");
        setIsSubmitting(false);
        return;
      }

      onReportCreated({
        id: `REP-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
        mode,
        category,
        description,
        images,
        video: video || undefined,
        location: { latitude: location.lat, longitude: location.lng, manualAddress },
        status: ReportStatus.VERIFIED,
        timestamp: Date.now(),
        aiAnalysis: result.analysis,
        urgencyLevel: result.urgency,
        environmentalImpact: result.environmentalImpact
      });
    } catch (err) {
      setIsSubmitting(false);
    }
  };

  if (isScanning360) {
    return (
      <div className="fixed inset-0 z-[100] bg-black flex flex-col p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-white font-black uppercase text-xs tracking-widest bg-rose-600 px-3 py-1 rounded-full">360° Forensic Scan</h2>
          <button onClick={stopScan} className="text-white/50 text-[10px] font-black uppercase">Close</button>
        </div>
        <div className="relative flex-1 bg-slate-900 rounded-[2rem] overflow-hidden border-2 border-rose-500/30">
          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          <div className="scan-line"></div>
        </div>
        <div className="py-8 flex flex-col items-center gap-6">
          <button onClick={captureFrame} className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center active:scale-95">
            <div className="w-16 h-16 bg-rose-600 rounded-full shadow-lg"></div>
          </button>
          <p className="text-white/40 text-[9px] font-bold uppercase tracking-widest">Captured: {images.length} / 4</p>
          {images.length >= 4 && (
            <button onClick={stopScan} className="w-full bg-rose-600 text-white font-black py-4 rounded-xl shadow-xl">Finalize</button>
          )}
        </div>
        <canvas ref={canvasRef} className="hidden" />
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-500 pb-24">
      {rejection && (
        <div className="bg-slate-900 p-8 rounded-[2.5rem] shadow-2xl text-center mb-8">
          <div className="text-4xl mb-4">🛡️</div>
          <h3 className="text-white font-black uppercase text-lg mb-2">Integrity Rejection</h3>
          <p className="text-slate-400 text-sm mb-8">{rejection}</p>
          <button onClick={() => {setRejection(null); setStep(1); setImages([]); setVideo(null);}} className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl">Restart</button>
        </div>
      )}

      {duplicateFound && (
        <div className="bg-slate-900 p-8 rounded-[2.5rem] shadow-2xl text-center mb-8 border-2 border-amber-500/50 animate-in zoom-in-95">
          <div className="text-4xl mb-4">⚠️</div>
          <h3 className="text-white font-black uppercase text-lg mb-2">Duplicate Detected</h3>
          <p className="text-slate-400 text-sm mb-4">
            A similar report for <span className="text-amber-400 font-bold">{duplicateFound.category}</span> was already registered at this location on {new Date(duplicateFound.timestamp).toLocaleDateString()}.
          </p>
          <p className="text-slate-500 text-[10px] uppercase tracking-widest mb-8 leading-relaxed">
            Reporting the same issue multiple times may slow down the municipal response.
          </p>
          <div className="flex flex-col gap-3">
            <button 
              onClick={() => {
                setConfirmedDuplicate(true);
                setDuplicateFound(null);
                // Trigger submit again after state update
                setTimeout(handleSubmit, 100);
              }} 
              className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl text-xs uppercase tracking-widest"
            >
              Report Anyway
            </button>
            <button 
              onClick={() => {
                setDuplicateFound(null);
                setStep(1);
                setCategory(null);
                setImages([]);
                setVideo(null);
              }} 
              className="w-full bg-slate-800 text-slate-400 font-black py-4 rounded-2xl text-xs uppercase tracking-widest"
            >
              Cancel Report
            </button>
          </div>
        </div>
      )}

      {step === 1 && !rejection && !duplicateFound && (
        <div className="space-y-8">
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase italic">Dispatch Center</h2>
          <div className="flex p-1 bg-slate-100 rounded-2xl">
            <button onClick={() => { setMode(ReportMode.INFRASTRUCTURE); setCategory(null); }} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase ${mode === ReportMode.INFRASTRUCTURE ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400'}`}>City Repair</button>
            <button onClick={() => { setMode(ReportMode.SECURITY); setCategory(null); }} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase ${mode === ReportMode.SECURITY ? 'bg-rose-600 text-white shadow-lg' : 'text-slate-400'}`}>Public Safety</button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {categories.map(cat => (
              <button key={cat.id} onClick={() => {setCategory(cat.id); setStep(2);}} className={`p-6 rounded-[2rem] border-2 text-left ${category === cat.id ? 'border-indigo-600 bg-indigo-50' : 'border-slate-50 bg-white shadow-sm'}`}>
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl mb-4 ${cat.color} text-white`}>{cat.icon}</div>
                <div className="font-black text-slate-800 text-[9px] uppercase tracking-widest leading-tight">{cat.id}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 2 && !rejection && !duplicateFound && (
        <div className="space-y-8 animate-in slide-in-from-right-4">
          <div className="flex items-center gap-4">
            <button onClick={() => setStep(1)} className="p-3 bg-slate-50 rounded-xl">←</button>
            <div>
              <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tighter italic">Proof Collection</h2>
              <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">
                Category: {category}
              </p>
            </div>
          </div>

          <div className="bg-indigo-50/80 border border-indigo-200/60 rounded-2xl p-4 text-xs text-indigo-950 font-medium flex items-start gap-3 shadow-sm">
            <span className="text-base">🔍</span>
            <div className="leading-relaxed">
              <span className="font-black uppercase text-[10px] tracking-wider block text-indigo-900 mb-0.5">AI Visual Audit Notice</span>
              Photograph the actual <strong>municipal infrastructure or public site</strong> (e.g., public water tanks, street pipes, road hazards). Personal items like drinking water bottles or household objects will be flagged and rejected by AI analysis.
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button onClick={() => (document.getElementById('img-in') as HTMLInputElement).click()} className="p-8 bg-white border-2 border-dashed border-slate-200 rounded-[2rem] text-center active:scale-95 transition-all">
              <div className="text-2xl mb-2">📸</div>
              <p className="text-[9px] font-black text-slate-400 uppercase">Add Photos</p>
            </button>
            <button onClick={() => (document.getElementById('vid-in') as HTMLInputElement).click()} className="p-8 bg-white border-2 border-dashed border-slate-200 rounded-[2rem] text-center active:scale-95 transition-all">
              <div className="text-2xl mb-2">📹</div>
              <p className="text-[9px] font-black text-slate-400 uppercase">Video Link</p>
            </button>
          </div>

          <input id="img-in" type="file" accept="image/*" capture="environment" multiple className="hidden" onChange={(e) => {
            const files = e.currentTarget.files;
            // Fix: Cast array from FileList to File[] to resolve 'unknown' type error.
            if (files) (Array.from(files) as File[]).forEach(f => {
              const r = new FileReader();
              r.onload = () => setImages(prev => [...prev, r.result as string]);
              r.readAsDataURL(f);
            });
          }} />

          <input id="vid-in" type="file" accept="video/*" capture="environment" className="hidden" onChange={(e) => {
            const files = e.currentTarget.files;
            if (files && files.length > 0) {
              // Fix: Explicitly cast to File to resolve 'unknown' type error.
              const file = files[0] as File;
              const r = new FileReader();
              r.onload = () => setVideo(r.result as string);
              r.readAsDataURL(file);
            }
          }} />

          <div className="flex gap-2 overflow-x-auto no-scrollbar py-2">
            {images.map((img, i) => (
              <img key={i} src={img} className="w-24 h-24 object-cover rounded-2xl border-2 border-white shadow-md flex-shrink-0" />
            ))}
            {video && (
              <div className="relative w-24 h-24 rounded-2xl overflow-hidden border-2 border-indigo-500 shadow-lg flex-shrink-0">
                <video src={video} className="w-full h-full object-cover" muted loop autoPlay />
                <div className="absolute inset-0 bg-indigo-500/20 flex items-center justify-center text-[10px] font-black text-white uppercase">Video</div>
                <button onClick={() => setVideo(null)} className="absolute top-1 right-1 bg-rose-600 text-white w-5 h-5 rounded-full text-[8px]">✕</button>
              </div>
            )}
          </div>

          <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the scene..." className="w-full bg-white border-2 border-slate-50 rounded-[1.5rem] p-5 text-sm font-bold min-h-[120px]" />

          <button disabled={images.length === 0 && !video} onClick={() => setStep(3)} className="w-full bg-slate-900 text-white font-black py-5 rounded-[1.8rem] shadow-xl disabled:opacity-30">Lock Location</button>
        </div>
      )}

      {step === 3 && !rejection && !duplicateFound && (
        <div className="space-y-8 animate-in slide-in-from-right-4">
          <div className="flex items-center gap-4">
            <button onClick={() => setStep(2)} className="p-3 bg-slate-50 rounded-xl">←</button>
            <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tighter italic">Finalization</h2>
          </div>

          <div className="space-y-6">
            <button onClick={handleGetGPS} className={`w-full py-4 rounded-2xl flex items-center justify-center gap-3 font-black text-[10px] uppercase tracking-widest ${location.lat ? 'bg-emerald-500 text-white' : 'bg-indigo-600 text-white shadow-xl'}`}>
              {isDetectingLocation ? "Detecting Satellite..." : (location.lat ? "GPS Signal Verified" : "Capture Location Data")}
            </button>
            <input value={manualAddress} onChange={(e) => setManualAddress(e.target.value)} placeholder="Enter Address/Landmark..." className="w-full bg-white border-2 border-slate-50 rounded-[1.5rem] p-5 font-bold shadow-sm" />
          </div>

          <button disabled={isSubmitting || !manualAddress} onClick={handleSubmit} className="w-full bg-indigo-600 text-white font-black py-6 rounded-[2rem] shadow-2xl flex items-center justify-center gap-4">
            {isSubmitting ? "AI Verifying Evidence..." : "Launch Official Report"}
          </button>
        </div>
      )}
    </div>
  );
};

export default ReportForm;