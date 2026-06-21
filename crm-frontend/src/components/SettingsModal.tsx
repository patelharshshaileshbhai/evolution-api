import React, { useState, useEffect } from 'react';
import { useConfig } from '../context/ConfigContext';
import { useSocket } from '../context/SocketContext';
import { instanceService } from '../services/api';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { useTheme } from '../context/ThemeContext';
import { Settings, RefreshCw, LogOut, Scan, Plus, Monitor, Moon, Sun, Laptop } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { baseUrl, apiKey, instanceName, setConfig } = useConfig();
  const { theme, setTheme } = useTheme();
  const [connectionUrl, setConnectionUrl] = useState(baseUrl || 'http://localhost:8080');
  const [connectionKey, setConnectionKey] = useState(apiKey);
  const [instances, setInstances] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [newInstanceName, setNewInstanceName] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const { socket } = useSocket();
  const [connectingInstance, setConnectingInstance] = useState<string | null>(null);

  const hasConnectionConfig = !!baseUrl && !!apiKey;

  useEffect(() => {
    setConnectionUrl(baseUrl || 'http://localhost:8080');
    setConnectionKey(apiKey);
  }, [apiKey, baseUrl]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (hasConnectionConfig && isOpen) {
      fetchInstances();
      interval = setInterval(() => fetchInstances(), 2500);
    }
    return () => clearInterval(interval);
  }, [hasConnectionConfig, isOpen]);

  // Socket listeners for real-time updates
  useEffect(() => {
    if (!socket) return;

    const handleConnectionUpdate = (data: any) => {
      // data structure: { instance: "name", data: { status: "open", ... } }
      if (data?.instance) {
        fetchInstances(); // Refresh list to update status UI

        if (data.instance === connectingInstance && data.data?.status === 'open') {
          setQrCode(null);
          setConnectingInstance(null);
          toast.success(`${data.instance} connected successfully!`);
        }
      }
    };

    const handleQrUpdate = (data: any) => {
      // data: { instance: "name", data: { qrcode: "base64..." } }
      if (data?.instance === connectingInstance && data?.data?.qrcode) {
        setQrCode(data.data.qrcode);
      }
    };

    socket.on('connection.update', handleConnectionUpdate);
    socket.on('qrcode.updated', handleQrUpdate);

    return () => {
      socket.off('connection.update', handleConnectionUpdate);
      socket.off('qrcode.updated', handleQrUpdate);
    };
  }, [socket, connectingInstance]);

  const fetchInstances = async () => {
    try {
      setIsLoading(true);
      const data = await instanceService.fetchInstances();
      if (Array.isArray(data)) {
        setInstances(data);
      }
    } catch (error) {
      console.error('Failed to fetch instances', error);
      // Don't toast here as it might spam if config is wrong
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveConnection = () => {
    const trimmedUrl = connectionUrl.trim().replace(/\/$/, '');
    const trimmedKey = connectionKey.trim();

    if (!trimmedUrl || !trimmedKey) {
      toast.error('API URL and API key are required.');
      return;
    }

    setConfig(trimmedUrl, trimmedKey, instanceName);
    toast.success('Connection settings saved.');
  };

  const handleCreateInstance = async () => {
    if (!newInstanceName) return;
    try {
      setIsLoading(true);
      const res = await instanceService.createInstance(newInstanceName);
      toast.success('Instance created');
      setShowCreate(false);
      setNewInstanceName('');

      // If we have a QR code immediately (Evolution V2 might return it)
      if (res?.qrcode?.base64) {
        setQrCode(res.qrcode.base64);
        setConnectingInstance(newInstanceName);
      }

      fetchInstances();
    } catch (error) {
      toast.error('Failed to create instance');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConnect = async (name: string) => {
    try {
      setIsLoading(true);
      setConnectingInstance(name);
      const res = await instanceService.connectInstance(name);
      if (res?.base64) {
        setQrCode(res.base64);
      } else if (res?.qrcode?.base64) {
        setQrCode(res.qrcode.base64);
      } else {
        toast.error('Could not fetch QR Code');
        setConnectingInstance(null);
      }
    } catch (error) {
      toast.error('Failed to connect');
      setConnectingInstance(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async (name: string) => {
    if (!confirm(`Are you sure you want to log out ${name}?`)) return;
    try {
      await instanceService.logoutInstance(name);
      toast.success('Logged out');
      fetchInstances();
    } catch (error) {
      toast.error('Logout failed');
    }
  };

  const selectInstance = (name: string) => {
    setConfig(baseUrl, apiKey, name);
    toast.success(`Switched to instance: ${name}`);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm p-0 md:p-4">
      <div className="bg-white dark:bg-gray-900 border-0 md:border border-gray-200 dark:border-gray-700 rounded-none md:rounded-xl w-full h-full md:h-auto md:max-w-2xl shadow-2xl md:max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="p-4 md:p-6 border-b border-gray-200 dark:border-gray-800 flex justify-between items-center sticky top-0 bg-white dark:bg-gray-900 z-10 transition-colors">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
            <Settings className="w-6 h-6" />
            <h2 className="text-xl font-bold">Settings & Preferences</h2>
          </div>

          <button onClick={onClose} className="text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors">Close</button>
        </div>

        <div className="p-4 md:p-6 space-y-6 md:space-y-8 safe-bottom">

          {/* Appearance / Theme */}
          <section className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
              <Monitor className="w-5 h-5 text-emerald-500" />
              Appearance
            </h3>
            <div className="flex flex-wrap bg-gray-100 dark:bg-gray-800 p-1 rounded-lg w-fit gap-1">
              <button
                onClick={() => setTheme("light")}
                className={clsx(
                  "flex items-center gap-2 px-4 py-2 rounded-md transition-all text-sm font-medium",
                  theme === 'light' ? "bg-white dark:bg-gray-700 text-emerald-600 dark:text-emerald-400 shadow-sm" : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                )}
              >
                <Sun className="w-4 h-4" /> Light
              </button>
              <button
                onClick={() => setTheme("dark")}
                className={clsx(
                  "flex items-center gap-2 px-4 py-2 rounded-md transition-all text-sm font-medium",
                  theme === 'dark' ? "bg-white dark:bg-gray-700 text-emerald-600 dark:text-emerald-400 shadow-sm" : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                )}
              >
                <Moon className="w-4 h-4" /> Dark
              </button>
              <button
                onClick={() => setTheme("system")}
                className={clsx(
                  "flex items-center gap-2 px-4 py-2 rounded-md transition-all text-sm font-medium",
                  theme === 'system' ? "bg-white dark:bg-gray-700 text-emerald-600 dark:text-emerald-400 shadow-sm" : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                )}
              >
                <Laptop className="w-4 h-4" /> System
              </button>
            </div>
          </section>

          <hr className="border-gray-200 dark:border-gray-800" />

          <section className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Evolution API</h3>
            <div className="grid gap-3">
              <div>
                <label className="mb-1 block text-xs text-gray-500 dark:text-gray-400">API URL</label>
                <input
                  type="text"
                  value={connectionUrl}
                  onChange={(e) => setConnectionUrl(e.target.value)}
                  placeholder="http://localhost:8080"
                  className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2 text-gray-900 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-gray-500 dark:text-gray-400">API Key</label>
                <input
                  type="password"
                  value={connectionKey}
                  onChange={(e) => setConnectionKey(e.target.value)}
                  placeholder="Paste your Evolution API key"
                  className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2 text-gray-900 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={handleSaveConnection}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-500"
                >
                  Save Connection
                </button>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Save the API connection first, then create or select an instance.
                </p>
              </div>
            </div>
          </section>

          <hr className="border-gray-200 dark:border-gray-800" />

          {/* Instance Manager */}
          <section className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                <RefreshCw className={clsx("w-5 h-5 text-emerald-500", isLoading && "animate-spin")} />
                Instances
              </h3>
              <button
                onClick={() => setShowCreate(!showCreate)}
                className="flex items-center gap-1 text-sm bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-900 dark:text-white px-3 py-1.5 rounded-lg transition-colors border border-gray-200 dark:border-gray-700"
              >
                <Plus className="w-4 h-4" />
                New Instance
              </button>
            </div>

            {showCreate && (
              <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700 animate-in fade-in slide-in-from-top-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Instance Name"
                    value={newInstanceName}
                    onChange={(e) => setNewInstanceName(e.target.value)}
                    className="flex-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-gray-900 dark:text-white outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  />
                  <button
                    onClick={handleCreateInstance}
                    disabled={!newInstanceName || isLoading}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
                  >
                    Create
                  </button>
                </div>
              </div>
            )}

            {/* QR Code Display */}
            {qrCode && (
              <div className="flex flex-col items-center p-6 bg-white rounded-xl mx-auto w-fit animate-in zoom-in-50 border border-gray-200 shadow-lg">
                <img src={qrCode} alt="QR Code" className="w-64 h-64" />
                <p className="text-gray-900 font-bold mt-4">Scan with WhatsApp</p>
                <button
                  onClick={() => setQrCode(null)}
                  className="mt-2 text-sm text-gray-500 hover:text-gray-800 underline"
                >
                  Close QR
                </button>
              </div>
            )}

            {/* Instance List */}
            <div className="space-y-2">
              {instances.length === 0 ? (
                <div className="text-center py-8 text-gray-500 bg-gray-100 dark:bg-gray-800/20 rounded-xl border border-dashed border-gray-300 dark:border-gray-800">
                  No instances found. Create or connect one.
                </div>
              ) : (
                instances.map((item) => {
                  const name = item.name || item.instance?.instanceName || 'Unknown';
                  const status = item.connectionStatus || item.instance?.status || 'unknown';
                  const isActive = name === instanceName;

                  return (
                    <div key={name} className={clsx(
                      "flex items-center justify-between p-4 rounded-xl border transition-all",
                      isActive
                        ? "bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-500/30 dark:border-emerald-500/50"
                        : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700"
                    )}>
                      <div className="flex items-center gap-3">
                        <div className={clsx(
                          "w-3 h-3 rounded-full",
                          status === 'open' ? "bg-emerald-500 shadow-[0_0_10px_#10b981]" : "bg-red-500"
                        )} />
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-gray-200">{name}</h4>
                          <span className="text-xs text-gray-500 dark:text-gray-400 viewBox-wider">{status}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {status !== 'open' && (
                          <button
                            onClick={() => handleConnect(name)}
                            className="p-2 text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg tooltip"
                            title="Connect / QR"
                          >
                            <Scan className="w-4 h-4" />
                          </button>
                        )}

                        {status === 'open' && (
                          <button
                            onClick={() => handleLogout(name)}
                            className="p-2 text-red-400 hover:text-red-600 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                            title="Logout"
                          >
                            <LogOut className="w-4 h-4" />
                          </button>
                        )}

                        <button
                          onClick={() => selectInstance(name)}
                          disabled={isActive}
                          className={clsx(
                            "px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all",
                            isActive
                              ? "bg-emerald-500 text-white dark:text-gray-900 cursor-default"
                              : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                          )}
                        >
                          {isActive ? 'Active' : 'Select'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

        </div>
      </div>
    </div>
  );
};
