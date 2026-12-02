import type { FilteredCoach, Train } from '@/types/fleet';
import type { FleetStatusFilter, FleetViewMode, FleetSortMode, WheelIssue } from '@/features/fleet/types';
import { compareCoachFormation, compareStatus } from '@/features/fleet/lib/fleet-status';

export const getCriticalWheelIssues = (fleet: Train[]): WheelIssue[] =>
    fleet.flatMap(train => train.coaches.flatMap(coach =>
        coach.wheels
            .filter(wheel => wheel.status !== 'healthy')
            .map(wheel => ({ train: train.id, coach: coach.id, wheel }))
    )).sort((left, right) => Number(right.wheel.meanVal) - Number(left.wheel.meanVal));

export const getFilteredFleetItems = (
    fleet: Train[],
    filters: {
        viewMode: FleetViewMode;
        searchTerm: string;
        statusFilter: FleetStatusFilter;
        coachTypeFilter: 'all' | 'D' | 'P' | 'M' | 'F';
        sortBy: FleetSortMode;
    }
): Array<Train | FilteredCoach> => {
    const search = filters.searchTerm.toLowerCase();

    if (filters.viewMode === 'trainset') {
        return fleet
            .filter(train => train.id.toLowerCase().includes(search))
            .filter(train => filters.statusFilter === 'all' || train.status === filters.statusFilter)
            .sort((left, right) => compareStatus(left.status, right.status) || left.id.localeCompare(right.id));
    }

    const coaches = fleet.flatMap(train => train.coaches
        .filter(coach => coach.id.toLowerCase().includes(search) || train.id.toLowerCase().includes(search))
        .filter(coach => filters.statusFilter === 'all' || coach.status === filters.statusFilter)
        .filter(coach => filters.coachTypeFilter === 'all' || coach.id.startsWith(filters.coachTypeFilter))
        .map(coach => ({ ...coach, trainId: train.id, trainStatus: train.status }))
    );

    if (filters.sortBy === 'status') {
        return coaches.sort((left, right) => compareStatus(left.status, right.status) || right.maxWear - left.maxWear);
    }
    if (filters.sortBy === 'trainset') {
        return coaches.sort(compareCoachFormation);
    }
    return coaches.sort((left, right) => right.maxWear - left.maxWear);
};
