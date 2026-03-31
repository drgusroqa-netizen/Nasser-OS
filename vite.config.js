import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, addDoc, onSnapshot, query, doc, setDoc } from 'firebase/firestore';
import { Folder, Globe, ShoppingBag, Settings, PenTool, Battery, Wifi, Terminal, Save, X, Plus, Play } from 'lucide-react';

// --- إعدادات Firebase ---
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'nasser-os-final-v1';

export default function App() {
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState("ناصر");
  const [windows, setWindows] = useState([]);
  const [cloudApps, setCloudApps] = useState([]);
  const [battery, setBattery] = useState({ level: 100, charging: false });
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isStartOpen, setIsStartOpen] = useState(false);
  
  // حالة المطور
  const [devCode, setDevCode] = useState("<!-- اكتب كود HTML هنا -->\n<div style='background:navy; color:white; padding:20px; text-align:center;'>\n <h1>أهلاً بكم في تطبيقي!</h1>\n</div>");
  const [devName, setDevName] = useState("");

  // حالة الرسام
  const [paintColor, setPaintColor] = useState("#3b82f6");
  const canvasRef = useRef(null);
  const isDrawing = useRef(false);

  // 1. نظام المصادقة (Rule 3)
  useEffect(() => {
    const startAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) { console.error("Auth Fail", err); }
    };
    startAuth();
    return onAuthStateChanged(auth, setUser);
  }, []);

  // 2. مزامنة المتجر (Rule 1 & 2)
  useEffect(() => {
    if (!user) return;
    const q = collection(db, 'artifacts', appId, 'public', 'data', 'cloud_apps');
    const unsub = onSnapshot(q, 
      (snap) => setCloudApps(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      (err) => console.error("Firestore Error", err)
    );
    return () => unsub();
  }, [user]);

  // 3. حالة العتاد (البطارية والواي فاي)
  useEffect(() => {
    const updateBat = async () => {
      if (navigator.getBattery) {
        const b = await navigator.getBattery();
        setBattery({ level: Math.round(b.level * 100), charging: b.charging });
        b.onlevelchange = () => setBattery(prev => ({ ...prev, level: Math.round(b.level * 100) }));
        b.onchargingchange = () => setBattery(prev => ({ ...prev, charging: b.charging }));
      }
    };
    updateBat();
    window.ononline = () => setIsOnline(true);
    window.onoffline = () => setIsOnline(false);
  }, []);

  // إدارة النوافذ
  const openWindow = (type, data = null) => {
    const id = data?.id || type;
    if (windows.find(w => w.id === id)) return;
    setWindows([...windows, { id, type, title: data?.name || getTitle(type), data }]);
    setIsStartOpen(false);
  };

  const closeWindow = (id) => setWindows(windows.filter(w => w.id !== id));

  const getTitle = (type) => {
    const titles = { paint: 'الرسام برو', store: 'متجر ناصر', dev: 'مختبر المطورين', settings: 'الإعدادات', files: 'الملفات' };
    return titles[type] || 'نافذة';
  };

  // نظام النشر للمتجر
  const handlePublish = async () => {
    if (!devName || !devCode) return alert("يرجى إكمال البيانات");
    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'cloud_apps'), {
        name: devName,
        code: devCode,
        developer: username,
        timestamp: Date.now()
      });
      alert("تم النشر في السحابة بنجاح!");
      setDevName("");
      closeWindow('dev');
    } catch (e) { alert("خطأ في النشر"); }
  };

  // منطق الرسام برو (إصلاح تغيير الألوان)
  useEffect(() => {
    const paintWin = windows.find(w => w.type === 'paint');
    if (paintWin && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (canvas.width === 0) { // تهيئة لمرة واحدة
        canvas.width = 600;
        canvas.height = 400;
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, 600, 400);
      }

      const getPos = (e) => {
        const rect = canvas.getBoundingClientRect();
        return { x: (e.clientX || e.touches?.[0].clientX) - rect.left, y: (e.clientY || e.touches?.[0].clientY) - rect.top };
      };

      const start = (e) => { isDrawing.current = true; draw(e); };
      const stop = () => { isDrawing.current = false; ctx.beginPath(); };
      const draw = (e) => {
        if (!isDrawing.current) return;
        const pos = getPos(e);
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.strokeStyle = paintColor; // يستخدم اللون المحدث من الـ state
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
      };

      canvas.onmousedown = start; canvas.onmouseup = stop; canvas.onmousemove = draw;
      canvas.ontouchstart = start; canvas.ontouchend = stop; canvas.ontouchmove = draw;
    }
  }, [windows, paintColor]);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col font-sans select-none"
         style={{ background: 'url(https://images.unsplash.com/photo-1477346611705-65d1883cee1e?q=80&w=2070) center/cover' }}>
      
      {/* Top Bar */}
      <div className="h-8 bg-black/40 backdrop-blur-md flex items-center justify-between px-4 text-[11px] text-white border-b border-white/10 z-50">
        <div className="flex items-center gap-4">
          <button onClick={() => setIsStartOpen(!isStartOpen)} className="font-bold flex items-center gap-1 hover:text-blue-300">
            <span className="text-blue-500 text-lg">●</span> ناصر OS
          </button>
          <span className="opacity-60">{username}</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <Wifi size={12} className={isOnline ? "text-green-400" : "text-red-500"} />
          </div>
          <div className="flex items-center gap-1">
            <Battery size={12} className={battery.charging ? "text-yellow-400" : "text-green-400"} />
            <span>{battery.level}%</span>
          </div>
          <span>{new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      </div>

      {/* Desktop Area */}
      <div className="flex-1 relative p-6">
        <div className="grid grid-cols-1 gap-6 w-20">
          <DesktopIcon icon={<Folder className="text-yellow-400"/>} label="الملفات" onClick={() => openWindow('files')} />
          <DesktopIcon icon={<ShoppingBag className="text-pink-400"/>} label="المتجر" onClick={() => openWindow('store')} />
          <DesktopIcon icon={<Terminal className="text-green-400"/>} label="المختبر" onClick={() => openWindow('dev')} />
          <DesktopIcon icon={<PenTool className="text-blue-400"/>} label="الرسام" onClick={() => openWindow('paint')} />
          
          {/* أيقونات التطبيقات المنشورة */}
          {cloudApps.slice(0, 3).map(app => (
            <DesktopIcon key={app.id} icon={<Play className="text-purple-400"/>} label={app.name} onClick={() => openWindow('cloud_app', app)} />
          ))}
        </div>

        {/* Windows Rendering */}
        {windows.map((win, idx) => (
          <div key={win.id} className="absolute bg-[#1c1c1c] border border-white/20 rounded-xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200"
               style={{ width: 600, height: 450, top: 40 + (idx * 25), left: 200 + (idx * 25), zIndex: 10 + idx }}>
            <div className="h-10 bg-white/5 flex items-center justify-between px-4 cursor-move border-b border-white/5">
              <button onClick={() => closeWindow(win.id)} className="group flex items-center justify-center w-3 h-3 rounded-full bg-red-500 hover:bg-red-400 transition">
                <X size={8} className="hidden group-hover:block"/>
              </button>
              <span className="text-[11px] font-bold opacity-80">{win.title}</span>
              <div className="w-4" />
            </div>
            
            <div className="flex-1 overflow-hidden bg-black/20">
              {win.type === 'paint' && (
                <div className="h-full flex flex-col">
                  <div className="p-2 bg-zinc-800 flex items-center gap-4 border-b border-white/10">
                    <input type="color" value={paintColor} onChange={(e) => setPaintColor(e.target.value)} className="w-8 h-8 rounded cursor-pointer bg-transparent border-none" />
                    <button onClick={() => { const ctx = canvasRef.current.getContext('2d'); ctx.fillStyle="white"; ctx.fillRect(0,0,600,400); }} className="text-[10px] bg-red-500/20 text-red-400 px-3 py-1 rounded hover:bg-red-500 hover:text-white transition">مسح اللوحة</button>
                    <span className="text-[10px] opacity-50">اختر اللون وابدأ الرسم</span>
                  </div>
                  <div className="flex-1 bg-white overflow-hidden flex items-center justify-center">
                    <canvas ref={canvasRef} className="max-w-full max-h-full" />
                  </div>
                </div>
              )}

              {win.type === 'store' && (
                <div className="p-6 h-full overflow-y-auto">
                  <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><ShoppingBag size={20}/> تطبيقات السحابة</h2>
                  <div className="grid grid-cols-2 gap-3">
                    {cloudApps.map(app => (
                      <div key={app.id} className="p-3 bg-white/5 rounded-xl border border-white/10 hover:border-blue-500 transition group">
                        <div className="font-bold text-blue-400 text-sm mb-1">{app.name}</div>
                        <div className="text-[10px] opacity-40 mb-3">بواسطة: {app.developer}</div>
                        <button onClick={() => openWindow('cloud_app', app)} className="w-full bg-blue-600 text-[10px] py-2 rounded-lg hover:bg-blue-500">تشغيل</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {win.type === 'dev' && (
                <div className="h-full flex flex-col">
                  <div className="p-2 flex gap-2 border-b border-white/10 bg-zinc-900">
                    <input value={devName} onChange={e => setDevName(e.target.value)} placeholder="اسم التطبيق..." className="bg-white/5 px-3 py-1 rounded text-xs flex-1 outline-none border border-white/10" />
                    <button onClick={handlePublish} className="bg-green-600 hover:bg-green-500 px-4 py-1 rounded text-xs flex items-center gap-1 transition"><Save size={12}/> نشر للجميع</button>
                  </div>
                  <textarea value={devCode} onChange={e => setDevCode(e.target.value)} className="flex-1 bg-black/40 p-4 font-mono text-xs text-green-400 outline-none resize-none" spellCheck={false} />
                </div>
              )}

              {win.type === 'cloud_app' && (
                <iframe srcDoc={win.data.code} className="w-full h-full bg-white border-none" title="Cloud" />
              )}

              {win.type === 'settings' && (
                <div className="p-8 space-y-6">
                  <div>
                    <label className="text-[10px] opacity-50 block mb-2 uppercase">اسم المستخدم</label>
                    <input value={username} onChange={e => setUsername(e.target.value)} className="bg-white/5 w-full p-3 rounded-xl border border-white/10 outline-none focus:border-blue-500" />
                  </div>
                  <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl text-[10px] text-blue-300">
                    نظام ناصر OS يستخدم الحوسبة السحابية لمشاركة تطبيقاتك مع العالم.
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Start Menu */}
      {isStartOpen && (
        <div className="absolute bottom-12 left-4 w-72 bg-[#1a1a1a]/95 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl z-[100] p-4 overflow-hidden animate-in slide-in-from-bottom-2">
           <div className="flex items-center gap-3 mb-4 pb-4 border-b border-white/10">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center font-bold">N</div>
              <div>
                <div className="text-sm font-bold">{username}</div>
                <div className="text-[10px] opacity-40">الحالة: {user ? 'متصل سحابياً' : 'جاري الاتصال...'}</div>
              </div>
           </div>
           <div className="space-y-1">
             <MenuBtn icon={<PenTool size={14}/>} label="الرسام برو" onClick={() => openWindow('paint')} />
             <MenuBtn icon={<Terminal size={14}/>} label="مختبر المطورين" onClick={() => openWindow('dev')} />
             <MenuBtn icon={<ShoppingBag size={14}/>} label="المتجر العالمي" onClick={() => openWindow('store')} />
             <hr className="my-2 border-white/5" />
             <MenuBtn icon={<Settings size={14}/>} label="إعدادات النظام" onClick={() => openWindow('settings')} />
           </div>
        </div>
      )}

      {/* Dock */}
      <div className="h-14 bg-black/20 backdrop-blur-xl border-t border-white/10 flex items-center justify-center gap-4 z-50">
        <button onClick={() => setIsStartOpen(!isStartOpen)} className="w-10 h-10 rounded-xl hover:bg-white/10 flex items-center justify-center transition active:scale-90">
          <div className="w-6 h-6 bg-blue-500 rounded-lg shadow-[0_0_15px_rgba(59,130,246,0.5)]" />
        </button>
        <div className="w-[1px] h-6 bg-white/10" />
        <DockBtn icon={<ShoppingBag size={22} className="text-pink-400"/>} active={windows.some(w => w.type==='store')} onClick={() => openWindow('store')} />
        <DockBtn icon={<Terminal size={22} className="text-green-400"/>} active={windows.some(w => w.type==='dev')} onClick={() => openWindow('dev')} />
        <DockBtn icon={<PenTool size={22} className="text-blue-400"/>} active={windows.some(w => w.type==='paint')} onClick={() => openWindow('paint')} />
      </div>
    </div>
  );
}

function DesktopIcon({ icon, label, onClick }) {
  return (
    <div className="flex flex-col items-center gap-1 cursor-pointer group hover:bg-white/5 p-2 rounded-xl transition" onClick={onClick}>
      <div className="text-3xl group-hover:scale-110 transition drop-shadow-xl">{icon}</div>
      <span className="text-[10px] text-center font-medium shadow-black drop-shadow-md">{label}</span>
    </div>
  );
}

function MenuBtn({ icon, label, onClick }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 p-2.5 hover:bg-white/10 rounded-xl text-[11px] transition text-white/80 hover:text-white">
      {icon} <span>{label}</span>
    </button>
  );
}

function DockBtn({ icon, active, onClick }) {
  return (
    <div className={`relative w-10 h-10 flex items-center justify-center rounded-xl transition cursor-pointer hover:bg-white/10 ${active ? 'bg-white/5' : ''}`} onClick={onClick}>
      {icon}
      {active && <div className="absolute bottom-1 w-1 h-1 bg-white rounded-full shadow-white" />}
    </div>
  );
}
