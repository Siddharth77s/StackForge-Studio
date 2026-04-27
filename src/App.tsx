import { useEffect, useMemo, useState } from 'react';
import { Activity, Boxes, CheckCircle2, Code2, Database, Layers3, Loader2, Plus, Rocket, Search, Server, Trash2, WandSparkles } from 'lucide-react';
import './index.css';

type Project = {
  id: number;
  name: string;
  description: string;
  status: 'Planning' | 'Building' | 'Review' | 'Launched';
  priority: 'Low' | 'Medium' | 'High';
  owner: string;
  frontend_stack: string;
  backend_stack: string;
  database_stack: string;
  progress: number;
  repo_url: string;
  created_at: string;
};

type FormState = Omit<Project, 'id' | 'created_at'>;

const blankForm: FormState = {
  name: '',
  description: '',
  status: 'Planning',
  priority: 'Medium',
  owner: '',
  frontend_stack: 'React.js + TypeScript',
  backend_stack: 'Node.js serverless API (Express-style handlers)',
  database_stack: 'Supabase Postgres',
  progress: 15,
  repo_url: '',
};

const statusOptions: Project['status'][] = ['Planning', 'Building', 'Review', 'Launched'];
const priorityOptions: Project['priority'][] = ['Low', 'Medium', 'High'];

const statusColor: Record<Project['status'], string> = {
  Planning: 'bg-slate-500/15 text-slate-200 ring-slate-400/25',
  Building: 'bg-cyan-500/15 text-cyan-100 ring-cyan-300/25',
  Review: 'bg-amber-500/15 text-amber-100 ring-amber-300/25',
  Launched: 'bg-emerald-500/15 text-emerald-100 ring-emerald-300/25',
};

const priorityColor: Record<Project['priority'], string> = {
  Low: 'text-emerald-200 bg-emerald-500/10',
  Medium: 'text-sky-200 bg-sky-500/10',
  High: 'text-rose-200 bg-rose-500/10',
};

function StatCard({ icon: Icon, label, value, note }: { icon: typeof Code2; label: string; value: string; note: string }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl shadow-black/20 backdrop-blur">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-400">{label}</p>
          <p className="mt-2 text-3xl font-black tracking-tight text-white">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{note}</p>
        </div>
        <div className="rounded-2xl bg-cyan-400/10 p-3 text-cyan-200 ring-1 ring-cyan-300/20">
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

function ProjectCard({ project, onDelete, onAdvance }: { project: Project; onDelete: (id: number) => void; onAdvance: (project: Project) => void }) {
  return (
    <article className="group relative overflow-hidden rounded-3xl border border-white/10 bg-slate-950/70 p-5 shadow-2xl shadow-black/20 transition hover:-translate-y-1 hover:border-cyan-300/40">
      <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-cyan-400/10 blur-2xl transition group-hover:bg-cyan-300/20" />
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${statusColor[project.status]}`}>{project.status}</span>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${priorityColor[project.priority]}`}>{project.priority}</span>
          </div>
          <h3 className="mt-4 text-xl font-black text-white">{project.name}</h3>
          <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-400">{project.description}</p>
        </div>
        <button
          onClick={() => onDelete(project.id)}
          className="rounded-2xl border border-white/10 bg-white/5 p-2 text-slate-400 transition hover:border-rose-300/40 hover:bg-rose-500/10 hover:text-rose-200"
          aria-label={`Delete ${project.name}`}
        >
          <Trash2 size={18} />
        </button>
      </div>

      <div className="relative mt-5 space-y-3 rounded-2xl bg-white/[0.04] p-4 text-sm text-slate-300 ring-1 ring-white/10">
        <div className="flex items-center gap-2"><Code2 size={16} className="text-cyan-200" /> {project.frontend_stack}</div>
        <div className="flex items-center gap-2"><Server size={16} className="text-violet-200" /> {project.backend_stack}</div>
        <div className="flex items-center gap-2"><Database size={16} className="text-emerald-200" /> {project.database_stack}</div>
      </div>

      <div className="relative mt-5">
        <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
          <span>Progress</span>
          <span>{project.progress}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400" style={{ width: `${project.progress}%` }} />
        </div>
      </div>

      <div className="relative mt-5 flex items-center justify-between gap-3">
        <div className="text-sm text-slate-400">Owner <span className="font-bold text-slate-200">{project.owner}</span></div>
        <button onClick={() => onAdvance(project)} className="rounded-2xl bg-white px-4 py-2 text-sm font-black text-slate-950 transition hover:bg-cyan-100">
          Advance
        </button>
      </div>
    </article>
  );
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormState>(blankForm);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const fetchProjects = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filter !== 'All') params.set('status', filter);
      if (search.trim()) params.set('q', search.trim());
      const res = await fetch(`/api/projects${params.toString() ? `?${params.toString()}` : ''}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load projects');
      setProjects(data);
    } catch (err) {
      console.error('Fetch error:', err);
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [filter]);

  const metrics = useMemo(() => {
    const total = projects.length;
    const launched = projects.filter((project) => project.status === 'Launched').length;
    const avg = total ? Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / total) : 0;
    const high = projects.filter((project) => project.priority === 'High').length;
    return { total, launched, avg, high };
  }, [projects]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to create project');
      setForm(blankForm);
      await fetchProjects();
    } catch (err) {
      console.error('Create error:', err);
      setError(err instanceof Error ? err.message : 'Could not save the project');
    } finally {
      setSaving(false);
    }
  };

  const deleteProject = async (id: number) => {
    setError('');
    try {
      const res = await fetch('/api/projects', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to delete project');
      await fetchProjects();
    } catch (err) {
      console.error('Delete error:', err);
      setError(err instanceof Error ? err.message : 'Could not delete the project');
    }
  };

  const advanceProject = async (project: Project) => {
    const nextStatus = project.status === 'Planning' ? 'Building' : project.status === 'Building' ? 'Review' : 'Launched';
    const nextProgress = Math.min(100, project.progress + 20);
    setError('');
    try {
      const res = await fetch('/api/projects', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...project, status: nextStatus, progress: nextProgress }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to update project');
      await fetchProjects();
    } catch (err) {
      console.error('Update error:', err);
      setError(err instanceof Error ? err.message : 'Could not update the project');
    }
  };

  return (
    <main className="min-h-screen overflow-hidden bg-[#07111f] text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.22),transparent_35%),radial-gradient(circle_at_80%_10%,rgba(139,92,246,0.20),transparent_30%),linear-gradient(180deg,rgba(15,23,42,0),#07111f_75%)]" />
      <section className="relative mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10">
        <nav className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-white/[0.05] p-4 backdrop-blur md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-gradient-to-br from-cyan-300 to-violet-400 p-3 text-slate-950 shadow-lg shadow-cyan-500/20"><Layers3 size={24} /></div>
            <div>
              <p className="text-lg font-black tracking-tight text-white">StackForge Studio</p>
              <p className="text-xs uppercase tracking-[0.25em] text-cyan-100/70">React · Node · Supabase · TypeScript</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
            <span className="rounded-full border border-white/10 px-3 py-2">Live DB</span>
            <span className="rounded-full border border-white/10 px-3 py-2">CRUD API</span>
            <span className="rounded-full border border-white/10 px-3 py-2">Typed UI</span>
          </div>
        </nav>

        <div className="grid gap-8 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-sm font-bold text-cyan-100">
              <WandSparkles size={16} /> Production-ready starter app
            </div>
            <h1 className="mt-6 max-w-4xl text-5xl font-black leading-[0.95] tracking-[-0.06em] text-white sm:text-7xl">
              Build, track, and launch full-stack projects from one cockpit.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
              This app uses a React.js + TypeScript frontend, Node.js serverless API routes with Express-style request handlers, and Supabase Postgres for persistent project data.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#create" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-cyan-300 px-6 py-4 font-black text-slate-950 shadow-xl shadow-cyan-500/20 transition hover:bg-cyan-200">
                <Plus size={18} /> Add a project
              </a>
              <button onClick={fetchProjects} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-6 py-4 font-black text-white transition hover:bg-white/10">
                <Activity size={18} /> Refresh database
              </button>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-slate-950/80 p-4 shadow-2xl shadow-black/30 backdrop-blur">
            <div className="rounded-[1.5rem] bg-gradient-to-br from-cyan-300/15 via-violet-400/10 to-emerald-300/10 p-5 ring-1 ring-white/10">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex gap-2"><span className="h-3 w-3 rounded-full bg-rose-400" /><span className="h-3 w-3 rounded-full bg-amber-300" /><span className="h-3 w-3 rounded-full bg-emerald-300" /></div>
                <span className="text-xs font-bold uppercase tracking-[0.25em] text-slate-400">/api/projects</span>
              </div>
              <pre className="mt-5 overflow-hidden text-sm leading-7 text-slate-300"><code>{`GET    fetch live projects\nPOST   create in Supabase\nPUT    advance status/progress\nDELETE remove project\n\nStack: React + TypeScript\nRuntime: Node.js\nDB: Supabase Postgres`}</code></pre>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={Boxes} label="Projects" value={String(metrics.total)} note="Loaded from Supabase" />
          <StatCard icon={Rocket} label="Launched" value={String(metrics.launched)} note="Completed releases" />
          <StatCard icon={CheckCircle2} label="Average progress" value={`${metrics.avg}%`} note="Across visible projects" />
          <StatCard icon={Activity} label="High priority" value={String(metrics.high)} note="Needs attention" />
        </div>

        <section id="create" className="mt-10 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <form onSubmit={handleSubmit} className="rounded-3xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl shadow-black/20 backdrop-blur">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-2xl bg-white/10 p-3 text-cyan-200"><Plus size={20} /></div>
              <div>
                <h2 className="text-2xl font-black text-white">Create project</h2>
                <p className="text-sm text-slate-400">Saved through the Node API into Supabase.</p>
              </div>
            </div>

            <div className="space-y-4">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field" placeholder="Project name" required />
              <input value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} className="field" placeholder="Owner" required />
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="field min-h-28 resize-none" placeholder="What are you building?" required />
              <div className="grid gap-4 sm:grid-cols-2">
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Project['status'] })} className="field">
                  {statusOptions.map((option) => <option key={option}>{option}</option>)}
                </select>
                <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Project['priority'] })} className="field">
                  {priorityOptions.map((option) => <option key={option}>{option}</option>)}
                </select>
              </div>
              <input value={form.repo_url} onChange={(e) => setForm({ ...form, repo_url: e.target.value })} className="field" placeholder="Repository URL (optional)" />
              <label className="block text-sm font-bold text-slate-300">
                Initial progress: {form.progress}%
                <input type="range" min="0" max="100" value={form.progress} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} className="mt-3 w-full accent-cyan-300" />
              </label>
              <button disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-300 to-violet-300 px-5 py-4 font-black text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60">
                {saving ? <Loader2 className="animate-spin" size={18} /> : <Plus size={18} />} Save to Supabase
              </button>
            </div>
          </form>

          <div>
            <div className="mb-5 flex flex-col gap-3 rounded-3xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur md:flex-row md:items-center md:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && fetchProjects()} className="field pl-11" placeholder="Search project names" />
              </div>
              <div className="flex gap-2 overflow-x-auto">
                {['All', ...statusOptions].map((option) => (
                  <button key={option} onClick={() => setFilter(option)} className={`whitespace-nowrap rounded-2xl px-4 py-3 text-sm font-black transition ${filter === option ? 'bg-white text-slate-950' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}>
                    {option}
                  </button>
                ))}
              </div>
            </div>

            {error && <div className="mb-5 rounded-2xl border border-rose-300/30 bg-rose-500/10 p-4 text-sm font-bold text-rose-100">{error}</div>}

            {loading ? (
              <div className="grid gap-5 md:grid-cols-2">
                {[1, 2, 3, 4].map((item) => <div key={item} className="h-80 animate-pulse rounded-3xl bg-white/[0.06]" />)}
              </div>
            ) : projects.length ? (
              <div className="grid gap-5 md:grid-cols-2">
                {projects.map((project) => <ProjectCard key={project.id} project={project} onDelete={deleteProject} onAdvance={advanceProject} />)}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.04] p-10 text-center text-slate-400">No projects match your filters. Add one or refresh the database.</div>
            )}
          </div>
        </section>
      </section>
    </main>
  );
}
