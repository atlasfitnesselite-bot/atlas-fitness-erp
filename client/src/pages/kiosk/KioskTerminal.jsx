import React, { useState, useEffect, useRef } from 'react';
import api from '../../lib/api';
import { useKioskStore } from '../../store/useKioskStore';
import { useToast } from '@/hooks/use-toast';
import {
  Loader2,
  Delete,
  Camera,
  RotateCcw,
  LogIn,
  LogOut,
  CalendarOff,
  Search,
  UserCheck,
  ArrowLeft,
} from 'lucide-react';

export default function KioskTerminal() {
  const { kioskToken } = useKioskStore();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState('member'); // 'member' | 'staff'
  const [identifier, setIdentifier] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Staff Kiosk States
  const [employees, setEmployees] = useState([]);
  const [staffSearch, setStaffSearch] = useState('');
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [staffPin, setStaffPin] = useState('');
  const [kioskStatus, setKioskStatus] = useState(null);
  const [capturedPhoto, setCapturedPhoto] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [cameraActive, setCameraActive] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera is not supported on this browser.');
      return;
    }
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      setCameraError('Unable to access camera. Please allow camera permission for photo verification.');
    }
  };

  useEffect(() => {
    if (!kioskToken) return;
    const headers = { Authorization: `Bearer ${kioskToken}` };
    Promise.all([
      api.get('/api/attendance/kiosk-employees', { headers }).catch(() => ({ data: [] })),
      api.get('/api/attendance/kiosk-status', { headers }).catch(() => ({ data: null })),
    ]).then(([empRes, statusRes]) => {
      setEmployees(Array.isArray(empRes.data) ? empRes.data : []);
      if (statusRes.data) setKioskStatus(statusRes.data);
    });
  }, [kioskToken]);

  useEffect(() => {
    if (activeTab === 'staff' && selectedEmp && !capturedPhoto) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, selectedEmp, capturedPhoto]);

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    const targetW = 320;
    const targetH = Math.round((video.videoHeight / video.videoWidth) * targetW) || 240;
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, targetW, targetH);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
    setCapturedPhoto(dataUrl);
    stopCamera();
  };

  const resetStaffFlow = () => {
    setSelectedEmp(null);
    setStaffPin('');
    setCapturedPhoto('');
    setCameraError('');
    stopCamera();
  };

  const handleNumpadPress = (value) => {
    if (activeTab === 'member') {
      if (value === 'clear') setIdentifier('');
      else if (value === 'delete') setIdentifier((prev) => prev.slice(0, -1));
      else if (value === 'enter') handleMemberCheckIn();
      else if (identifier.length < 15) setIdentifier((prev) => prev + value);
    } else {
      if (value === 'clear') setStaffPin('');
      else if (value === 'delete') setStaffPin((prev) => prev.slice(0, -1));
      else if (staffPin.length < 6 && value !== 'enter') setStaffPin((prev) => prev + value);
    }
  };

  const handleMemberCheckIn = async () => {
    if (!identifier) {
      toast({
        title: 'Error',
        description: 'Please enter a valid Member ID or Mobile Number.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      const res = await api.post(
        '/api/kiosk/member-checkin',
        { identifier },
        { headers: { Authorization: `Bearer ${kioskToken}` } },
      );
      toast({
        title: 'Check-in Successful',
        description: res.data?.message || 'Member checked in successfully.',
      });
      setIdentifier('');
    } catch (error) {
      toast({
        title: 'Check-in Failed',
        description: error.response?.data?.message || 'An error occurred during check-in',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleStaffPunch = async (actionType) => {
    if (!selectedEmp) {
      toast({ title: 'Select Staff', description: 'Please choose your name first.', variant: 'destructive' });
      return;
    }
    if (staffPin.length < 4) {
      toast({ title: 'Enter PIN', description: 'Please enter your 4-digit staff PIN.', variant: 'destructive' });
      return;
    }
    if (!capturedPhoto) {
      toast({
        title: 'Photo Required',
        description: 'Please capture your live photo before clocking in or out.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      const endpoint =
        actionType === 'CLOCK_IN' ? '/api/attendance/check-in' : '/api/attendance/check-out';
      const res = await api.post(
        endpoint,
        {
          employeeId: selectedEmp.employeeId,
          pin: staffPin,
          photoUrl: capturedPhoto,
          method: 'PIN',
          device: 'Reception Tablet',
          location: 'Gym Reception',
        },
        { headers: { Authorization: `Bearer ${kioskToken}` } },
      );

      const timeStr = res.data?.time
        ? new Date(res.data.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '';
      toast({
        title: actionType === 'CLOCK_IN' ? 'Clock-In Recorded' : 'Clock-Out Recorded',
        description: `${selectedEmp.firstName} ${selectedEmp.lastName} • ${timeStr}`,
      });
      resetStaffFlow();
    } catch (error) {
      toast({
        title: 'Attendance Failed',
        description: error.response?.data?.message || 'Invalid PIN or attendance state.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const filteredStaff = employees.filter((e) => {
    const q = staffSearch.trim().toLowerCase();
    if (!q) return true;
    return `${e.firstName} ${e.lastName} ${e.employeeId}`.toLowerCase().includes(q);
  });

  const renderNumpad = (showEnter) => {
    const buttons = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', showEnter ? 'Enter' : 'Del'];
    return (
      <div className="grid grid-cols-3 gap-3 w-full max-w-sm mx-auto">
        {buttons.map((btn, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              if (btn === 'Clear') handleNumpadPress('clear');
              else if (btn === 'Enter') handleNumpadPress('enter');
              else if (btn === 'Del') handleNumpadPress('delete');
              else handleNumpadPress(btn);
            }}
            disabled={isLoading}
            className={`h-16 text-2xl font-semibold rounded-2xl flex items-center justify-center transition-colors active:scale-95 shadow-md ${
              btn === 'Enter'
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : btn === 'Clear'
                  ? 'bg-red-500/15 text-red-400 hover:bg-red-500/25'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-white'
            } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {btn === 'Enter' && isLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : btn}
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-start p-4 md:p-6 text-zinc-100 font-sans overflow-y-auto z-10">
      <div className="w-full max-w-4xl space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight bg-gradient-to-br from-white to-zinc-400 bg-clip-text text-transparent">
            Atlas Fitness Tablet Check-in
          </h1>
          <p className="text-zinc-400 text-sm md:text-base">
            Members check-in with ID/Mobile • Staff clock-in/out with unique PIN &amp; live photo
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex bg-zinc-900 p-1.5 rounded-2xl w-full max-w-xl mx-auto border border-zinc-800 shadow-lg">
          <button
            type="button"
            onClick={() => {
              setActiveTab('member');
              resetStaffFlow();
            }}
            className={`flex-1 py-3.5 text-lg font-semibold rounded-xl transition-all ${
              activeTab === 'member'
                ? 'bg-red-600 text-white shadow'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Member Check-in
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('staff');
              setIdentifier('');
            }}
            className={`flex-1 py-3.5 text-lg font-semibold rounded-xl transition-all ${
              activeTab === 'staff'
                ? 'bg-red-600 text-white shadow'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Staff Clock In / Out
          </button>
        </div>

        {activeTab === 'member' ? (
          <div className="space-y-6 max-w-md mx-auto">
            <div className="space-y-2">
              <label className="block text-zinc-400 text-sm font-medium uppercase tracking-wider text-center">
                Mobile Number or Member ID
              </label>
              <div className="relative">
                <input
                  type="text"
                  readOnly
                  value={identifier}
                  placeholder="Enter ID or Phone..."
                  className="w-full bg-zinc-900 border-2 border-zinc-700 rounded-2xl py-5 px-5 text-3xl text-center font-bold tracking-widest text-white focus:outline-none focus:border-red-500 placeholder:text-zinc-600 placeholder:text-xl placeholder:tracking-normal"
                />
                {identifier.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleNumpadPress('delete')}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-2"
                    disabled={isLoading}
                  >
                    <Delete className="w-7 h-7" />
                  </button>
                )}
              </div>
            </div>
            {renderNumpad(true)}
          </div>
        ) : (
          <div className="space-y-5">
            {kioskStatus?.isOffDay && (
              <div className="max-w-2xl mx-auto flex items-center gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-emerald-300 text-sm">
                <CalendarOff className="h-5 w-5 shrink-0" />
                <div>
                  <span className="font-semibold">
                    {kioskStatus.holidayName
                      ? `Holiday Today: ${kioskStatus.holidayName}`
                      : `Weekly Off Today (${kioskStatus.weekday})`}
                  </span>{' '}
                  — Staff PIN clock-in is not required today.
                </div>
              </div>
            )}

            {!selectedEmp ? (
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 space-y-4">
                <div className="relative max-w-md mx-auto">
                  <Search className="absolute left-3.5 top-3 h-4 w-4 text-zinc-400" />
                  <input
                    type="text"
                    value={staffSearch}
                    onChange={(e) => setStaffSearch(e.target.value)}
                    placeholder="Search staff name or ID (e.g. EMP-001)..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 text-white text-sm focus:outline-none focus:border-red-500"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[380px] overflow-y-auto pr-1">
                  {filteredStaff.map((emp) => (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => {
                        setSelectedEmp(emp);
                        setStaffPin('');
                        setCapturedPhoto('');
                      }}
                      className="flex flex-col items-center gap-2 p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-red-500/70 hover:bg-zinc-800/70 transition-all text-center"
                    >
                      <div className="h-12 w-12 rounded-full bg-zinc-800 flex items-center justify-center overflow-hidden border border-zinc-700">
                        {emp.profilePicture ? (
                          <img src={emp.profilePicture} alt={emp.firstName} className="h-full w-full object-cover" />
                        ) : (
                          <UserCheck className="h-5 w-5 text-zinc-400" />
                        )}
                      </div>
                      <div className="w-full">
                        <div className="font-semibold text-sm text-white truncate">
                          {emp.firstName} {emp.lastName}
                        </div>
                        <div className="text-xs text-zinc-400">{emp.employeeId}</div>
                        {emp.designation?.name && (
                          <div className="text-[11px] text-red-400 truncate mt-0.5">{emp.designation.name}</div>
                        )}
                      </div>
                    </button>
                  ))}
                  {filteredStaff.length === 0 && (
                    <div className="col-span-full py-10 text-center text-zinc-500 text-sm">
                      No matching staff members found.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 space-y-5">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <button
                    type="button"
                    onClick={resetStaffFlow}
                    className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white"
                  >
                    <ArrowLeft className="h-4 w-4" /> Change Staff
                  </button>
                  <div className="text-right">
                    <div className="font-semibold text-white">
                      {selectedEmp.firstName} {selectedEmp.lastName}
                    </div>
                    <div className="text-xs text-zinc-400">{selectedEmp.employeeId}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  {/* Left: Camera Photo Verification */}
                  <div className="space-y-3">
                    <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                      <Camera className="h-4 w-4 text-red-500" /> Step 1: Mandatory Live Photo
                    </div>
                    <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-zinc-950 border border-zinc-800 flex items-center justify-center relative">
                      {capturedPhoto ? (
                        <img src={capturedPhoto} alt="Captured Verification" className="w-full h-full object-cover" />
                      ) : cameraActive ? (
                        <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-center p-4 text-xs text-zinc-500">
                          {cameraError || 'Starting camera...'}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {!capturedPhoto ? (
                        <button
                          type="button"
                          onClick={handleCapturePhoto}
                          disabled={!cameraActive}
                          className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold text-sm inline-flex items-center justify-center gap-2"
                        >
                          <Camera className="h-4 w-4" /> Capture Photo
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCapturedPhoto('')}
                          className="flex-1 py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2"
                        >
                          <RotateCcw className="h-4 w-4" /> Retake Photo
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Right: PIN & Clock In / Clock Out */}
                  <div className="space-y-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      Step 2: Enter 4-Digit PIN &amp; Punch
                    </div>
                    <div className="bg-zinc-950 border border-zinc-700 rounded-xl py-3 px-4 text-center text-3xl font-bold tracking-[0.5em] text-white min-h-[56px]">
                      {'•'.repeat(staffPin.length) || (
                        <span className="text-zinc-600 text-lg tracking-normal font-normal">Enter PIN</span>
                      )}
                    </div>
                    {renderNumpad(false)}
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <button
                        type="button"
                        disabled={isLoading || staffPin.length < 4 || !capturedPhoto}
                        onClick={() => handleStaffPunch('CLOCK_IN')}
                        className="py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-base inline-flex items-center justify-center gap-2"
                      >
                        <LogIn className="h-5 w-5" /> Clock In
                      </button>
                      <button
                        type="button"
                        disabled={isLoading || staffPin.length < 4 || !capturedPhoto}
                        onClick={() => handleStaffPunch('CLOCK_OUT')}
                        className="py-3.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white font-bold text-base inline-flex items-center justify-center gap-2"
                      >
                        <LogOut className="h-5 w-5" /> Clock Out
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
