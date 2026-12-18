// Pulls my pull requests to other people's repositories into data/upstream.json.
// Needs GH_TOKEN (or GITHUB_TOKEN). Read-only.
import { writeFile, readFile } from "node:fs/promises";

const LOGIN = process.env.UPSTREAM_LOGIN || "asucodes";
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
if (!TOKEN) throw new Error("set GH_TOKEN");

const r = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { authorization: `Bearer ${TOKEN}`, "user-agent": "upstream-timeline" },
  body: JSON.stringify({
    query: `query($q: String!) {
      search(query: $q, type: ISSUE, first: 100) {
        nodes { ... on PullRequest {
          number title url state merged mergedAt closedAt createdAt
          repository { nameWithOwner owner { login } }
        } }
      }
    }`,
    variables: { q: `author:${LOGIN} is:pr sort:updated-desc` },
  }),
});
const j = await r.json();
if (j.errors || !j.data) throw new Error(JSON.stringify(j.errors || j));

const prs = j.data.search.nodes
  .filter((p) => p?.repository && p.repository.owner.login.toLowerCase() !== LOGIN.toLowerCase())
  .map((p) => ({
    repo: p.repository.nameWithOwner,
    number: p.number,
    title: p.title,
    url: p.url,
    state: p.merged ? "MERGED" : p.state,
    mergedAt: p.mergedAt,
    closedAt: p.closedAt,
    createdAt: p.createdAt,
  }));

let advisories = [];
try {
  advisories = JSON.parse(await readFile(new URL("../data/advisories.json", import.meta.url)));
} catch {}

const out = { generatedAt: new Date().toISOString(), login: LOGIN, prs, advisories };
await writeFile(new URL("../data/upstream.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
console.log(`upstream.json: ${prs.length} pull requests, ${advisories.length} advisories`);
