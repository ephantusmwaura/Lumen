export type ClockAction = 'CLOCK_IN' | 'CLOCK_OUT';

export interface AttendanceResult {
    status: 'EARLY' | 'ON_TIME' | 'LATE';
    message: string;
    action: ClockAction;
}

// Configurable constants, in a real scenario these would come from the database
const WORK_START_HOUR = 8;
const WORK_END_HOUR = 17; // 5 PM
const GRACE_PERIOD_MINUTES = 15;

export function evaluateAttendance(action: ClockAction, time: Date): AttendanceResult {
    const currentHour = time.getHours();
    const currentMinutes = time.getMinutes();
    
    if (action === 'CLOCK_IN') {
        // Example logic:
        if (currentHour < WORK_START_HOUR) {
            return { status: 'EARLY', message: 'Early Clock-In recorded.', action };
        } else if (currentHour === WORK_START_HOUR && currentMinutes <= GRACE_PERIOD_MINUTES) {
            return { status: 'ON_TIME', message: 'Clocked In on time.', action };
        } else {
            return { status: 'LATE', message: 'Late Clock-In recorded.', action };
        }
    } else {
        // CLOCK_OUT
        if (currentHour < WORK_END_HOUR) {
            return { status: 'EARLY', message: 'Early Clock-Out recorded.', action };
        } else {
            return { status: 'ON_TIME', message: 'Clock-Out successful.', action };
        }
    }
}
