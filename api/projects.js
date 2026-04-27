import supabase from './_supabase.js';

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function cleanProject(body = {}) {
  return {
    name: String(body.name || '').trim(),
    description: String(body.description || '').trim(),
    status: String(body.status || 'Planning').trim(),
    priority: String(body.priority || 'Medium').trim(),
    owner: String(body.owner || '').trim(),
    frontend_stack: String(body.frontend_stack || 'React.js + TypeScript').trim(),
    backend_stack: String(body.backend_stack || 'Node.js API routes').trim(),
    database_stack: String(body.database_stack || 'Supabase Postgres').trim(),
    progress: Number.isFinite(Number(body.progress)) ? Math.max(0, Math.min(100, Number(body.progress))) : 0,
    repo_url: String(body.repo_url || '').trim(),
  };
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { status, q } = req.query;
      let query = supabase
        .from('stack_projects')
        .select('*')
        .order('created_at', { ascending: false });

      if (status && status !== 'All') query = query.eq('status', status);
      if (q) query = query.ilike('name', `%${q}%`);

      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const project = cleanProject(req.body);
      if (!project.name || !project.owner || !project.description) {
        return res.status(400).json({ error: 'Name, owner, and description are required.' });
      }

      const { data, error } = await supabase
        .from('stack_projects')
        .insert(project)
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const { id, ...rest } = req.body;
      if (!id) return res.status(400).json({ error: 'Project id is required.' });
      const project = cleanProject(rest);

      const { data, error } = await supabase
        .from('stack_projects')
        .update(project)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: 'Project id is required.' });
      const { error } = await supabase
        .from('stack_projects')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API error:', err);
    return res.status(500).json({ error: err.message });
  }
}
