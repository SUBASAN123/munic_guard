
import React, { useState } from 'react';
import { Report, ReportStatus, Category, ReportMode } from '../types';

interface ReportListProps {
  reports: Report[];
  onUpdateReport: (report: Report) => void;
}

const ReportList: React.FC<ReportListProps> = ({ reports, onUpdateReport }) => {
  const [filter, setFilter] = useState<Category | 'All'>('All');
  const [escalatingId, setEscalatingId] = useState<string | null>(null);
  const [escReason, setEscReason] = useState('');

  const filtered = filter === 'All' ? reports : reports.filter(r => r.category === filter);

  const getDaysElapsed = (timestamp: number) => {
    const diff = Date.now() - timestamp;
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  };

  const generateEmail = (report: Report, type: 'MUNICIPAL' | 'POLICE' | 'ESCALATION') => {
    const days = getDaysElapsed(report.timestamp);
    let to = "";
    let cc = "";
    let subject = "";
    let header = "";
    
    if (type === 'MUNICIPAL') {
      to = "municipal-office@city.gov.in";
      subject = `[CIVIC REPAIR] Action Required: ${report.category} - #${report.id}`;
      header = "OFFICIAL MUNICIPAL GRIEVANCE FILING";
    } else if (type === 'POLICE') {
      to = "police-dispatch@city.gov.in";
      subject = `[PUBLIC SAFETY ALERT] Emergency Support Request: ${report.category} - #${report.id}`;
      header = "URGENT PUBLIC SAFETY SURVEILLANCE LOG";
    } else if (type === 'ESCALATION') {
      to = "police-superintendent@city.gov.in";
      cc = "municipal-office@city.gov.in";
      subject = `[FORENSIC ESCALATION] MUNICIPAL NEGLIGENCE DETECTED - #${report.id}`;
      header = "FORMAL COMPLAINT: FAILURE TO REMEDY WITHIN 7-DAY STATUTE";
    }

    const body = `
--------------------------------------------------
${header}
--------------------------------------------------
DATE: ${new Date().toLocaleDateString()}
CASE ID: ${report.id}

INCIDENT METADATA:
- Mode: ${report.mode}
- Category: ${report.category}
- Original Filing Date: ${new Date(report.timestamp).toLocaleDateString()}
- Time Elapsed: ${days} days
- Status: ${report.status}

LOCATION DATA:
- Address: ${report.location.manualAddress}
- Coordinates: ${report.location.latitude || 'N/A'}, ${report.location.longitude || 'N/A'}

AI FORENSIC SUMMARY:
"${report.aiAnalysis || 'Awaiting secondary verification'}"

${type === 'ESCALATION' ? `
FAILURE OF REMEDY (USER TESTIMONY):
"${escReason}"

OFFICIAL NOTICE:
The municipal office has failed to respond or repair the reported issue within the mandatory 7-day period. This matter is hereby escalated for police intervention regarding potential public endangerment and administrative negligence.` : ''}

USER DESCRIPTION:
"${report.description}"

DIGITAL EVIDENCE LINK:
${window.location.origin}#view-${report.id}

--------------------------------------------------
Generated via Munic Guard Forensic Civic Platform
--------------------------------------------------`;

    window.location.href = `mailto:${to}?cc=${cc}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleEscalationSubmit = (report: Report) => {
    if (!escReason.trim()) {
      alert("Please provide the reason for non-repair for police records.");
      return;
    }
    generateEmail(report, 'ESCALATION');
    onUpdateReport({
      ...report,
      status: ReportStatus.ESCALATED,
      escalationReason: escReason,
      escalatedTimestamp: Date.now()
    });
    setEscalatingId(null);
    setEscReason('');
  };

  return (
    <div className="space-y-10">
      <div className="flex gap-2 overflow-x-auto no-scrollbar py-2 sticky top-0 bg-slate-50/80 backdrop-blur-md z-30 -mx-6 px-6 border-b border-slate-200/50">
        {['All', ...Object.values(Category)].map(cat => (
          <button 
            key={cat} 
            onClick={() => setFilter(cat as any)} 
            className={`whitespace-nowrap px-6 py-2.5 rounded-full text-[9px] font-black uppercase tracking-widest border transition-all ${filter === cat ? 'bg-slate-900 text-white border-slate-900 shadow-xl' : 'bg-white text-slate-400 border-slate-100 hover:border-slate-300'}`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="space-y-12">
        {filtered.length === 0 ? (
          <div className="py-24 text-center opacity-30">
            <div className="text-6xl mb-6">📁</div>
            <p className="font-black text-[10px] uppercase tracking-[0.3em] text-slate-900">Database Empty</p>
          </div>
        ) : (
          filtered.map(report => {
            const days = getDaysElapsed(report.timestamp);
            const isEscalationEligible = report.mode === ReportMode.INFRASTRUCTURE && days >= 7 && report.status !== ReportStatus.RESOLVED && report.status !== ReportStatus.ESCALATED;

            return (
              <div key={report.id} className={`bg-white rounded-[2.5rem] border overflow-hidden flex flex-col group animate-in slide-in-from-bottom-8 transition-all ${isEscalationEligible ? 'border-rose-300 ring-2 ring-rose-100 shadow-[0_20px_60px_-15px_rgba(225,29,72,0.2)]' : 'border-slate-200/60 shadow-2xl shadow-slate-300/30'}`}>
                
                <div className="relative h-80 bg-slate-950">
                  <div className="flex h-full overflow-x-auto snap-x snap-mandatory no-scrollbar">
                    {report.images.map((img, idx) => (
                      <div key={idx} className="flex-shrink-0 w-full h-full snap-center relative">
                        <img src={img} className="w-full h-full object-cover opacity-80" alt="Capture" />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent pointer-events-none"></div>
                      </div>
                    ))}
                  </div>

                  {isEscalationEligible && (
                    <div className="absolute inset-0 border-[6px] border-rose-600/20 animate-pulse pointer-events-none"></div>
                  )}

                  <div className="absolute top-6 left-6 flex flex-col gap-2 z-10">
                    <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10">
                      <div className={`w-1.5 h-1.5 rounded-full ${days >= 7 ? 'bg-rose-500' : 'bg-indigo-500'}`}></div>
                      <span className="text-[7px] text-white font-black uppercase tracking-[0.2em]">{days} Days Elapsed</span>
                    </div>
                  </div>

                  <div className="absolute top-6 right-6 z-10">
                    <div className={`px-4 py-2 rounded-2xl text-[9px] font-black uppercase tracking-[0.1em] shadow-2xl backdrop-blur-xl border border-white/20 ${report.urgencyLevel === 'CRITICAL' || isEscalationEligible ? 'bg-rose-600/90 text-white' : 'bg-white/90 text-slate-900'}`}>
                      {isEscalationEligible ? 'NEGLIGENCE DETECTED' : (report.urgencyLevel || 'Standard')}
                    </div>
                  </div>
                </div>

                <div className="p-8 space-y-8 bg-gradient-to-b from-white to-slate-50/30">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${report.mode === ReportMode.SECURITY ? 'text-rose-600' : 'text-indigo-600'}`}>
                        {report.category}
                      </p>
                      <h3 className="text-slate-800 font-bold text-base tracking-tight italic">"{report.description}"</h3>
                    </div>
                    <div className="text-right">
                      <span className="block text-[9px] font-black text-slate-300 uppercase">Case ID</span>
                      <span className="block text-[11px] font-black text-slate-900 mono">{report.id}</span>
                    </div>
                  </div>

                  {/* Negligence/Escalation Module */}
                  {isEscalationEligible && (
                    <div className="p-6 rounded-[2rem] bg-rose-50 border-2 border-rose-200 animate-in zoom-in-95">
                      <div className="flex items-center gap-3 mb-4">
                         <div className="w-8 h-8 bg-rose-600 rounded-xl flex items-center justify-center text-white text-xl">🚨</div>
                         <div>
                            <h4 className="text-[10px] font-black text-rose-600 uppercase tracking-widest">7-Day Negligence Protocol</h4>
                            <p className="text-[8px] font-bold text-rose-400 uppercase">Police Escalation Portal Active</p>
                         </div>
                      </div>
                      
                      {escalatingId === report.id ? (
                        <div className="space-y-4 animate-in slide-in-from-top-2">
                          <textarea 
                            value={escReason}
                            onChange={(e) => setEscReason(e.target.value)}
                            placeholder="State why it remains unrepaired (e.g., 'Office ignored contact', 'Repair failed')..."
                            className="w-full bg-white border border-rose-200 rounded-2xl p-4 text-xs font-bold focus:ring-2 ring-rose-100 outline-none"
                          />
                          <div className="flex gap-2">
                            <button 
                              onClick={() => handleEscalationSubmit(report)} 
                              className="flex-1 bg-rose-600 text-white font-black py-4 rounded-xl text-[10px] uppercase tracking-widest shadow-lg shadow-rose-200"
                            >
                              Transmit to Police
                            </button>
                            <button onClick={() => setEscalatingId(null)} className="px-4 bg-slate-200 text-slate-600 font-black rounded-xl text-[10px]">Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <button 
                          onClick={() => setEscalatingId(report.id)}
                          className="w-full bg-rose-600 text-white font-black py-4 rounded-xl text-[10px] uppercase tracking-widest shadow-lg shadow-rose-200 active:scale-95 transition-all"
                        >
                          Report Negligence to Police
                        </button>
                      )}
                    </div>
                  )}

                  {/* Standard Communication Buttons */}
                  {!isEscalationEligible && report.status !== ReportStatus.ESCALATED && (
                    <div className="grid grid-cols-1 gap-3">
                      <button 
                        onClick={() => generateEmail(report, report.mode === ReportMode.INFRASTRUCTURE ? 'MUNICIPAL' : 'POLICE')}
                        className={`w-full py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 border-2 transition-all active:scale-95 ${report.mode === ReportMode.SECURITY ? 'bg-rose-50 border-rose-100 text-rose-600' : 'bg-indigo-50 border-indigo-100 text-indigo-600'}`}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
                        Mail to {report.mode === ReportMode.INFRASTRUCTURE ? 'Municipal Office' : 'Police Station'}
                      </button>
                    </div>
                  )}

                  {report.status === ReportStatus.ESCALATED && (
                    <div className="p-6 rounded-[2rem] bg-slate-900 text-white border-2 border-slate-700">
                      <div className="flex items-center gap-3 mb-2">
                         <div className="w-4 h-4 bg-rose-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(244,63,94,0.8)]"></div>
                         <h4 className="text-[10px] font-black uppercase tracking-widest text-rose-400">Escalated to Police</h4>
                      </div>
                      <p className="text-xs font-bold leading-relaxed italic text-slate-300">"{report.escalationReason}"</p>
                      <button 
                        onClick={() => generateEmail(report, 'ESCALATION')}
                        className="mt-4 w-full py-2 bg-slate-800 rounded-xl text-[8px] font-black uppercase tracking-widest text-slate-400 border border-slate-700"
                      >
                        Resend Police Copy
                      </button>
                    </div>
                  )}

                  <div className="space-y-4 pt-8 border-t border-slate-100">
                    <div className="flex items-center justify-between px-2">
                      <div className="flex items-center gap-3">
                        <div className={`w-2.5 h-2.5 rounded-full ring-4 ring-slate-50 ${report.status === ReportStatus.RESOLVED ? 'bg-emerald-500' : (report.status === ReportStatus.ESCALATED ? 'bg-rose-500' : 'bg-indigo-600')}`}></div>
                        <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest">{report.status}</span>
                      </div>
                      {report.status !== ReportStatus.RESOLVED && (
                        <button 
                          onClick={() => onUpdateReport({...report, status: ReportStatus.RESOLVED})} 
                          className="text-[9px] font-black uppercase tracking-widest text-slate-400 hover:text-indigo-600 transition-colors"
                        >
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ReportList;
