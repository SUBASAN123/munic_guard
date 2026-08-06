
import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import ReportForm from './components/ReportForm';
import ReportList from './components/ReportList';
import SafetyPortal from './components/SafetyPortal';
import EmergencyPortal from './components/EmergencyPortal';
import { Report, AppTab } from './types';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>('report');
  const [reports, setReports] = useState<Report[]>([]);
  const [isBooting, setIsBooting] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('municipal_guard_reports_v5');
    if (saved) {
      try {
        setReports(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load reports", e);
      }
    }
    
    // Deep Linking Check
    if (window.location.hash.startsWith('#view-')) {
      setActiveTab('history');
    }

    const timer = setTimeout(() => setIsBooting(false), 2200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    localStorage.setItem('municipal_guard_reports_v5', JSON.stringify(reports));
  }, [reports]);

  const handleReportCreated = (newReport: Report) => {
    setReports(prev => [newReport, ...prev]);
    setActiveTab('history');
  };

  const handleUpdateReport = (updatedReport: Report) => {
    setReports(prev => prev.map(r => r.id === updatedReport.id ? updatedReport : r));
  };

  if (isBooting) {
    return (
      <div className="h-screen w-full bg-indigo-600 flex flex-col items-center justify-center p-12 text-center animate-out fade-out duration-1000">
        <div className="w-20 h-20 bg-white rounded-[2rem] flex items-center justify-center shadow-2xl mb-8 animate-bounce">
          <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#4f46e5" strokeWidth="3"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        </div>
        <h1 className="text-white text-3xl font-black uppercase tracking-tighter italic mb-2">Munic Guard</h1>
        <div className="w-12 h-1 bg-white/20 rounded-full overflow-hidden">
           <div className="h-full bg-white w-1/2 animate-[marquee_1s_linear_infinite]"></div>
        </div>
        <p className="absolute bottom-12 text-white/40 text-[10px] font-black uppercase tracking-[0.3em]">Safety Systems Online</p>
      </div>
    );
  }

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab}>
      {activeTab === 'report' && (
        <div className="animate-in fade-in zoom-in-95 duration-500">
          <ReportForm onReportCreated={handleReportCreated} reports={reports} />
        </div>
      )}
      {activeTab === 'sentinel' && (
        <div className="h-full animate-in fade-in zoom-in-95 duration-500">
          <SafetyPortal />
        </div>
      )}
      {activeTab === 'emergency' && (
        <div className="h-full animate-in fade-in zoom-in-95 duration-500">
          <EmergencyPortal />
        </div>
      )}
      {activeTab === 'history' && (
        <div className="animate-in fade-in slide-in-from-bottom-6 duration-500">
          <ReportList reports={reports} onUpdateReport={handleUpdateReport} />
        </div>
      )}
    </Layout>
  );
};

export default App;
