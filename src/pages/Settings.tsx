import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Mail, School, UserRound, WandSparkles } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { DashboardCard } from '@/components/ui/DashboardCard';
import { Badge } from '@/components/ui/Badge';

export function Settings() {
  const { user, updateProfile, editor, setEditor, theme, setTheme } = useApp();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [profileDraft, setProfileDraft] = useState(user);

  useEffect(() => {
    setProfileDraft(user);
  }, [user]);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setSaveError(null);
    try {
      await updateProfile({
        name: profileDraft.name,
        institution: profileDraft.institution,
        role: profileDraft.role,
      });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile */}
        <DashboardCard
          title="User profile"
          subtitle="Saved to your account and shown in the sidebar and navbar"
          icon={<UserRound className="h-4 w-4" />}
          action={saved ? <Badge tone="emerald"><CheckCircle2 className="h-3 w-3" />Saved</Badge> : null}
        >
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-name" className="mb-1.5 block text-xs font-medium text-slate-400">Full name</label>
                <input
                  id="set-name"
                  className="input-field"
                  value={profileDraft.name}
                  minLength={2}
                  maxLength={100}
                  required
                  onChange={(e) => setProfileDraft({ ...profileDraft, name: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="set-email" className="mb-1.5 block text-xs font-medium text-slate-400">Verified email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    id="set-email"
                    type="email"
                    readOnly
                    title="Verified account email used for login OTP delivery"
                    className="input-field cursor-not-allowed pl-9 opacity-75"
                    value={profileDraft.email}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="set-inst" className="mb-1.5 block text-xs font-medium text-slate-400">Institution</label>
                <div className="relative">
                  <School className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    id="set-inst"
                    className="input-field pl-9"
                    maxLength={150}
                    value={profileDraft.institution}
                    onChange={(e) => setProfileDraft({ ...profileDraft, institution: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="set-role" className="mb-1.5 block text-xs font-medium text-slate-400">Programme / role</label>
                <input
                  id="set-role"
                  className="input-field"
                  maxLength={150}
                  value={profileDraft.role}
                  onChange={(e) => setProfileDraft({ ...profileDraft, role: e.target.value })}
                />
              </div>
            </div>
            {saveError && (
              <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {saveError}
              </p>
            )}
            <button type="submit" disabled={saving} className="btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : 'Save profile'}
            </button>
            <p className="text-xs text-slate-500">
              Profile updates are saved to your account. Your verified email is used for login OTP security.
            </p>
          </form>
        </DashboardCard>

        {/* Display preferences */}
        <DashboardCard
          title="Display preferences"
          subtitle="Applied to the Code Analyzer editor"
          icon={<WandSparkles className="h-4 w-4" />}
        >
          <div className="space-y-5">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="set-fontsize" className="text-xs font-medium text-slate-400">Editor font size</label>
                <span className="font-mono text-xs text-cyan-300">{editor.fontSize}px</span>
              </div>
              <input
                id="set-fontsize"
                type="range"
                min={11}
                max={18}
                step={1}
                value={editor.fontSize}
                onChange={(e) => setEditor({ fontSize: Number(e.target.value) })}
                className="w-full accent-cyan-400"
              />
            </div>

            <label className="flex items-center justify-between gap-3 rounded-lg border border-navy-700/70 bg-navy-800/40 px-3.5 py-3">
              <span>
                <span className="block text-sm font-medium text-slate-200">Minimap</span>
                <span className="block text-xs text-slate-500">Show the code overview strip in the editor</span>
              </span>
              <input
                type="checkbox"
                checked={editor.minimap}
                onChange={(e) => setEditor({ minimap: e.target.checked })}
                className="h-4 w-4 accent-cyan-400"
              />
            </label>

            <div>
              <label htmlFor="set-difficulty" className="mb-1.5 block text-xs font-medium text-slate-400">
                Default practice difficulty
              </label>
              <select
                id="set-difficulty"
                className="input-field"
                value={editor.defaultDifficulty}
                onChange={(e) =>
                  setEditor({ defaultDifficulty: e.target.value as typeof editor.defaultDifficulty })
                }
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-medium text-slate-400">Theme preference</p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  aria-pressed={theme === 'dark'}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    theme === 'dark'
                      ? 'border-cyan-500/50 bg-cyan-500/[0.08]'
                      : 'border-navy-700/70 bg-navy-800/40 hover:border-navy-500'
                  }`}
                >
                  <div className="mb-2 h-12 rounded-md border border-slate-700 bg-slate-950" />
                  <p className={`text-xs font-semibold ${theme === 'dark' ? 'text-cyan-300' : 'text-slate-400'}`}>
                    Dark {theme === 'dark' ? '✓' : ''}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  aria-pressed={theme === 'light'}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    theme === 'light'
                      ? 'border-cyan-500/50 bg-cyan-500/[0.08]'
                      : 'border-navy-700/70 bg-navy-800/40 hover:border-navy-500'
                  }`}
                >
                  <div className="mb-2 h-12 rounded-md border border-slate-300 bg-slate-100" />
                  <p className={`text-xs font-semibold ${theme === 'light' ? 'text-cyan-300' : 'text-slate-400'}`}>
                    Light {theme === 'light' ? '✓' : ''}
                  </p>
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Choose a theme for the entire DebugMind interface. Your preference is saved automatically.
              </p>
            </div>
          </div>
        </DashboardCard>
      </div>
    </div>
  );
}
