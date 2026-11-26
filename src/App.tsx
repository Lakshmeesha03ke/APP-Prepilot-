import React, { useState, useEffect } from 'react';
import { 
  UserProfile, 
  AreaScore, 
  PlacementArea, 
  DailyTask, 
  StreakData, 
  SpacedRevisionItem, 
  AchievementBadge,
  Attempt 
} from './types';
import { StorageService } from './services/storageService';
import { Navbar } from './components/Navbar';
import { DashboardView } from './components/DashboardView';
import { AssessmentModal } from './components/AssessmentModal';
import { AiTutorModal } from './components/AiTutorModal';
import { AuthModal } from './components/AuthModal';
import { ShareAppModal } from './components/ShareAppModal';
import { AndroidFrame } from './components/AndroidFrame';
import { OfflineIndicator } from './components/OfflineIndicator';

export default function App() {
  // 1. Session State
  const [currentUser, setCurrentUser] = useState<UserProfile>(() => {
    return StorageService.getActiveUser()!;
  });

  // 2. Performance & Learning Data State
  const [areaScores, setAreaScores] = useState<Record<PlacementArea, AreaScore>>(() => {
    return StorageService.getAreaScores(currentUser.id, currentUser.targetRole);
  });

  const [dailyTasks, setDailyTasks] = useState<DailyTask[]>(() => {
    return StorageService.getDailyTasks(currentUser.id, currentUser.targetRole, currentUser.dailyHours);
  });

  const [streak, setStreak] = useState<StreakData>(() => {
    return StorageService.getStreak(currentUser.id);
  });

  const [revisionItems, setRevisionItems] = useState<SpacedRevisionItem[]>(() => {
    return StorageService.getSpacedRevisionItems(currentUser.id);
  });

  const [badges, setBadges] = useState<AchievementBadge[]>(() => {
    return StorageService.getBadges(currentUser.id);
  });

  // 3. UI & Modal States
  const [isMobileView, setIsMobileView] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [assessmentConfig, setAssessmentConfig] = useState<{
    isOpen: boolean;
    area?: PlacementArea;
    topic?: string;
    isDiagnostic?: boolean;
  }>({ isOpen: false });

  const [aiTutorConfig, setAiTutorConfig] = useState<{
    isOpen: boolean;
    initialTab?: 'weak_question' | 'interview_eval' | 'resume_bullet' | 'drive_plan';
  }>({ isOpen: false });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync canonical and OpenGraph URLs dynamically for any hosted domain
  useEffect(() => {
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    const canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonicalLink) canonicalLink.href = canonicalUrl;
    const ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (ogUrl) ogUrl.content = canonicalUrl;
  }, []);

  // Synchronize data when user changes
  const handleUserChanged = (newUser: UserProfile) => {
    setCurrentUser(newUser);
    const newScores = StorageService.getAreaScores(newUser.id, newUser.targetRole);
    setAreaScores(newScores);
    setDailyTasks(StorageService.getDailyTasks(newUser.id, newUser.targetRole, newUser.dailyHours));
    setStreak(StorageService.getStreak(newUser.id));
    setRevisionItems(StorageService.getSpacedRevisionItems(newUser.id));
    setBadges(StorageService.getBadges(newUser.id));

    showToast(`Switched profile to ${newUser.fullName} (${newUser.targetRole})`);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Toggle Task Completion
  const handleToggleTask = (taskId: string) => {
    const updated = StorageService.toggleTaskCompletion(currentUser.id, taskId, currentUser.targetRole);
    setDailyTasks(updated);
    setStreak(StorageService.getStreak(currentUser.id));
  };

  // Open Assessment
  const handleStartAssessment = (area?: PlacementArea, topic?: string, isDiagnostic = false) => {
    setAssessmentConfig({
      isOpen: true,
      area,
      topic,
      isDiagnostic,
    });
  };

  // Handle Assessment Completion
  const handleAssessmentCompleted = (attempt: Attempt) => {
    const result = StorageService.recordAttempt(currentUser.id, attempt, currentUser.targetRole);
    setAreaScores({ ...result.updatedScores });
    setDailyTasks([...result.updatedTasks]);
    setStreak({ ...result.updatedStreak });
    setRevisionItems(StorageService.getSpacedRevisionItems(currentUser.id));
    setBadges(StorageService.getBadges(currentUser.id));

    showToast(`Assessment recorded! Placement readiness and priority tasks updated.`);
  };

  // Open AI Tutor
  const handleOpenAiTutor = (tab: 'weak_question' | 'interview_eval' | 'resume_bullet' | 'drive_plan' = 'weak_question') => {
    setAiTutorConfig({
      isOpen: true,
      initialTab: tab,
    });
  };

  const appContent = (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans selection:bg-sky-500 selection:text-slate-950">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-sky-500 text-slate-950 font-bold text-xs shadow-2xl animate-fade-in flex items-center gap-2 border border-sky-300">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Offline Status Banner */}
      <OfflineIndicator />

      {/* Main Top Navigation */}
      <Navbar
        user={currentUser}
        streak={streak}
        isMobileView={isMobileView}
        onToggleMobileView={() => setIsMobileView(!isMobileView)}
        onOpenAuth={() => setShowAuthModal(true)}
        onOpenDiagnostic={() => handleStartAssessment(undefined, undefined, true)}
        onOpenShare={() => setShowShareModal(true)}
        onUserChanged={handleUserChanged}
      />

      {/* Main Dashboard */}
      <main className="flex-1 pb-12">
        <DashboardView
          user={currentUser}
          areaScores={areaScores}
          dailyTasks={dailyTasks}
          streak={streak}
          revisionItems={revisionItems}
          badges={badges}
          onToggleTask={handleToggleTask}
          onStartAssessment={handleStartAssessment}
          onOpenAiTutor={handleOpenAiTutor}
          onOpenShare={() => setShowShareModal(true)}
        />
      </main>

      {/* Share / Mobile QR Modal */}
      <ShareAppModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
      />

      {/* Assessment Test Modal */}
      {assessmentConfig.isOpen && (
        <AssessmentModal
          area={assessmentConfig.area}
          topic={assessmentConfig.topic}
          isDiagnostic={assessmentConfig.isDiagnostic}
          userId={currentUser.id}
          onClose={() => setAssessmentConfig({ isOpen: false })}
          onComplete={handleAssessmentCompleted}
        />
      )}

      {/* AI Tutor Suite Modal */}
      {aiTutorConfig.isOpen && (
        <AiTutorModal
          user={currentUser}
          areaScores={areaScores}
          initialTab={aiTutorConfig.initialTab}
          onClose={() => setAiTutorConfig({ isOpen: false })}
        />
      )}

      {/* Authentication & Profile Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onLoginSuccess={handleUserChanged}
      />

    </div>
  );

  return (
    <AndroidFrame
      isMobileView={isMobileView}
      onToggleView={() => setIsMobileView(!isMobileView)}
    >
      {appContent}
    </AndroidFrame>
  );
}
