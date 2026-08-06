
import React, { useState } from 'react';
import { AppTab } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, activeTab, onTabChange }) => {
  const [showManifesto, setShowManifesto] = useState(false);

  const handleShare = async () => {
    let url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: 'Munic Guard', url }); } catch (e) {}
    } else {
      navigator.clipboard.writeText(url);
      alert("Link copied!");
    }
  };

  const handleSOS = () => {
    onTabChange('emergency');
  };

  return (
    <div className="flex flex-col h-screen max-w-md mx-auto bg-slate-50 relative overflow-hidden ring-8 ring-slate-900 shadow-[0_0_100px_rgba(0,0,0,0.5)]">
      
      <div className="corner-bracket top-4 left-4 border-t-2 border-l-2"></div>
      <div className="corner-bracket top-4 right-4 border-t-2 border-r-2"></div>
      <div className="corner-bracket bottom-20 left-4 border-b-2 border-l-2"></div>
      <div className="corner-bracket bottom-20 right-4 border-b-2 border-r-2"></div>

      <header className="safe-top bg-white/90 backdrop-blur-xl border-b border-slate-200 px-6 py-5 flex justify-between items-center shrink-0 z-40">
        <div className="flex items-center gap-3">
          <button onClick={() => setShowManifesto(true)} className="relative group">
            <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-200 rotate-3 group-active:scale-90 transition-all">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            </div>
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full border-2 border-white animate-pulse"></div>
          </button>
          <div>
            <h1 className="text-xl font-black tracking-tight text-slate-900 uppercase italic leading-none">Munic Guard</h1>
            <p className="text-[7px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Surveillance v6.0.0</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={handleSOS}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg border-2 border-white/20 active:scale-90 transition-all ${activeTab === 'emergency' ? 'bg-slate-900 text-white' : 'bg-rose-600 text-white animate-pulse'}`}
          >
            SOUNDS
          </button>
          
          <button onClick={handleShare} className="w-10 h-10 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center active:scale-90 transition-all">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><polyline points="16 6 12 2 8 6"></polyline><line x1="12" y1="2" x2="12" y2="15"></line></svg>
          </button>
        </div>
      </header>

      {showManifesto && (
        <div className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-xl p-8 flex items-center justify-center animate-in fade-in zoom-in-95 duration-300">
           <div className="max-w-xs w-full space-y-8">
              <div className="space-y-2">
                <h2 className="text-white text-3xl font-black uppercase tracking-tighter italic italic">The Munic Manifesto</h2>
                <div className="h-1 w-12 bg-indigo-500"></div>
              </div>

              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="text-indigo-400 font-black mono text-lg">01</div>
                  <div>
                    <h3 className="text-white text-[10px] font-black uppercase tracking-widest mb-1">Empowerment through Data</h3>
                    <p className="text-slate-400 text-xs leading-relaxed">Turn your camera into a tool for accountability. Every report is verified by AI and logged forever.</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="text-rose-400 font-black mono text-lg">02</div>
                  <div>
                    <h3 className="text-white text-[10px] font-black uppercase tracking-widest mb-1">7-Day Statute</h3>
                    <p className="text-slate-400 text-xs leading-relaxed">Municipalities have 7 days to act. If they fail, Munic Guard automates a legal escalation to police jurisdiction.</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="text-emerald-400 font-black mono text-lg">03</div>
                  <div>
                    <h3 className="text-white text-[10px] font-black uppercase tracking-widest mb-1">Safety First</h3>
                    <p className="text-slate-400 text-xs leading-relaxed">AI analyzes public threats instantly, helping you and your community stay ahead of hazards.</p>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => setShowManifesto(false)}
                className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl text-xs uppercase tracking-widest shadow-xl shadow-indigo-900/50"
              >
                Continue Patrol
              </button>
           </div>
        </div>
      )}

      <main className="flex-1 overflow-y-auto no-scrollbar relative z-10">
        <div className={`h-full ${activeTab !== 'sentinel' && activeTab !== 'emergency' ? 'px-6 py-8 pb-32' : ''}`}>
          {children}
        </div>
      </main>

      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-48px)] max-w-[340px] z-50">
        <nav className="bg-slate-900/95 backdrop-blur-2xl rounded-[2rem] border border-white/10 shadow-2xl p-2 flex items-center justify-between">
          <button 
            onClick={() => onTabChange('report')}
            className={`flex-1 flex flex-col items-center py-3 rounded-2xl transition-all ${activeTab === 'report' ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            <span className="text-[7px] font-black uppercase mt-1">Dispatch</span>
          </button>

          <button 
            onClick={() => onTabChange('emergency')}
            className={`w-14 h-14 rounded-full flex items-center justify-center -mt-8 border-4 border-slate-900 transition-all ${activeTab === 'emergency' ? 'bg-rose-600 scale-110 shadow-xl shadow-rose-900/50 text-white' : 'bg-slate-800 text-slate-400'}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          </button>

          <button 
            onClick={() => onTabChange('sentinel')}
            className={`flex-1 flex flex-col items-center py-3 rounded-2xl transition-all ${activeTab === 'sentinel' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500'}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className={activeTab === 'sentinel' ? 'animate-spin' : ''}><circle cx="12" cy="12" r="10"/><path d="M12 2v20M2 12h20"/><circle cx="12" cy="12" r="3"/></svg>
            <span className="text-[7px] font-black uppercase mt-1">Sentinel</span>
          </button>
        </nav>
      </div>
    </div>
  );
};

export default Layout;
