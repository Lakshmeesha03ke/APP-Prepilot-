import React, { useState } from 'react';
import { 
  X, 
  Share2, 
  Copy, 
  Check, 
  Smartphone, 
  QrCode, 
  ExternalLink, 
  AlertTriangle, 
  CheckCircle2, 
  Send,
  HelpCircle,
  Sparkles
} from 'lucide-react';

interface ShareAppModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShareAppModal: React.FC<ShareAppModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [showExplanation, setShowExplanation] = useState(true);

  if (!isOpen) return null;

  // Compute public share URL
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const publicShareUrl = currentOrigin.includes('ais-dev-')
    ? currentOrigin.replace('ais-dev-', 'ais-pre-')
    : (currentOrigin && !currentOrigin.includes('localhost') 
        ? currentOrigin 
        : 'https://ais-pre-yzbcvqtqm5c3b3i37awbii-466719036781.asia-southeast1.run.app');

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(publicShareUrl)}&margin=8&bgcolor=0f172a&color=38bdf8`;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(publicShareUrl);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = publicShareUrl;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (e) {
      console.error('Failed to copy link', e);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'PrePilot - Campus Placement Preparation',
          text: 'Practice placement tests, check skill gaps, and get AI interview preparation on PrePilot:',
          url: publicShareUrl,
        });
      } catch (err) {
        // User cancelled or share failed
      }
    } else {
      handleCopy();
    }
  };

  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    `Check out PrePilot - Campus Placement Preparation & Skill Gap Analyzer: ${publicShareUrl}`
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-xl bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden my-6">
        
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-indigo-950/50 to-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-sky-400">
              <Share2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                Share PrePilot App
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Public Link
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Open on any mobile phone, tablet, or send to friends
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto custom-scrollbar">
          
          {/* Explanation Alert: Why ais-pre shows 404 until Share is clicked */}
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs space-y-2 leading-relaxed">
                <p className="font-bold text-amber-300 text-sm">
                  Why you see "Error: Page not found" on the public link:
                </p>
                <p className="text-slate-300">
                  Google Cloud only deploys the public (<code className="bg-slate-950 px-1 py-0.5 rounded text-emerald-300 font-mono">ais-pre-...</code>) URL after you click the <strong>"Share"</strong> or <strong>"Deploy"</strong> button in the <strong>top right corner of AI Studio</strong>.
                </p>
                <div className="p-2.5 bg-slate-950/80 rounded-xl border border-amber-500/20 text-slate-200">
                  <strong className="text-amber-400 font-bold block mb-1">To activate the public link in 10 seconds:</strong>
                  <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-300">
                    <li>Look at the top-right toolbar of your screen in AI Studio.</li>
                    <li>Click the blue or purple <strong>"Share"</strong> (or <strong>"Deploy"</strong>) button.</li>
                    <li>Select <strong>"Anyone with the link can view"</strong> and confirm.</li>
                  </ol>
                </div>
              </div>
            </div>
          </div>

          {/* Copyable Public Link Card */}
          <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Public Shareable URL (Active once shared in AI Studio):</span>
              </label>
              <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                For All Mobiles & Friends
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex-1 bg-slate-900 border border-slate-700/80 px-3 py-2.5 rounded-xl font-mono text-xs text-sky-300 select-all overflow-x-auto whitespace-nowrap">
                {publicShareUrl}
              </div>
              <button
                onClick={handleCopy}
                className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shrink-0 ${
                  copied
                    ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                    : 'bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-lg shadow-sky-500/20'
                }`}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied!' : 'Copy Link'}</span>
              </button>
            </div>

            {/* Quick Share Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 font-bold text-xs transition-colors"
              >
                <Send className="w-4 h-4 text-emerald-400" />
                <span>Send via WhatsApp</span>
              </a>

              <a
                href={publicShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs transition-colors"
              >
                <ExternalLink className="w-4 h-4 text-sky-400" />
                <span>Test in New Tab</span>
              </a>
            </div>
          </div>

          {/* QR Code Section for Instant Phone Camera Scan */}
          <div className="bg-slate-800/40 p-4 sm:p-5 rounded-2xl border border-slate-700/60 flex flex-col sm:flex-row items-center gap-5">
            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-700 shadow-xl shrink-0 flex flex-col items-center">
              <img
                src={qrImageUrl}
                alt="PrePilot Public QR Code"
                className="w-40 h-40 rounded-lg object-contain"
                loading="lazy"
              />
              <span className="text-[10px] text-slate-400 mt-2 font-medium flex items-center gap-1">
                <QrCode className="w-3 h-3 text-sky-400" />
                Scan with Phone Camera
              </span>
            </div>

            <div className="space-y-2.5 text-xs text-slate-300">
              <div className="flex items-center gap-2 text-sky-300 font-bold text-sm">
                <Smartphone className="w-4 h-4" />
                <span>Fast & Reliable Opening on All Mobiles:</span>
              </div>
              <ul className="space-y-2 text-slate-300 text-[11px] leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-sky-500/20 text-sky-400 font-bold flex items-center justify-center shrink-0 text-[10px]">1</span>
                  <span><strong>On iPhone / iPad (iOS Safari):</strong> Open the link in Safari, tap the <strong>Share</strong> button (box with up arrow), and select <strong>"Add to Home Screen"</strong>.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-sky-500/20 text-sky-400 font-bold flex items-center justify-center shrink-0 text-[10px]">2</span>
                  <span><strong>On Android (Chrome / Brave):</strong> Tap the <strong>"Install App"</strong> button at top or the browser menu <strong>"Install app / Add to Home screen"</strong>.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center shrink-0 text-[10px]">⚡</span>
                  <span><strong>Instant Presentation Tip:</strong> Once added to your phone's Home Screen, the PWA Service Worker caches the code so it launches immediately every time, even if cloud instances are waking up or wifi is spotty!</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Key difference comparison table */}
          <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800 text-[11px] space-y-2">
            <span className="font-bold text-slate-300 uppercase tracking-wider text-[10px]">Quick Reference</span>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between p-2 rounded-lg bg-rose-500/10 border border-rose-500/20">
                <span className="text-rose-300 font-mono">ais-dev-...</span>
                <span className="text-rose-400 font-medium">❌ Only works for you (Build editor session)</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <span className="text-emerald-300 font-mono">ais-pre-...</span>
                <span className="text-emerald-400 font-medium">✅ Works for everyone on all mobiles & PCs</span>
              </div>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
