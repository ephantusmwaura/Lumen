"use client";

import { useState, useEffect } from "react";
import { Plus, Trash2, KeyRound, X, Loader2, UserPlus, Mail, Users, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import Modal from "../ui/Modal";

export default function InternManagement() {
  const [students, setStudents] = useState<any[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [registeredStudent, setRegisteredStudent] = useState<{name: string, email: string} | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchStudents = async () => {
    try {
      if (window.electronAPI) {
        const data = await window.electronAPI.getInterns();
        setStudents(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const handleAddStudent = async (e: React.FormEvent | React.MouseEvent) => {
    e.preventDefault();
    if (!name || !email) {
      alert("Please provide both name and email.");
      return;
    }
    setLoading(true);

    try {
      if (window.electronAPI) {
        const success = await window.electronAPI.addIntern(name, email);
        if (success) {
          await fetchStudents();
          setRegisteredStudent({ name, email });
          setShowAddForm(false);
          setName("");
          setEmail("");
        } else {
          alert("Failed to add intern. Check backend logs.");
        }
      } else {
        alert("Electron API is not available.");
      }
    } catch (e: any) {
      console.error(e);
      alert("An error occurred: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'LEAVE' : 'ACTIVE';
    try {
      if (window.electronAPI) {
        await window.electronAPI.setStudentStatus(id, newStatus);
        await fetchStudents();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!studentToDelete) return;
    setIsDeleting(true);
    try {
      if (window.electronAPI) {
        const success = await window.electronAPI.deleteIntern(studentToDelete.id);
        if (success) {
          await fetchStudents();
        } else {
          alert("Failed to delete student.");
        }
      }
    } catch (e: any) {
      console.error(e);
      alert("An error occurred: " + e.message);
    } finally {
      setIsDeleting(false);
      setStudentToDelete(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-4xl font-bold tracking-tight">Workforce Registry</h2>
          <p className="text-muted-foreground font-medium mt-2">Manage student access and leave status</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="apple-button apple-button-primary flex items-center gap-2"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add New Student</span>
        </button>
      </div>

      <div className="bento-card !p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground border-b border-border/50">
                <th className="px-8 py-5">Identity</th>
                <th className="px-8 py-5">Department</th>
                <th className="px-8 py-5">Current Status</th>
                <th className="px-8 py-5">Joined Date</th>
                <th className="px-8 py-5 text-right">Operations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-24 text-center">
                    <Users className="w-10 h-10 mx-auto text-muted-foreground opacity-20 mb-4" />
                    <p className="text-sm font-medium text-muted-foreground">No students registered yet.</p>
                  </td>
                </tr>
              ) : (
                students.map(student => (
                  <tr key={student.id} className="hover:bg-secondary/20 transition-colors group">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-zinc-100 to-zinc-200 dark:from-zinc-800 dark:to-zinc-900 flex items-center justify-center text-sm font-bold border border-border/50">
                          {student.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-semibold text-sm tracking-tight">{student.name}</p>
                          <p className="text-[10px] text-muted-foreground font-medium">{student.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest bg-secondary/50 px-3 py-1 rounded-lg">
                        {student.department || 'Unassigned'}
                      </span>
                    </td>
                    <td className="px-8 py-5">
                      <button
                        onClick={() => handleStatusChange(student.id, student.status || 'ACTIVE')}
                        className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-widest border transition-all active:scale-95 ${(student.status || 'ACTIVE') === 'ACTIVE'
                            ? 'bg-green-500/10 text-green-500 border-green-500/20'
                            : 'bg-zinc-500/10 text-zinc-500 border-zinc-500/20'
                          }`}
                      >
                        {student.status || 'ACTIVE'}
                      </button>
                    </td>
                    <td className="px-8 py-5">
                      <p className="text-sm font-medium text-muted-foreground">
                        {new Date(student.created_at).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <div className="flex justify-end gap-2">
                        <button className="p-2.5 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-all">
                          <KeyRound className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => setStudentToDelete(student)}
                          className="p-2.5 rounded-xl hover:bg-destructive/10 text-destructive transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={showAddForm}
        onClose={() => setShowAddForm(false)}
        title="Add Student"
        description="Register a new student to the system"
        icon={<UserPlus className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />}
        preventOutsideClick={loading}
      >
        <form onSubmit={handleAddStudent} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground px-2">Full Name</label>
            <input
              type="text"
              placeholder="Student Name"
              value={name}
              onChange={e => setName(e.target.value)}
              className="premium-input w-full"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground px-2">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input
                type="email"
                placeholder="email@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="premium-input w-full !pl-14"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            onClick={handleAddStudent}
            disabled={loading}
            className="apple-button w-full bg-primary text-primary-foreground py-5 mt-4 shadow-xl shadow-primary/20 flex items-center justify-center gap-3 hover:opacity-90 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
              <>
                <Plus className="w-5 h-5" />
                <span className="text-lg">Register Student</span>
              </>
            )}
          </button>
        </form>
      </Modal>

      <Modal
        isOpen={!!studentToDelete}
        onClose={() => setStudentToDelete(null)}
        title="Delete Student"
        description={`Are you sure you want to permanently remove ${studentToDelete?.name}? This will also wipe all their attendance logs. This action cannot be reversed.`}
        icon={<Trash2 className="w-8 h-8 sm:w-10 sm:h-10 text-red-500" />}
        iconClassName="bg-red-500/10 border-red-500/20 text-red-500"
        maxWidth="md"
        preventOutsideClick={isDeleting}
        footer={
          <div className="flex gap-4 w-full mt-4">
            <button
              onClick={() => setStudentToDelete(null)}
              disabled={isDeleting}
              className="flex-1 apple-button apple-button-secondary !py-4 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="flex-1 apple-button !py-4 flex items-center justify-center gap-2 bg-red-500 text-white hover:bg-red-600 disabled:opacity-50"
            >
              {isDeleting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Delete Student"}
            </button>
          </div>
        }
      />

      <Modal
        isOpen={!!registeredStudent}
        onClose={() => setRegisteredStudent(null)}
        title="Student Registered"
        description={`Successfully added ${registeredStudent?.name} to the system. A system-generated PIN has been dispatched to ${registeredStudent?.email}.`}
        icon={<CheckCircle2 className="w-8 h-8 sm:w-10 sm:h-10 text-green-500" />}
        iconClassName="bg-green-500/10 border-green-500/20 text-green-500"
        maxWidth="md"
        footer={
          <div className="flex gap-4 w-full mt-4">
            <button
              onClick={() => setRegisteredStudent(null)}
              className="w-full apple-button !py-4 bg-primary text-primary-foreground hover:opacity-90 flex items-center justify-center gap-2"
            >
              Close
            </button>
          </div>
        }
      />
    </div>
  );
}
