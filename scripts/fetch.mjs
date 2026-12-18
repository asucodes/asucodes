// Pulls everything the court needs from the GitHub API and writes data/court.json.
// Needs GH_TOKEN (or GITHUB_TOKEN) in the environment. Read-only calls only.
import { writeFile, readFile } from "node:fs/promises";

const LOGIN = process.env.COURT_LOGIN || "asucodes";
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
if (!TOKEN) throw new Error("set GH_TOKEN");

const headers = {
  authorization: `Bearer ${TOKEN}`,
  accept: "application/vnd.github+json",
  "user-agent": "court-of-open-source",
};

async function rest(path) {
  const r = await fetch(`https://api.github.com${path}`, { headers });
  if (!r.ok) throw new Error(`${path}: ${r.status} ${await r.text()}`);
  return r.json();
}

async function gql(query, variables = {}) {
  const r = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers,
    body: JSON.stringify({ query, variables }),
  });
  const j = await r.json();
  if (j.errors) throw new Error(JSON.stringify(j.errors));
  return j.data;
}

const data = await gql(
  `query($login: String!, $q: String!) {
    user(login: $login) {
      login name bio
      followers(first: 100) { totalCount nodes { login } }
      pinnedItems(first: 6, types: REPOSITORY) {
        nodes { ... on Repository { name nameWithOwner description url createdAt } }
      }
    }
    search(query: $q, type: ISSUE, first: 100) {
      nodes { ... on PullRequest {
        number title url state merged mergedAt closedAt createdAt updatedAt reviewDecision
        repository { nameWithOwner name owner { login } }
        latestReviews(last: 5) { nodes { author { login } submittedAt } }
      } }
    }
  }`,
  { login: LOGIN, q: `author:${LOGIN} is:pr sort:updated-desc` },
);

const u = data.user;
// Pull requests to other people's repos are the ones the court hears.
const prs = data.search.nodes
  .filter((p) => p && p.repository && p.repository.owner.login.toLowerCase() !== LOGIN.toLowerCase())
  .map((p) => ({
    repo: p.repository.nameWithOwner,
    name: p.repository.name,
    org: p.repository.owner.login,
    number: p.number,
    title: p.title,
    url: p.url,
    state: p.merged ? "MERGED" : p.state,
    reviewDecision: p.reviewDecision,
    mergedAt: p.mergedAt,
    closedAt: p.closedAt,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    reviewers: p.latestReviews.nodes
      .filter((r) => r.author && !/\[bot\]$|^github-actions$|copilot/i.test(r.author.login))
      .map((r) => ({ login: r.author.login, at: r.submittedAt })),
  }));

// Commit search only covers default branches, which is what we want anyway.
const search = await rest(
  `/search/commits?q=${encodeURIComponent(`author:${LOGIN}`)}&sort=author-date&order=desc&per_page=30`,
);
const weekAgo = Date.now() - 7 * 864e5;
const commits = [];
for (const [i, c] of search.items.entries()) {
  const date = c.commit.author.date;
  const entry = {
    sha: c.sha,
    repo: c.repository.full_name,
    message: c.commit.message.split("\n")[0],
    date,
    url: c.html_url,
    additions: null,
    deletions: null,
  };
  // Stats cost one call per commit: fetch them for the jury and for this week's scales.
  if (i < 12 || new Date(date).getTime() > weekAgo) {
    try {
      const full = await rest(`/repos/${c.repository.full_name}/commits/${c.sha}`);
      entry.additions = full.stats.additions;
      entry.deletions = full.stats.deletions;
    } catch (e) {
      console.warn(`stats for ${c.sha}: ${e.message}`);
    }
  }
  commits.push(entry);
}

let exhibits = [];
try {
  exhibits = JSON.parse(await readFile(new URL("../data/exhibits.json", import.meta.url)));
} catch {}

const court = {
  generatedAt: new Date().toISOString(),
  login: u.login,
  bio: u.bio,
  followers: { count: u.followers.totalCount, logins: u.followers.nodes.map((n) => n.login) },
  pinned: u.pinnedItems.nodes,
  commits,
  prs,
  exhibits,
};

await writeFile(new URL("../data/court.json", import.meta.url), JSON.stringify(court, null, 2) + "\n");
console.log(`court.json: ${commits.length} commits, ${prs.length} upstream PRs, ${court.followers.count} followers`);
