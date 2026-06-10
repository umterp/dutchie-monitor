import { useState, useEffect, FormEvent } from 'react';
import Head from 'next/head';
import Layout from '../components/Layout';
import type { AppSettings } from '../../electron/models/types';

const SETTING_FIELDS: Array<{ key: keyof AppSettings; label: string; placeholder: string; type?: string }> = [
  { key: 'DUTCHIE_API_KEY', label: 'Dutchie API Key', placeholder: 'Base64-encoded Basic Auth key', type: 'password' },
  { key: 'DUTCHIE_BASE_URL', label: 'Dutchie Base URL', placeholder: 'https://api.pos.dutchie.com' },
  { key: 'POLL_INTERVAL_SECONDS', label: 'Poll Interval (seconds)', placeholder: '60' },
  { key: 'MONDAY_API_URL', label: 'Monday.com API URL', placeholder: 'https://api.monday.com/v2' },
  { key: 'MONDAY_API_KEY', label: 'Monday.com API Key', placeholder: 'Personal or app token', type: 'password' },
  { key: 'MONDAY_BOARD_ID', label: 'Monday.com Board ID', placeholder: 'Numeric board ID' },
  { key: 'MONDAY_GROUP_ID', label: 'Monday.com Group ID', placeholder: 'Primary group ID' },
  { key: 'MONDAY_GROUP_ID_2', label: 'Monday.com Group ID 2', placeholder: 'Cart / Edible / Disposable group' },
  { key: 'MONDAY_METRC_COLUMN_ID', label: 'Monday.com METRC Column ID', placeholder: 'Column ID for package ID' },
  { key: 'LOG_LEVEL', label: 'Log Level', placeholder: 'info' },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-8">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-4">{title}</h2>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-4">
      <label className="sm:w-64 text-sm font-medium text-gray-300 shrink-0">{label}</label>
      <div className="flex-1">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Account state
  const [currentUsername, setCurrentUsername] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [accountMsg, setAccountMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [currentPasswordForPw, setCurrentPasswordForPw] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!window.electronAPI) return;
    window.electronAPI.getSettings().then(setSettings);
    window.electronAPI.getUsername().then((u) => {
      if (u) { setCurrentUsername(u); setNewUsername(u); }
    });
  }, []);

  async function saveAppSettings(e: FormEvent) {
    e.preventDefault();
    if (!settings) return;
    await window.electronAPI.saveSettings(settings);
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 2500);
  }

  async function saveUsername(e: FormEvent) {
    e.preventDefault();
    setAccountMsg(null);
    try {
      await window.electronAPI.updateUsername(accountPassword, newUsername);
      setCurrentUsername(newUsername);
      setAccountPassword('');
      setAccountMsg({ ok: true, text: 'Username updated successfully.' });
    } catch (err) {
      setAccountMsg({ ok: false, text: (err as Error).message });
    }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    setPasswordMsg(null);
    if (newPassword !== confirmNewPassword) {
      setPasswordMsg({ ok: false, text: 'New passwords do not match.' });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordMsg({ ok: false, text: 'Password must be at least 6 characters.' });
      return;
    }
    try {
      await window.electronAPI.updatePassword(currentPasswordForPw, newPassword);
      setCurrentPasswordForPw('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordMsg({ ok: true, text: 'Password updated successfully.' });
    } catch (err) {
      setPasswordMsg({ ok: false, text: (err as Error).message });
    }
  }

  function updateSetting(key: keyof AppSettings, value: string) {
    setSettings((prev) => prev ? { ...prev, [key]: value } : prev);
  }

  const inputClass =
    'w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition';

  return (
    <>
      <Head>
        <title>Dutchie Monitor – Settings</title>
      </Head>
      <Layout title="Settings">
        <div className="h-full overflow-y-auto">
          <div className="max-w-2xl mx-auto px-6 py-6">

            {/* Account section */}
            <Section title="Account">
              <div className="bg-gray-800 rounded-xl border border-gray-700 p-5 mb-4">
                <h3 className="text-sm font-semibold text-gray-200 mb-4">Change Username</h3>
                <form onSubmit={saveUsername} className="space-y-3">
                  <Field label="New Username">
                    <input
                      type="text"
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      className={inputClass}
                      placeholder={currentUsername}
                    />
                  </Field>
                  <Field label="Current Password">
                    <input
                      type="password"
                      value={accountPassword}
                      onChange={(e) => setAccountPassword(e.target.value)}
                      className={inputClass}
                      placeholder="Confirm with current password"
                    />
                  </Field>
                  {accountMsg && (
                    <p className={`text-sm ${accountMsg.ok ? 'text-green-400' : 'text-red-400'}`}>
                      {accountMsg.text}
                    </p>
                  )}
                  <button type="submit" className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg text-sm font-medium text-white transition">
                    Update Username
                  </button>
                </form>
              </div>

              <div className="bg-gray-800 rounded-xl border border-gray-700 p-5">
                <h3 className="text-sm font-semibold text-gray-200 mb-4">Change Password</h3>
                <form onSubmit={savePassword} className="space-y-3">
                  <Field label="Current Password">
                    <input type="password" value={currentPasswordForPw} onChange={(e) => setCurrentPasswordForPw(e.target.value)} className={inputClass} placeholder="Current password" />
                  </Field>
                  <Field label="New Password">
                    <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputClass} placeholder="New password (min 6 chars)" />
                  </Field>
                  <Field label="Confirm New Password">
                    <input type="password" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} className={inputClass} placeholder="Repeat new password" />
                  </Field>
                  {passwordMsg && (
                    <p className={`text-sm ${passwordMsg.ok ? 'text-green-400' : 'text-red-400'}`}>
                      {passwordMsg.text}
                    </p>
                  )}
                  <button type="submit" className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg text-sm font-medium text-white transition">
                    Update Password
                  </button>
                </form>
              </div>
            </Section>

            {/* App settings section */}
            <Section title="Application Settings">
              {settings ? (
                <form onSubmit={saveAppSettings}>
                  <div className="bg-gray-800 rounded-xl border border-gray-700 p-5 space-y-1">
                    {SETTING_FIELDS.map(({ key, label, placeholder, type }) => (
                      <Field key={key} label={label}>
                        <input
                          type={type ?? 'text'}
                          value={settings[key]}
                          onChange={(e) => updateSetting(key, e.target.value)}
                          className={inputClass}
                          placeholder={placeholder}
                        />
                      </Field>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    <button
                      type="submit"
                      className="px-5 py-2 bg-green-600 hover:bg-green-500 rounded-lg text-sm font-semibold text-white transition"
                    >
                      Save Settings
                    </button>
                    {settingsSaved && (
                      <span className="text-sm text-green-400">Settings saved.</span>
                    )}
                  </div>
                </form>
              ) : (
                <div className="flex justify-center py-8">
                  <div className="w-6 h-6 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </Section>
          </div>
        </div>
      </Layout>
    </>
  );
}
