// Define the interface for the electronAPI exposed in preload
export interface ElectronAPI {
    ping: () => Promise<string>;
    getAdminPassword: () => Promise<string>;
    updateAdminPassword: (newPassword: string) => Promise<boolean>;
    getInterns: () => Promise<any[]>;
    addIntern: (name: string, email: string) => Promise<boolean>;
    deleteIntern: (internId: string) => Promise<boolean>;
    verifyPin: (internId: string, pin: string) => Promise<boolean>;
    logAttendance: (internId: string, type: string) => Promise<{ success: boolean; error?: string }>;
    getPulseData: () => Promise<any[]>;
    getAnalytics: () => Promise<any[]>;
    getQuickStats: () => Promise<{ totalPresent: number, onTimeRate: number, lateToday: number }>;
    getDetailedAttendance: () => Promise<any[]>;
    addManualLog: (internId: string, type: string, timestamp: string, status: string) => Promise<boolean>;
    setStudentStatus: (internId: string, status: string) => Promise<boolean>;
    toggleMaintenanceMode: (enabled: boolean) => Promise<boolean>;
    getMaintenanceMode: () => Promise<boolean>;
    syncNow: () => Promise<{ success: boolean; error?: string }>;
    importDatabase: (url: string, key: string) => Promise<{ success: boolean; error?: string }>;
    exportToExcel: () => Promise<boolean>;
    resetStorage: () => Promise<boolean>;
}

declare global {
    interface Window {
        electronAPI: ElectronAPI;
    }
}

export const ipc = typeof window !== 'undefined' ? window.electronAPI : null;
