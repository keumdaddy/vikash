/**
 * Household Chore Wheel — Static Configuration & Seed Data
 */
window.ChoreConfig = (function () {
  'use strict';

  const STORAGE_KEY = 'household_chore_wheel_v1';

  const WHEEL_PALETTES = {
    vibrant: {
      id: 'vibrant',
      name: 'Vibrant Playful',
      description: 'Energetic coral, teal, sunny amber, and plum',
      colors: ['#FF6B4A', '#14B8A6', '#F59E0B', '#8B5CF6', '#EC4899', '#3B82F6', '#10B981', '#F97316']
    },
    sunset: {
      id: 'sunset',
      name: 'Warm Sunset',
      description: 'Cozy terracotta, peach, honey, and berry',
      colors: ['#E63946', '#F77F00', '#FCBF49', '#D62828', '#F28482', '#F4A261', '#E76F51', '#B56576']
    },
    ocean: {
      id: 'ocean',
      name: 'Ocean Breeze',
      description: 'Refreshing sky, aqua, indigo, and seafoam',
      colors: ['#0EA5E9', '#06B6D4', '#3B82F6', '#14B8A6', '#6366F1', '#22D3EE', '#2563EB', '#2DD4BF']
    },
    pastel: {
      id: 'pastel',
      name: 'Soft Pastel',
      description: 'Gentle candy-coated hues for a calm home',
      colors: ['#FF9AA2', '#FFB7B2', '#FFDAC1', '#B5EAD7', '#C7CEEA', '#A0C4FF', '#BDB2FF', '#FFC6FF']
    },
    forest: {
      id: 'forest',
      name: 'Botanical Garden',
      description: 'Fresh sage, emerald, citrus, and eucalyptus',
      colors: ['#059669', '#10B981', '#34D399', '#65A30D', '#0D9488', '#84CC16', '#047857', '#CA8A04']
    }
  };

  const MEMBER_COLORS = [
    '#FF6B4A', '#14B8A6', '#8B5CF6', '#F59E0B',
    '#EC4899', '#3B82F6', '#10B981', '#EF4444',
    '#06B6D4', '#6366F1', '#F97316', '#84CC16'
  ];

  const AVATARS = [
    '🦊', '🐼', '🦁', '🐸', '🐨', '🐯',
    '🐰', '🦉', '🐙', '🦄', '🐻', '🐧',
    '🌟', '🌻', '🍕', '🎧', '🚀', '🎨'
  ];

  const CATEGORIES = [
    { id: 'Kitchen', label: 'Kitchen', icon: 'utensils', color: '#FF6B4A' },
    { id: 'Cleaning', label: 'Cleaning', icon: 'sparkles', color: '#14B8A6' },
    { id: 'Bathroom', label: 'Bathroom', icon: 'droplet', color: '#3B82F6' },
    { id: 'Laundry', label: 'Laundry', icon: 'shirt', color: '#8B5CF6' },
    { id: 'Outdoors', label: 'Outdoors', icon: 'trash', color: '#F59E0B' },
    { id: 'Bedroom', label: 'Bedroom', icon: 'bed', color: '#EC4899' },
    { id: 'General', label: 'General', icon: 'home', color: '#10B981' }
  ];

  const DIFFICULTIES = {
    easy: { id: 'easy', label: 'Easy', points: 1, color: '#10B981' },
    medium: { id: 'medium', label: 'Medium', points: 2, color: '#F59E0B' },
    hard: { id: 'hard', label: 'Hard', points: 3, color: '#EF4444' }
  };

  const SCHEDULES = [
    { id: 'daily', label: 'Daily' },
    { id: 'weekly', label: 'Weekly' },
    { id: 'once', label: 'One-time' }
  ];

  function isoDaysFromNow(days) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function isoTimestampDaysAgo(days, hourOffset = 10) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setHours(hourOffset, 15, 0, 0);
    return d.toISOString();
  }

  function createDefaultState() {
    const members = [
      { id: 'm_maya', name: 'Maya', color: '#FF6B4A', avatar: '🦊', excluded: false, createdAt: isoTimestampDaysAgo(30) },
      { id: 'm_liam', name: 'Liam', color: '#14B8A6', avatar: '🐼', excluded: false, createdAt: isoTimestampDaysAgo(30) },
      { id: 'm_sofia', name: 'Sofia', color: '#8B5CF6', avatar: '🦉', excluded: false, createdAt: isoTimestampDaysAgo(30) },
      { id: 'm_noah', name: 'Noah', color: '#F59E0B', avatar: '🦁', excluded: false, createdAt: isoTimestampDaysAgo(30) }
    ];

    const chores = [
      {
        id: 'c_dishes',
        name: 'Washing dishes',
        description: 'Wash, rinse, and dry dishes, wipe the sink and countertops.',
        category: 'Kitchen',
        difficulty: 'easy',
        estimatedMinutes: 20,
        assignedMemberId: 'm_maya',
        dueDate: isoDaysFromNow(0),
        schedule: 'daily',
        status: 'pending',
        completedAt: null,
        createdAt: isoTimestampDaysAgo(14)
      },
      {
        id: 'c_sweeping',
        name: 'Sweeping',
        description: 'Sweep the living room, hallway, and kitchen floors thoroughly.',
        category: 'Cleaning',
        difficulty: 'easy',
        estimatedMinutes: 15,
        assignedMemberId: 'm_liam',
        dueDate: isoDaysFromNow(0),
        schedule: 'daily',
        status: 'completed',
        completedAt: isoTimestampDaysAgo(0, 9),
        createdAt: isoTimestampDaysAgo(14)
      },
      {
        id: 'c_mopping',
        name: 'Mopping',
        description: 'Mop all hard floors with warm soapy water and let dry.',
        category: 'Cleaning',
        difficulty: 'medium',
        estimatedMinutes: 30,
        assignedMemberId: 'm_sofia',
        dueDate: isoDaysFromNow(1),
        schedule: 'weekly',
        status: 'pending',
        completedAt: null,
        createdAt: isoTimestampDaysAgo(14)
      },
      {
        id: 'c_garbage',
        name: 'Taking out garbage',
        description: 'Empty kitchen and bathroom bins, sort recycling, and replace bags.',
        category: 'Outdoors',
        difficulty: 'easy',
        estimatedMinutes: 10,
        assignedMemberId: 'm_noah',
        dueDate: isoDaysFromNow(-1),
        schedule: 'daily',
        status: 'pending',
        completedAt: null,
        createdAt: isoTimestampDaysAgo(14)
      },
      {
        id: 'c_bathroom',
        name: 'Cleaning bathrooms',
        description: 'Scrub shower, sink, mirror, and toilet; restock fresh towels.',
        category: 'Bathroom',
        difficulty: 'hard',
        estimatedMinutes: 45,
        assignedMemberId: null,
        dueDate: isoDaysFromNow(2),
        schedule: 'weekly',
        status: 'pending',
        completedAt: null,
        createdAt: isoTimestampDaysAgo(14)
      },
      {
        id: 'c_laundry',
        name: 'Doing laundry',
        description: 'Sort whites and colors, run wash/dry cycles, fold, and put away.',
        category: 'Laundry',
        difficulty: 'medium',
        estimatedMinutes: 40,
        assignedMemberId: 'm_maya',
        dueDate: isoDaysFromNow(1),
        schedule: 'weekly',
        status: 'pending',
        completedAt: null,
        createdAt: isoTimestampDaysAgo(14)
      },
      {
        id: 'c_cooking',
        name: 'Cooking',
        description: 'Plan and prepare dinner for the household and pack leftovers.',
        category: 'Kitchen',
        difficulty: 'hard',
        estimatedMinutes: 50,
        assignedMemberId: 'm_sofia',
        dueDate: isoDaysFromNow(0),
        schedule: 'daily',
        status: 'completed',
        completedAt: isoTimestampDaysAgo(0, 18),
        createdAt: isoTimestampDaysAgo(14)
      },
      {
        id: 'c_rooms',
        name: 'Cleaning rooms',
        description: 'Tidy clutter, dust surfaces, change bedsheets, and vacuum rugs.',
        category: 'Bedroom',
        difficulty: 'medium',
        estimatedMinutes: 35,
        assignedMemberId: null,
        dueDate: isoDaysFromNow(3),
        schedule: 'weekly',
        status: 'pending',
        completedAt: null,
        createdAt: isoTimestampDaysAgo(14)
      }
    ];

    // Seed meaningful assignment & completion history so Statistics & Fairness feel alive right away
    const history = [
      { id: 'h_1', type: 'completed', choreId: 'c_sweeping', choreName: 'Sweeping', memberId: 'm_liam', memberName: 'Liam', difficulty: 'easy', points: 1, method: 'wheel', timestamp: isoTimestampDaysAgo(0, 9) },
      { id: 'h_2', type: 'completed', choreId: 'c_cooking', choreName: 'Cooking', memberId: 'm_sofia', memberName: 'Sofia', difficulty: 'hard', points: 3, method: 'manual', timestamp: isoTimestampDaysAgo(0, 18) },
      { id: 'h_3', type: 'assigned', choreId: 'c_dishes', choreName: 'Washing dishes', memberId: 'm_maya', memberName: 'Maya', difficulty: 'easy', points: 1, method: 'wheel', timestamp: isoTimestampDaysAgo(0, 8) },
      { id: 'h_4', type: 'assigned', choreId: 'c_mopping', choreName: 'Mopping', memberId: 'm_sofia', memberName: 'Sofia', difficulty: 'medium', points: 2, method: 'auto', timestamp: isoTimestampDaysAgo(1, 14) },
      { id: 'h_5', type: 'completed', choreId: 'c_dishes', choreName: 'Washing dishes', memberId: 'm_noah', memberName: 'Noah', difficulty: 'easy', points: 1, method: 'wheel', timestamp: isoTimestampDaysAgo(1, 20) },
      { id: 'h_6', type: 'completed', choreId: 'c_garbage', choreName: 'Taking out garbage', memberId: 'm_maya', memberName: 'Maya', difficulty: 'easy', points: 1, method: 'auto', timestamp: isoTimestampDaysAgo(2, 19) },
      { id: 'h_7', type: 'completed', choreId: 'c_laundry', choreName: 'Doing laundry', memberId: 'm_liam', memberName: 'Liam', difficulty: 'medium', points: 2, method: 'wheel', timestamp: isoTimestampDaysAgo(3, 15) },
      { id: 'h_8', type: 'completed', choreId: 'c_bathroom', choreName: 'Cleaning bathrooms', memberId: 'm_noah', memberName: 'Noah', difficulty: 'hard', points: 3, method: 'auto', timestamp: isoTimestampDaysAgo(4, 11) },
      { id: 'h_9', type: 'completed', choreId: 'c_rooms', choreName: 'Cleaning rooms', memberId: 'm_maya', memberName: 'Maya', difficulty: 'medium', points: 2, method: 'manual', timestamp: isoTimestampDaysAgo(5, 16) },
      { id: 'h_10', type: 'completed', choreId: 'c_mopping', choreName: 'Mopping', memberId: 'm_sofia', memberName: 'Sofia', difficulty: 'medium', points: 2, method: 'wheel', timestamp: isoTimestampDaysAgo(6, 13) },
      { id: 'h_11', type: 'completed', choreId: 'c_cooking', choreName: 'Cooking', memberId: 'm_liam', memberName: 'Liam', difficulty: 'hard', points: 3, method: 'auto', timestamp: isoTimestampDaysAgo(10, 19) },
      { id: 'h_12', type: 'completed', choreId: 'c_bathroom', choreName: 'Cleaning bathrooms', memberId: 'm_maya', memberName: 'Maya', difficulty: 'hard', points: 3, method: 'wheel', timestamp: isoTimestampDaysAgo(14, 12) },
      { id: 'h_13', type: 'completed', choreId: 'c_laundry', choreName: 'Doing laundry', memberId: 'm_noah', memberName: 'Noah', difficulty: 'medium', points: 2, method: 'auto', timestamp: isoTimestampDaysAgo(18, 17) },
      { id: 'h_14', type: 'completed', choreId: 'c_sweeping', choreName: 'Sweeping', memberId: 'm_sofia', memberName: 'Sofia', difficulty: 'easy', points: 1, method: 'wheel', timestamp: isoTimestampDaysAgo(21, 10) }
    ];

    return {
      version: 1,
      householdName: 'Household Chore Wheel',
      members,
      chores,
      history,
      undoStack: [],
      settings: {
        theme: 'light',
        soundEnabled: true,
        soundVolume: 0.6,
        wheelPalette: 'vibrant',
        useCustomWheelColors: false,
        fairnessMode: 'points', // 'points' | 'count' | 'random'
        notificationsEnabled: true,
        autoRecur: true,
        confettiEnabled: true
      }
    };
  }

  return {
    STORAGE_KEY,
    WHEEL_PALETTES,
    MEMBER_COLORS,
    AVATARS,
    CATEGORIES,
    DIFFICULTIES,
    SCHEDULES,
    isoDaysFromNow,
    createDefaultState
  };
})();
