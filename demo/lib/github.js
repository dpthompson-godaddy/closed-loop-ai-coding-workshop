/**
 * Lightweight GitHub API helper.
 *
 * Auth resolution order:
 *   1. GITHUB_TOKEN env var
 *   2. `gh auth token` (GitHub CLI)
 *
 * Usage:
 *   import { githubFetch } from './lib/github.js';
 *   const prs = await githubFetch('/repos/owner/repo/pulls');
 */

import { execSync } from 'child_process';

let _token;

function getToken() {
  if (_token) return _token;

  if (process.env.GITHUB_TOKEN) {
    _token = process.env.GITHUB_TOKEN;
    return _token;
  }

  try {
    _token = execSync('gh auth token', { encoding: 'utf-8' }).trim();
    return _token;
  } catch {
    throw new Error(
      'No GitHub token found. Set GITHUB_TOKEN or run `gh auth login`.'
    );
  }
}

/**
 * Fetch from the GitHub REST API.
 * @param {string} path - API path, e.g. '/repos/owner/repo/pulls'
 * @param {object} [options] - Additional fetch options
 * @returns {Promise<any>} Parsed JSON response
 */
export async function githubFetch(path, options = {}) {
  const token = getToken();
  const url = path.startsWith('http')
    ? path
    : `https://api.github.com${path}`;

  const res = await fetch(url, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...options.headers
    }
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub API ${res.status}: ${body}`);
  }

  return res.json();
}
