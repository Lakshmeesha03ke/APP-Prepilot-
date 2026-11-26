import { 
  UserProfile, 
  AreaScore, 
  PlacementArea, 
  DailyTask, 
  Attempt, 
  StreakData, 
  SpacedRevisionItem, 
  AchievementBadge 
} from '../types';
import { PLACEMENT_AREAS, INITIAL_QUESTION_BANK } from '../data/questionBank';
import { generateTopThreeTasks, ROLE_WEIGHTS } from './priorityEngine';

const STORAGE_KEY_PREFIX = 'prepilot_';

function getTodayString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createInitialAreaScores(targetRole: string = 'Software Development Engineer (SDE)'): Record<PlacementArea, AreaScore> {
  const roleWeights = ROLE_WEIGHTS[targetRole] || ROLE_WEIGHTS['Software Development Engineer (SDE)'];
  
  const scores: Record<PlacementArea, AreaScore> = {
    aptitude: {
      area: 'aptitude',
      name: PLACEMENT_AREAS.aptitude.name,
      score: 0,
      targetScore: 80,
      weight: roleWeights.aptitude,
      assessed: false,
      attemptCount: 0,
      topics: {},
    },
    dsa: {
      area: 'dsa',
      name: PLACEMENT_AREAS.dsa.name,
      score: 0,
      targetScore: 85,
      weight: roleWeights.dsa,
      assessed: false,
      attemptCount: 0,
      topics: {},
    },
    core_cs: {
      area: 'core_cs',
      name: PLACEMENT_AREAS.core_cs.name,
      score: 0,
      targetScore: 80,
      weight: roleWeights.core_cs,
      assessed: false,
      attemptCount: 0,
      topics: {},
    },
    tech_interview: {
      area: 'tech_interview',
      name: PLACEMENT_AREAS.tech_interview.name,
      score: 0,
      targetScore: 75,
      weight: roleWeights.tech_interview,
      assessed: false,
      attemptCount: 0,
      topics: {},
    },
    hr_interview: {
      area: 'hr_interview',
      name: PLACEMENT_AREAS.hr_interview.name,
      score: 0,
      targetScore: 80,
      weight: roleWeights.hr_interview,
      assessed: false,
      attemptCount: 0,
      topics: {},
    },
    resume: {
      area: 'resume',
      name: PLACEMENT_AREAS.resume.name,
      score: 0,
      targetScore: 85,
      weight: roleWeights.resume,
      assessed: false,
      attemptCount: 0,
      topics: {},
    },
  };

  return scores;
}

// Preset persona 1: Arjun (SDE Aspirant with strong Aptitude but weak DSA)
const ARJUN_PROFILE: UserProfile = {
  id: 'usr-arjun-01',
  fullName: 'Arjun Sharma',
  email: 'arjun.sharma@campus.edu',
  phone: '+91 98765 43210',
  targetRole: 'Software Development Engineer (SDE)',
  college: 'National Institute of Technology',
  graduationYear: 2027,
  driveDate: new Date(Date.now() + 38 * 86400000).toISOString().split('T')[0], // 38 days from today
  dailyHours: 3,
  createdAt: '2026-09-01T08:00:00.000Z',
};

const ARJUN_SCORES: Record<PlacementArea, AreaScore> = {
  aptitude: {
    area: 'aptitude',
    name: 'Quantitative & Logical Aptitude',
    score: 85,
    targetScore: 80,
    weight: 1.0,
    assessed: true,
    attemptCount: 6,
    lastAssessedDate: '2026-10-12',
    topics: {
      'Time and Work': { topic: 'Time and Work', score: 90, attemptCount: 3 },
      'Profit and Loss': { topic: 'Profit and Loss', score: 85, attemptCount: 2 },
      'Syllogisms & Logic': { topic: 'Syllogisms & Logic', score: 80, attemptCount: 1 },
    },
  },
  dsa: {
    area: 'dsa',
    name: 'Programming & Data Structures',
    score: 35, // Significantly weak!
    targetScore: 85,
    weight: 1.5,
    assessed: true,
    attemptCount: 4,
    lastAssessedDate: '2026-10-14',
    topics: {
      'Dynamic Programming': { topic: 'Dynamic Programming', score: 20, attemptCount: 2 },
      'Trees & BST': { topic: 'Trees & BST', score: 40, attemptCount: 1 },
      'Arrays & Two Pointers': { topic: 'Arrays & Two Pointers', score: 50, attemptCount: 1 },
    },
  },
  core_cs: {
    area: 'core_cs',
    name: 'Core Computer Science',
    score: 60,
    targetScore: 80,
    weight: 1.3,
    assessed: true,
    attemptCount: 3,
    lastAssessedDate: '2026-10-10',
    topics: {
      'Operating Systems - Deadlocks': { topic: 'Operating Systems - Deadlocks', score: 50, attemptCount: 1 },
      'DBMS - Normalization': { topic: 'DBMS - Normalization', score: 65, attemptCount: 1 },
      'Computer Networks - TCP/IP': { topic: 'Computer Networks - TCP/IP', score: 65, attemptCount: 1 },
    },
  },
  tech_interview: {
    area: 'tech_interview',
    name: 'Technical Interview Prep',
    score: 55,
    targetScore: 75,
    weight: 1.2,
    assessed: true,
    attemptCount: 2,
    lastAssessedDate: '2026-10-08',
    topics: {
      'System Design Fundamentals': { topic: 'System Design Fundamentals', score: 50, attemptCount: 1 },
      'Language Internals': { topic: 'Language Internals', score: 60, attemptCount: 1 },
    },
  },
  hr_interview: {
    area: 'hr_interview',
    name: 'HR & Behavioral Interview',
    score: 75,
    targetScore: 80,
    weight: 0.8,
    assessed: true,
    attemptCount: 2,
    lastAssessedDate: '2026-10-05',
    topics: {
      'Behavioral Frameworks': { topic: 'Behavioral Frameworks', score: 75, attemptCount: 2 },
    },
  },
  resume: {
    area: 'resume',
    name: 'Resume & Portfolio Review',
    score: 70,
    targetScore: 85,
    weight: 0.9,
    assessed: true,
    attemptCount: 1,
    lastAssessedDate: '2026-10-03',
    topics: {
      'ATS & Screening': { topic: 'ATS & Screening', score: 70, attemptCount: 1 },
    },
  },
};

// Preset persona 2: Priya (Data Analyst Aspirant with high DSA/Math but low Aptitude & Resume)
const PRIYA_PROFILE: UserProfile = {
  id: 'usr-priya-02',
  fullName: 'Priya Nair',
  email: 'priya.nair@campus.edu',
  phone: '+91 98123 45678',
  targetRole: 'Data Analyst / Data Engineer',
  college: 'Vellore Institute of Technology',
  graduationYear: 2027,
  driveDate: new Date(Date.now() + 21 * 86400000).toISOString().split('T')[0], // 21 days left
  dailyHours: 2,
  createdAt: '2026-09-10T10:00:00.000Z',
};

const PRIYA_SCORES: Record<PlacementArea, AreaScore> = {
  aptitude: {
    area: 'aptitude',
    name: 'Quantitative & Logical Aptitude',
    score: 40, // Weak in Aptitude!
    targetScore: 85,
    weight: 1.4, // High weight for Data Analyst
    assessed: true,
    attemptCount: 3,
    lastAssessedDate: '2026-10-11',
    topics: {
      'Speed, Time and Distance': { topic: 'Speed, Time and Distance', score: 35, attemptCount: 1 },
      'Data Sufficiency': { topic: 'Data Sufficiency', score: 45, attemptCount: 2 },
    },
  },
  dsa: {
    area: 'dsa',
    name: 'Programming & Data Structures',
    score: 80, // Strong in coding
    targetScore: 80,
    weight: 1.1,
    assessed: true,
    attemptCount: 5,
    lastAssessedDate: '2026-10-14',
    topics: {
      'Arrays & Two Pointers': { topic: 'Arrays & Two Pointers', score: 85, attemptCount: 2 },
      'Stacks & Queues': { topic: 'Stacks & Queues', score: 80, attemptCount: 2 },
      'Trees & BST': { topic: 'Trees & BST', score: 75, attemptCount: 1 },
    },
  },
  core_cs: {
    area: 'core_cs',
    name: 'Core Computer Science',
    score: 75,
    targetScore: 85,
    weight: 1.3,
    assessed: true,
    attemptCount: 4,
    lastAssessedDate: '2026-10-13',
    topics: {
      'DBMS - Normalization': { topic: 'DBMS - Normalization', score: 85, attemptCount: 2 },
      'Operating Systems': { topic: 'Operating Systems', score: 65, attemptCount: 2 },
    },
  },
  tech_interview: {
    area: 'tech_interview',
    name: 'Technical Interview Prep',
    score: 65,
    targetScore: 75,
    weight: 1.1,
    assessed: true,
    attemptCount: 2,
    lastAssessedDate: '2026-10-09',
    topics: {
      'Databases & Indexing': { topic: 'Databases & Indexing', score: 70, attemptCount: 1 },
    },
  },
  hr_interview: {
    area: 'hr_interview',
    name: 'HR & Behavioral Interview',
    score: 70,
    targetScore: 80,
    weight: 0.9,
    assessed: true,
    attemptCount: 1,
    lastAssessedDate: '2026-10-06',
    topics: {
      'Career Motivation': { topic: 'Career Motivation', score: 70, attemptCount: 1 },
    },
  },
  resume: {
    area: 'resume',
    name: 'Resume & Portfolio Review',
    score: 35, // Very weak resume!
    targetScore: 85,
    weight: 0.9,
    assessed: true,
    attemptCount: 1,
    lastAssessedDate: '2026-10-04',
    topics: {
      'ATS & Screening': { topic: 'ATS & Screening', score: 35, attemptCount: 1 },
    },
  },
};

export class StorageService {
  private static getUserKey(uid: string, key: string): string {
    return `${STORAGE_KEY_PREFIX}${uid}_${key}`;
  }

  // Active User session
  static getActiveUser(): UserProfile | null {
    try {
      const data = localStorage.getItem(`${STORAGE_KEY_PREFIX}current_user`);
      if (data) return JSON.parse(data);
      // Default to Arjun Sharma for instant demonstration
      this.setActiveUser(ARJUN_PROFILE);
      return ARJUN_PROFILE;
    } catch {
      return ARJUN_PROFILE;
    }
  }

  static setActiveUser(user: UserProfile | null): void {
    if (user) {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}current_user`, JSON.stringify(user));
      // Ensure user profile is registered
      this.saveUserProfile(user);
    } else {
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}current_user`);
    }
  }

  // Switch to preset persona for instant exam/demo verification
  static switchToPreset(persona: 'arjun' | 'priya'): UserProfile {
    if (persona === 'arjun') {
      this.setActiveUser(ARJUN_PROFILE);
      this.saveAreaScores(ARJUN_PROFILE.id, ARJUN_SCORES);
      this.saveStreak(ARJUN_PROFILE.id, {
        currentStreak: 4,
        longestStreak: 7,
        lastActiveDate: getTodayString(),
        activityHistory: {
          [getTodayString()]: { count: 2, minutes: 45, activities: ['DSA Practice Test', 'Core CS Review'] },
        },
      });
      return ARJUN_PROFILE;
    } else {
      this.setActiveUser(PRIYA_PROFILE);
      this.saveAreaScores(PRIYA_PROFILE.id, PRIYA_SCORES);
      this.saveStreak(PRIYA_PROFILE.id, {
        currentStreak: 2,
        longestStreak: 5,
        lastActiveDate: getTodayString(),
        activityHistory: {
          [getTodayString()]: { count: 1, minutes: 30, activities: ['Aptitude Practice'] },
        },
      });
      return PRIYA_PROFILE;
    }
  }

  static saveUserProfile(profile: UserProfile): void {
    localStorage.setItem(this.getUserKey(profile.id, 'profile'), JSON.stringify(profile));
  }

  static getUserProfile(uid: string): UserProfile | null {
    const data = localStorage.getItem(this.getUserKey(uid, 'profile'));
    return data ? JSON.parse(data) : null;
  }

  // Area Scores
  static getAreaScores(uid: string, targetRole: string): Record<PlacementArea, AreaScore> {
    const key = this.getUserKey(uid, 'area_scores');
    const data = localStorage.getItem(key);
    if (data) {
      try {
        return JSON.parse(data);
      } catch {}
    }

    if (uid === ARJUN_PROFILE.id) {
      this.saveAreaScores(uid, ARJUN_SCORES);
      return ARJUN_SCORES;
    }
    if (uid === PRIYA_PROFILE.id) {
      this.saveAreaScores(uid, PRIYA_SCORES);
      return PRIYA_SCORES;
    }

    const initial = createInitialAreaScores(targetRole);
    this.saveAreaScores(uid, initial);
    return initial;
  }

  static saveAreaScores(uid: string, scores: Record<PlacementArea, AreaScore>): void {
    localStorage.setItem(this.getUserKey(uid, 'area_scores'), JSON.stringify(scores));
  }

  // Attempts
  static getAttempts(uid: string): Attempt[] {
    const key = this.getUserKey(uid, 'attempts');
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  }

  // Record an attempt and recalculate scores + streaks + recommendations!
  static recordAttempt(uid: string, attempt: Attempt, targetRole: string): {
    updatedScores: Record<PlacementArea, AreaScore>;
    updatedTasks: DailyTask[];
    updatedStreak: StreakData;
  } {
    // 1. Save attempt in history
    const attempts = this.getAttempts(uid);
    attempts.unshift(attempt);
    localStorage.setItem(this.getUserKey(uid, 'attempts'), JSON.stringify(attempts));

    // 2. Recalculate area score
    const scores = this.getAreaScores(uid, targetRole);
    const areaData = scores[attempt.area];

    // Rolling weighted score update:
    // If first attempt, score = attempt.score
    // Otherwise rolling 65% previous + 35% recent attempt
    if (!areaData.assessed || areaData.attemptCount === 0) {
      areaData.score = Math.round(attempt.score);
      areaData.assessed = true;
      areaData.attemptCount = 1;
    } else {
      areaData.score = Math.round(areaData.score * 0.65 + attempt.score * 0.35);
      areaData.attemptCount += 1;
    }
    areaData.lastAssessedDate = getTodayString();

    // Update topic score if topic exists
    if (attempt.topic) {
      const currentTopic = areaData.topics[attempt.topic] || {
        topic: attempt.topic,
        score: attempt.score,
        attemptCount: 0,
      };
      currentTopic.attemptCount += 1;
      currentTopic.score = Math.round(
        currentTopic.attemptCount === 1 ? attempt.score : (currentTopic.score * 0.6 + attempt.score * 0.4)
      );
      currentTopic.lastAttemptDate = getTodayString();
      areaData.topics[attempt.topic] = currentTopic;
    }

    this.saveAreaScores(uid, scores);

    // 3. Update qualifying streak
    const streak = this.recordQualifyingActivity(
      uid, 
      `${attempt.area.toUpperCase()} ${attempt.testType} (${attempt.correctCount}/${attempt.totalQuestions})`,
      Math.round(attempt.timeSpentSeconds / 60)
    );

    // 4. Update Spaced Revision item
    this.updateSpacedRevision(uid, attempt.area, attempt.topic || 'General Practice', attempt.score >= 70);

    // 5. Generate fresh top three tasks
    const tasks = generateTopThreeTasks(scores, targetRole);
    this.saveDailyTasks(uid, tasks);

    return {
      updatedScores: scores,
      updatedTasks: tasks,
      updatedStreak: streak,
    };
  }

  // Daily Tasks
  static getDailyTasks(uid: string, targetRole: string, dailyHours: number = 2): DailyTask[] {
    const key = this.getUserKey(uid, `daily_tasks_${getTodayString()}`);
    const data = localStorage.getItem(key);
    if (data) {
      try {
        return JSON.parse(data);
      } catch {}
    }

    const scores = this.getAreaScores(uid, targetRole);
    const newTasks = generateTopThreeTasks(scores, targetRole, dailyHours);
    this.saveDailyTasks(uid, newTasks);
    return newTasks;
  }

  static saveDailyTasks(uid: string, tasks: DailyTask[]): void {
    localStorage.setItem(this.getUserKey(uid, `daily_tasks_${getTodayString()}`), JSON.stringify(tasks));
  }

  static toggleTaskCompletion(uid: string, taskId: string, targetRole: string): DailyTask[] {
    const tasks = this.getDailyTasks(uid, targetRole);
    const target = tasks.find(t => t.id === taskId);
    if (target) {
      target.completed = !target.completed;
      if (target.completed) {
        this.recordQualifyingActivity(uid, `Completed Task: ${target.title}`, target.durationMinutes);
      }
      this.saveDailyTasks(uid, tasks);
    }
    return tasks;
  }

  // Streak Management
  static getStreak(uid: string): StreakData {
    const key = this.getUserKey(uid, 'streak');
    const data = localStorage.getItem(key);
    if (data) {
      try {
        return JSON.parse(data);
      } catch {}
    }
    return {
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: '',
      activityHistory: {},
    };
  }

  static saveStreak(uid: string, streak: StreakData): void {
    localStorage.setItem(this.getUserKey(uid, 'streak'), JSON.stringify(streak));
  }

  static recordQualifyingActivity(uid: string, activityName: string, durationMinutes: number = 15): StreakData {
    const streak = this.getStreak(uid);
    const today = getTodayString();
    
    // Check if already active today
    if (!streak.activityHistory[today]) {
      streak.activityHistory[today] = {
        count: 1,
        minutes: durationMinutes,
        activities: [activityName],
      };

      // Check if lastActiveDate was yesterday
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayString = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

      if (streak.lastActiveDate === yesterdayString) {
        streak.currentStreak += 1;
      } else if (streak.lastActiveDate === today) {
        // Same day, streak doesn't change
      } else {
        // Missed one or more days
        streak.currentStreak = 1;
      }

      streak.longestStreak = Math.max(streak.longestStreak, streak.currentStreak);
      streak.lastActiveDate = today;
    } else {
      // Already counted day for streak, just append activity record
      streak.activityHistory[today].count += 1;
      streak.activityHistory[today].minutes += durationMinutes;
      streak.activityHistory[today].activities.push(activityName);
    }

    this.saveStreak(uid, streak);
    return streak;
  }

  // Spaced Revision
  static getSpacedRevisionItems(uid: string): SpacedRevisionItem[] {
    const key = this.getUserKey(uid, 'revision_items');
    const data = localStorage.getItem(key);
    if (data) {
      try {
        return JSON.parse(data);
      } catch {}
    }
    // Default initial spaced revision items
    const initial: SpacedRevisionItem[] = [
      {
        id: 'rev-01',
        topic: 'Operating Systems - Deadlocks',
        area: 'core_cs',
        intervalDays: 1,
        easeFactor: 2.5,
        lastReviewedDate: '2026-10-14',
        nextDueDate: getTodayString(),
        status: 'due',
      },
      {
        id: 'rev-02',
        topic: 'Dynamic Programming',
        area: 'dsa',
        intervalDays: 2,
        easeFactor: 2.2,
        lastReviewedDate: '2026-10-13',
        nextDueDate: getTodayString(),
        status: 'due',
      },
      {
        id: 'rev-03',
        topic: 'Time and Work',
        area: 'aptitude',
        intervalDays: 4,
        easeFactor: 2.7,
        lastReviewedDate: '2026-10-12',
        nextDueDate: '2026-10-16',
        status: 'upcoming',
      },
    ];
    localStorage.setItem(key, JSON.stringify(initial));
    return initial;
  }

  static updateSpacedRevision(uid: string, area: PlacementArea, topic: string, succeeded: boolean): void {
    const items = this.getSpacedRevisionItems(uid);
    const existing = items.find(i => i.topic.toLowerCase() === topic.toLowerCase());
    const today = getTodayString();

    if (existing) {
      existing.lastReviewedDate = today;
      if (succeeded) {
        existing.intervalDays = Math.round(existing.intervalDays * existing.easeFactor);
        existing.easeFactor = Math.min(3.0, existing.easeFactor + 0.1);
        existing.status = existing.intervalDays >= 7 ? 'mastered' : 'upcoming';
      } else {
        existing.intervalDays = 1; // reset to 1 day for repeated struggle
        existing.easeFactor = Math.max(1.3, existing.easeFactor - 0.2);
        existing.status = 'due';
      }
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + existing.intervalDays);
      existing.nextDueDate = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(nextDate.getDate()).padStart(2, '0')}`;
    } else {
      const interval = succeeded ? 2 : 1;
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + interval);
      items.push({
        id: `rev-${Date.now()}`,
        topic,
        area,
        intervalDays: interval,
        easeFactor: 2.5,
        lastReviewedDate: today,
        nextDueDate: `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(nextDate.getDate()).padStart(2, '0')}`,
        status: succeeded ? 'upcoming' : 'due',
      });
    }

    localStorage.setItem(this.getUserKey(uid, 'revision_items'), JSON.stringify(items));
  }

  // Badges
  static getBadges(uid: string): AchievementBadge[] {
    const key = this.getUserKey(uid, 'badges');
    const data = localStorage.getItem(key);
    if (data) {
      try {
        return JSON.parse(data);
      } catch {}
    }
    const initial: AchievementBadge[] = [
      {
        id: 'b-first-step',
        title: 'Diagnostic Pioneer',
        description: 'Completed your first 6-area placement diagnostic assessment.',
        icon: 'Compass',
        unlocked: true,
        unlockedAt: '2026-10-10',
        category: 'diagnostic',
      },
      {
        id: 'b-streak-3',
        title: 'Consistency Spark',
        description: 'Maintained a 3-day active placement study streak.',
        icon: 'Flame',
        unlocked: true,
        unlockedAt: '2026-10-13',
        category: 'streak',
      },
      {
        id: 'b-readiness-75',
        title: 'Placement Ready (75+)',
        description: 'Achieved a Placement Readiness Score of 75 or higher.',
        icon: 'Trophy',
        unlocked: false,
        category: 'readiness',
      },
      {
        id: 'b-dsa-warrior',
        title: 'DSA Challenger',
        description: 'Solved at least 10 Data Structures & Algorithm practice questions.',
        icon: 'Code',
        unlocked: false,
        category: 'practice',
      },
    ];
    localStorage.setItem(key, JSON.stringify(initial));
    return initial;
  }

  // ==========================================
  // CREDENTIALS, OTP & PASSWORD RECOVERY SUITE
  // ==========================================

  // Clean identifier (strip formatting from phone or lowercase email)
  private static sanitizeIdentifier(id: string): string {
    return id.trim().toLowerCase().replace(/[\s\-()]/g, '');
  }

  // Save / update password
  static saveUserCredentials(identifier: string, password: string): void {
    const key = this.sanitizeIdentifier(identifier);
    localStorage.setItem(`${STORAGE_KEY_PREFIX}cred_${key}`, password);
  }

  // Get saved password
  static getUserPassword(identifier: string): string | null {
    const key = this.sanitizeIdentifier(identifier);
    // Pre-seed demo users if not set
    if (key.includes('arjun') || key.includes('9876543210')) {
      const stored = localStorage.getItem(`${STORAGE_KEY_PREFIX}cred_${key}`);
      return stored || 'student123';
    }
    if (key.includes('priya') || key.includes('9812345678')) {
      const stored = localStorage.getItem(`${STORAGE_KEY_PREFIX}cred_${key}`);
      return stored || 'student123';
    }
    return localStorage.getItem(`${STORAGE_KEY_PREFIX}cred_${key}`);
  }

  // Find user by either email or phone number
  static findUserByIdentifier(identifier: string): UserProfile | null {
    const clean = this.sanitizeIdentifier(identifier);
    if (!clean) return null;

    // Check currently active user
    const current = this.getActiveUser();
    if (current) {
      if (
        this.sanitizeIdentifier(current.email) === clean ||
        (current.phone && this.sanitizeIdentifier(current.phone) === clean)
      ) {
        return current;
      }
    }

    // Check Arjun preset
    if (
      this.sanitizeIdentifier(ARJUN_PROFILE.email) === clean ||
      (ARJUN_PROFILE.phone && this.sanitizeIdentifier(ARJUN_PROFILE.phone) === clean)
    ) {
      return ARJUN_PROFILE;
    }

    // Check Priya preset
    if (
      this.sanitizeIdentifier(PRIYA_PROFILE.email) === clean ||
      (PRIYA_PROFILE.phone && this.sanitizeIdentifier(PRIYA_PROFILE.phone) === clean)
    ) {
      return PRIYA_PROFILE;
    }

    // Check saved users list
    try {
      const usersData = localStorage.getItem(`${STORAGE_KEY_PREFIX}registered_users`);
      if (usersData) {
        const users: UserProfile[] = JSON.parse(usersData);
        const found = users.find(
          u =>
            this.sanitizeIdentifier(u.email) === clean ||
            (u.phone && this.sanitizeIdentifier(u.phone) === clean)
        );
        if (found) return found;
      }
    } catch {
      // ignore
    }

    // Fallback: if not found, create a placeholder profile matching the identifier
    const isEmail = clean.includes('@');
    const fallbackUser: UserProfile = {
      id: `usr-${Date.now()}`,
      fullName: isEmail ? clean.split('@')[0] : `Student (${clean.slice(-4)})`,
      email: isEmail ? clean : `${clean}@student.prepilot.edu`,
      phone: isEmail ? '+91 98765 00000' : clean,
      targetRole: 'Software Development Engineer (SDE)',
      dailyHours: 2,
      createdAt: new Date().toISOString(),
    };
    return fallbackUser;
  }

  // Register / save new user to users registry
  static registerNewUser(user: UserProfile, password: string): void {
    try {
      const usersData = localStorage.getItem(`${STORAGE_KEY_PREFIX}registered_users`);
      const users: UserProfile[] = usersData ? JSON.parse(usersData) : [];
      const existingIdx = users.findIndex(u => u.id === user.id || u.email === user.email);
      if (existingIdx >= 0) {
        users[existingIdx] = user;
      } else {
        users.push(user);
      }
      localStorage.setItem(`${STORAGE_KEY_PREFIX}registered_users`, JSON.stringify(users));
    } catch {
      // ignore
    }

    // Save credentials under email and phone
    if (user.email) this.saveUserCredentials(user.email, password);
    if (user.phone) this.saveUserCredentials(user.phone, password);
    this.setActiveUser(user);
  }

  // Send realistic 6-digit OTP to mobile or email
  static sendOtp(
    identifier: string,
    channel: 'mobile' | 'email'
  ): { success: boolean; otp: string; channel: 'mobile' | 'email'; target: string; message: string } {
    const clean = this.sanitizeIdentifier(identifier);
    // Generate secure 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    const payload = { otp, expiresAt, channel, identifier: clean };
    localStorage.setItem(`${STORAGE_KEY_PREFIX}otp_${clean}`, JSON.stringify(payload));

    const target = channel === 'mobile' 
      ? `SMS to ${identifier.length > 4 ? identifier.slice(0, 3) + '••••' + identifier.slice(-3) : identifier}`
      : `Email to ${identifier}`;

    return {
      success: true,
      otp,
      channel,
      target,
      message: `Verification OTP has been sent via ${target}.`,
    };
  }

  // Verify entered OTP code
  static verifyOtp(identifier: string, enteredOtp: string): { valid: boolean; message: string } {
    const clean = this.sanitizeIdentifier(identifier);
    const stored = localStorage.getItem(`${STORAGE_KEY_PREFIX}otp_${clean}`);

    if (!stored) {
      return { valid: false, message: 'No active OTP found. Please request a new code.' };
    }

    try {
      const data = JSON.parse(stored);
      if (Date.now() > data.expiresAt) {
        localStorage.removeItem(`${STORAGE_KEY_PREFIX}otp_${clean}`);
        return { valid: false, message: 'OTP has expired (valid for 10 minutes). Please request a new code.' };
      }

      if (data.otp !== enteredOtp.trim()) {
        return { valid: false, message: 'Invalid OTP code. Please check and try again.' };
      }

      return { valid: true, message: 'OTP successfully verified!' };
    } catch {
      return { valid: false, message: 'Verification error. Please retry.' };
    }
  }

  // Reset Password after OTP verification
  static resetPassword(
    identifier: string,
    newPassword: string
  ): { success: boolean; user: UserProfile; message: string } {
    const clean = this.sanitizeIdentifier(identifier);
    this.saveUserCredentials(clean, newPassword);

    const user = this.findUserByIdentifier(clean) || {
      id: `usr-${Date.now()}`,
      fullName: clean.includes('@') ? clean.split('@')[0] : 'Campus Student',
      email: clean.includes('@') ? clean : `${clean}@student.prepilot.edu`,
      phone: clean.includes('@') ? undefined : clean,
      targetRole: 'Software Development Engineer (SDE)',
      dailyHours: 2,
      createdAt: new Date().toISOString(),
    };

    // Keep active user and clean OTP
    this.setActiveUser(user);
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}otp_${clean}`);

    return {
      success: true,
      user,
      message: 'Password has been successfully updated! You are now logged in.',
    };
  }
}

