"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
electron_1.contextBridge.exposeInMainWorld('electronAPI', {
    ping: () => electron_1.ipcRenderer.invoke('ping'),
    getAdminPassword: () => electron_1.ipcRenderer.invoke('getAdminPassword'),
    updateAdminPassword: (newPassword) => electron_1.ipcRenderer.invoke('updateAdminPassword', newPassword),
    getInterns: () => electron_1.ipcRenderer.invoke('getInterns'),
    deleteIntern: (internId) => electron_1.ipcRenderer.invoke('deleteIntern', internId),
    addIntern: (name, email) => electron_1.ipcRenderer.invoke('addIntern', name, email),
    // Some builds/clients may call `addintern` (lowercase I). Keep a compatibility alias.
    addintern: (name, email) => {
        console.log(`[preload] addintern invoked for: ${name} <${email}>`);
        return electron_1.ipcRenderer.invoke('addintern', name, email);
    },
    verifyPin: (internId, pin) => electron_1.ipcRenderer.invoke('verifyPin', internId, pin),
    logAttendance: (internId, type) => electron_1.ipcRenderer.invoke('logAttendance', internId, type),
    getPulseData: () => electron_1.ipcRenderer.invoke('getPulseData'),
    getAnalytics: () => electron_1.ipcRenderer.invoke('getAnalytics'),
    getQuickStats: () => electron_1.ipcRenderer.invoke('getQuickStats'),
    getDetailedAttendance: () => electron_1.ipcRenderer.invoke('getDetailedAttendance'),
    addManualLog: (internId, type, timestamp, status) => electron_1.ipcRenderer.invoke('addManualLog', internId, type, timestamp, status),
    setStudentStatus: (internId, status) => electron_1.ipcRenderer.invoke('setStudentStatus', internId, status),
    toggleMaintenanceMode: (enabled) => electron_1.ipcRenderer.invoke('toggleMaintenanceMode', enabled),
    getMaintenanceMode: () => electron_1.ipcRenderer.invoke('getMaintenanceMode'),
    syncNow: () => electron_1.ipcRenderer.invoke('syncNow'),
    importDatabase: (url, key) => electron_1.ipcRenderer.invoke('importDatabase', url, key),
    exportToExcel: () => electron_1.ipcRenderer.invoke('exportToExcel'),
    resetStorage: () => electron_1.ipcRenderer.invoke('resetStorage'),
});
