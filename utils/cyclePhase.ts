import { Cycle } from '../types';

export type CyclePhase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal' | 'unknown';

export interface PhaseInfo {
  phase: CyclePhase;
  day: number;
  phaseName: string;
  phaseEmoji: string;
  phaseColor: string;
  description: string;
  dietaryAdvice: string[];
  avoidAdvice: string[];
}

/**
 * Calculate which phase of the cycle the user is in
 */
export function getCyclePhase(cycle: Cycle | null): PhaseInfo {
  if (!cycle) {
    return {
      phase: 'unknown',
      day: 0,
      phaseName: 'No Cycle Data',
      phaseEmoji: '📅',
      phaseColor: '#808080',
      description: 'Start tracking your cycle to get personalized advice',
      dietaryAdvice: [],
      avoidAdvice: [],
    };
  }

  const startDate = new Date(cycle.start_date);
  const today = new Date();
  const dayOfCycle = Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  // Determine phase based on typical 28-day cycle
  // Days 1-5: Menstrual
  // Days 6-13: Follicular
  // Day 14: Ovulation
  // Days 15-28: Luteal

  if (dayOfCycle >= 1 && dayOfCycle <= 5) {
    return {
      phase: 'menstrual',
      day: dayOfCycle,
      phaseName: 'Menstrual Phase',
      phaseEmoji: '🩸',
      phaseColor: '#FF6B6B',
      description: 'Your body is shedding the uterine lining. Prioritize rest and warmth.',
      dietaryAdvice: [
        'Warm, comforting meals like soups',
        'Iron-rich foods (spinach, lentils, red meat)',
        'Magnesium for cramping (dark chocolate!)',
        'Stay hydrated with herbal teas',
      ],
      avoidAdvice: [
        'Caffeine might increase cramping sensitivity',
        'Alcohol can sometimes worsen inflammation',
        'Listen to your body regarding sugar',
      ],
    };
  } else if (dayOfCycle >= 6 && dayOfCycle <= 13) {
    return {
      phase: 'follicular',
      day: dayOfCycle,
      phaseName: 'Follicular Phase',
      phaseEmoji: '🌱',
      phaseColor: '#4ECDC4',
      description: 'Estrogen is rising, giving you a boost in energy and mood.',
      dietaryAdvice: [
        'Fresh, vibrant produce',
        'Fermented foods for gut variety',
        'Lean proteins to support energy',
        'A great time to try new recipes',
      ],
      avoidAdvice: [
        'Your digestion is usually strongest now',
        'No specific sensitivities to watch for',
      ],
    };
  } else if (dayOfCycle === 14) {
    return {
      phase: 'ovulation',
      day: dayOfCycle,
      phaseName: 'Ovulation',
      phaseEmoji: '✨',
      phaseColor: '#FFD93D',
      description: 'Peak energy! You might feel more social and active.',
      dietaryAdvice: [
        'Fiber-rich foods to help process hormones',
        'Antioxidant-rich berries and veggies',
        'Hydrating foods like cucumber or melon',
        'Balanced, colorful plates',
      ],
      avoidAdvice: [
        'You likely feel your best right now',
        'Enjoy this high-energy window!',
      ],
    };
  } else if (dayOfCycle >= 15 && dayOfCycle <= 28) {
    return {
      phase: 'luteal',
      day: dayOfCycle,
      phaseName: 'Luteal Phase',
      phaseEmoji: '🌙',
      phaseColor: '#FFA726',
      description: 'Progesterone rises, which can sometimes slow things down. Be gentle with your gut.',
      dietaryAdvice: [
        'Magnesium-rich foods for mood & relaxation',
        'Complex carbs (sweet potato, oats) for stability',
        'Frequent, smaller meals can help digestion',
        'Peppermint tea if you feel bloated',
      ],
      avoidAdvice: [
        'Salt can sometimes increase water retention',
        'Large meals might feel heavier than usual',
        'Some find wheat or onions trigger bloating now',
      ],
    };
  }

  // If cycle day is beyond 28, still in luteal until new cycle starts
  return {
    phase: 'luteal',
    day: dayOfCycle,
    phaseName: 'Late Luteal Phase',
    phaseEmoji: '🌙',
    phaseColor: '#FFA726',
    description: 'Preparing for a new cycle. Your body craves comfort.',
    dietaryAdvice: [
      'Warm, cooked vegetables are easier to digest',
      'Ginger or chamomile tea',
      'Protein at every meal for blood sugar balance',
      'Comfort foods that nourish you',
    ],
    avoidAdvice: [
      'Caffeine might feel too stimulating right now',
      'Alcohol can disrupt sleep quality',
      'Listen to your hunger cues gently',
    ],
  };
}

/**
 * Get a friendly summary for the home screen
 */
export function getPhaseSummary(phaseInfo: PhaseInfo): string {
  switch (phaseInfo.phase) {
    case 'menstrual':
      return 'Your gut might be extra sensitive. Be gentle with yourself! 💙';
    case 'follicular':
      return 'Great time to enjoy a variety of foods. Your digestion is strong! 🌟';
    case 'ovulation':
      return 'Peak energy and tolerance. Enjoy this time! ✨';
    case 'luteal':
      return 'Bloating is common now. Focus on gentle, fiber-rich foods. 🌾';
    default:
      return 'Track your cycle for personalized dietary guidance';
  }
}
