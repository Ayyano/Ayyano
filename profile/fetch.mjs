import { readFile, writeFile, mkdir } from "node:fs/promises";
const cfg = JSON.parse(await readFile(new URL("./config.json", import.meta.url), "utf8"));
if (!process.env.GITHUB_TOKEN) { console.log("No GITHUB_TOKEN set — skipping fetch, sample data will be used."); process.exit(0); }
const query = `query($login:String!){user(login:$login){followers{totalCount} repositories(first:100,ownerAffiliations:OWNER){totalCount nodes{stargazerCount languages(first:10){edges{size node{name color}}}}} contributionsCollection{totalCommitContributions totalPullRequestContributions totalIssueContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
const res = await fetch("https://api.github.com/graphql", { method:"POST", headers:{Authorization:`Bearer ${process.env.GITHUB_TOKEN}`,"Content-Type":"application/json"}, body: JSON.stringify({query, variables:{login:cfg.username}}) });
if (!res.ok) { console.log(`GitHub API ${res.status} — skipping fetch.`); process.exit(0); }
const { data } = await res.json(); const u = data.user;
const langs = {}; let stars = 0;
for (const r of u.repositories.nodes) { stars += r.stargazerCount; for (const e of r.languages.edges) langs[e.node.name] = (langs[e.node.name]||0) + e.size; }
const days = u.contributionsCollection.contributionCalendar.weeks.flatMap(w=>w.contributionDays);
await mkdir(new URL("./data", import.meta.url), {recursive:true});
await writeFile(new URL("./data/github.json", import.meta.url), JSON.stringify({
  commits: u.contributionsCollection.totalCommitContributions,
  prs: u.contributionsCollection.totalPullRequestContributions,
  issues: u.contributionsCollection.totalIssueContributions,
  stars, repos: u.repositories.totalCount, followers: u.followers.totalCount,
  languages: langs, days,
  totalContributions: u.contributionsCollection.contributionCalendar.totalContributions
}, null, 2));
console.log("Saved profile/data/github.json");
