import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  ping: () => ipcRenderer.invoke('ping'),
  getAdminPassword: () => ipcRenderer.invoke('getAdminPassword'),
  updateAdminPassword: (newPassword: string) => ipcRenderer.invoke('updateAdminPassword', newPassword),
  getInterns: () => ipcRenderer.invoke('getInterns'),
  deleteIntern: (internId: string) => ipcRenderer.invoke('deleteIntern', internId),
  addIntern: (name: string, email: string) => ipcRenderer.invoke('addIntern', name, email),
  // Some builds/clients may call `addintern` (lowercase I). Keep a compatibility alias.
  addintern: (name: string, email: string) => {
    console.log(`[preload] addintern invoked for: ${name} <${email}>`);
    return ipcRenderer.invoke('addintern', name, email);
  },
  verifyPin: (internId: string, pin: string) => ipcRenderer.invoke('verifyPin', internId, pin),
  logAttendance: (internId: string, type: string) => ipcRenderer.invoke('logAttendance', internId, type),
  getPulseData: () => ipcRenderer.invoke('getPulseData'),
  getAnalytics: () => ipcRenderer.invoke('getAnalytics'),
  getQuickStats: () => ipcRenderer.invoke('getQuickStats'),
  getDetailedAttendance: () => ipcRenderer.invoke('getDetailedAttendance'),
  addManualLog: (internId: string, type: string, timestamp: string, status: string) => ipcRenderer.invoke('addManualLog', internId, type, timestamp, status),
  setStudentStatus: (internId: string, status: string) => ipcRenderer.invoke('setStudentStatus', internId, status),
  toggleMaintenanceMode: (enabled: boolean) => ipcRenderer.invoke('toggleMaintenanceMode', enabled),
  getMaintenanceMode: () => ipcRenderer.invoke('getMaintenanceMode'),
  syncNow: () => ipcRenderer.invoke('syncNow'),
  importDatabase: (url: string, key: string) => ipcRenderer.invoke('importDatabase', url, key),
  exportToExcel: () => ipcRenderer.invoke('exportToExcel'),
  resetStorage: () => ipcRenderer.invoke('resetStorage'),
});
