import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { githubFetch } from './lib/github.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(join(__dirname, 'public')));
app.use(express.json());

// Health check — confirms GitHub API auth is working
app.get('/api/health', async (req, res) => {
  try {
    const user = await githubFetch('/user');
    res.json({
      status: 'ok',
      github_user: user.login,
      scopes: 'authenticated'
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      message: err.message
    });
  }
});

// TODO: Participants build this endpoint
// app.get('/api/prs', async (req, res) => { ... });

app.listen(PORT, () => {
  console.log(`Dashboard running at http://localhost:${PORT}`);
});
