import type { Coach, Train } from '@/types/fleet';

export const LIMIT_WARNING = 34.0;
export const LIMIT_CRITICAL = 35.0;

const STATUS_PRIORITY = {
    critical: 3,
    warning: 2,
    healthy: 1
} as const;

export const getStatusLabel = (status: Coach['status'] | Train['status']) => {
    if (status === 'critical') return 'Critical';
    if (status === 'warning') return 'Watch';
    return 'Normal';
};

export const compareStatus = (left: Coach['status'] | Train['status'], right: Coach['status'] | Train['status']) =>
    STATUS_PRIORITY[right] - STATUS_PRIORITY[left];

export const getCoachFormationSortKey = (id: string) => {
    const match = id.match(/([DPMF])(\d+)/);
    if (!match) return 0;

    const [, type, number] = match;
    const coachNumber = parseInt(number, 10);
    const numberGroup = coachNumber % 3;
    const typeOrder = numberGroup === 1
        ? { D: 0, P: 1, M: 2 }
        : numberGroup === 2
            ? { M: 0, P: 1, F: 2 }
            : { M: 0, P: 1, D: 2 };

    return coachNumber * 100 + (typeOrder[type as keyof typeof typeOrder] ?? 0);
};

export const compareCoachFormation = (left: Coach, right: Coach) =>
    getCoachFormationSortKey(left.id) - getCoachFormationSortKey(right.id);
